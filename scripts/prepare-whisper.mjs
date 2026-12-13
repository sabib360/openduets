// Stage whisper.cpp's CLI and the Whisper base model so the Windows and Linux
// packages transcribe speech on the person's computer with no key. macOS is not
// staged: the app already listens with Apple's on-device recognizer.
//
// The engine comes from the official ggml-org release and the model from the
// ggerganov/whisper.cpp hub; both digests are pinned here and re-verified on
// every reuse. Build output is generated, never committed.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const WHISPER_VERSION = "b5454";
export const WHISPER_RELEASE = `https://github.com/ggml-org/whisper.cpp/releases/download/${WHISPER_VERSION}`;
export const WHISPER_LICENSE =
  "https://raw.githubusercontent.com/ggml-org/whisper.cpp/b5454/LICENSE";

export const WHISPER_ASSETS = Object.freeze({
  "win32-x64": Object.freeze({
    name: "whisper-bin-x64.zip",
    sha256: "6ba69e3482d7826214f90a6a9c84ca07782aec1e1d0c6a7c30c994fd5d816ccb",
    executable: "whisper-cli.exe",
    keep: (name) => name === "whisper-cli.exe" || /^(whisper|ggml|ggml-base|ggml-cpu-.+)\.dll$/.test(name),
  }),
  "linux-x64": Object.freeze({
    name: "whisper-bin-ubuntu-x64.tar.gz",
    sha256: "a72becf15d7917f990f6313867a52638b82b7f9ef237fb0c980dac56a135781c",
    executable: "whisper-cli",
    keep: (name) => name === "whisper-cli" || /^lib(whisper|ggml[^/]*)\.so(\..+)?$/.test(name),
  }),
});

export const WHISPER_MODEL = Object.freeze({
  name: "ggml-base-q5_1.bin",
  sha256: "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898",
  bytes: 59_707_625,
  url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base-q5_1.bin",
});

/** whisper.cpp's built-in VAD runs Silero; without it the engine transcribes silence and
 * background noise into hallucinated phrases. ggml-org hosts the model beside whisper.cpp's
 * own weights. */
export const WHISPER_VAD = Object.freeze({
  name: "ggml-silero-v5.1.2.bin",
  sha256: "29940d98d42b91fbd05ce489f3ecf7c72f0a42f027e4875919a28fb4c04ea2cf",
  bytes: 885_098,
  url: "https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v5.1.2.bin",
});

export function targetForHost(platform = process.platform, arch = process.arch) {
  if (platform === "darwin") return null;
  const target = `${platform}-${arch}`;
  if (!Object.hasOwn(WHISPER_ASSETS, target)) return null;
  return target;
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function verifySha256(value, expected, label) {
  const actual = sha256(value);
  if (actual !== expected) {
    throw new Error(`${label} failed SHA-256 verification (expected ${expected}, received ${actual})`);
  }
  return actual;
}

function stageRoot(root) {
  return join(root, "dist-native", "whisper");
}

function manifestFor(target) {
  const asset = WHISPER_ASSETS[target];
  return {
    version: WHISPER_VERSION,
    target,
    releaseAsset: asset.name,
    releaseAssetSha256: asset.sha256,
    model: WHISPER_MODEL.name,
    modelSha256: WHISPER_MODEL.sha256,
    vad: WHISPER_VAD.name,
    vadSha256: WHISPER_VAD.sha256,
    license: WHISPER_LICENSE,
  };
}

function manifestFile(root, target) {
  return join(stageRoot(root), `${target}.json`);
}

function extractZip(archive, destination) {
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.IO.Compression.FileSystem",
    "[System.IO.Compression.ZipFile]::ExtractToDirectory($env:OMB_WHISPER_ARCHIVE, $env:OMB_WHISPER_EXTRACT)",
  ].join("; ");
  const result = spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", script], {
    env: { ...process.env, OMB_WHISPER_ARCHIVE: archive, OMB_WHISPER_EXTRACT: destination },
    encoding: "utf8",
    windowsHide: true,
    timeout: 120_000,
  });
  if (result.status !== 0) throw new Error(`whisper archive extraction failed: ${result.stderr || result.stdout}`);
}

function extractTarGz(archive, destination) {
  const result = spawnSync("tar", ["-xzf", archive, "-C", destination], { encoding: "utf8", timeout: 120_000 });
  if (result.status !== 0) throw new Error(`whisper archive extraction failed: ${result.stderr || result.stdout}`);
}

function findFiles(directory, predicate, found = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) findFiles(full, predicate, found);
    // The Linux archive names its shared libraries through symlinks; copying the
    // link's target under the link's name keeps every SONAME whisper-cli asks for.
    else if ((entry.isFile() || entry.isSymbolicLink()) && predicate(entry.name)) found.push(full);
  }
  return found;
}

function upToDate(manifestPath, target, model, vad) {
  try {
    const recorded = JSON.parse(readFileSync(manifestPath, "utf8"));
    return JSON.stringify(recorded) === JSON.stringify(manifestFor(target)) &&
      sha256(readFileSync(model)) === WHISPER_MODEL.sha256 &&
      sha256(readFileSync(vad)) === WHISPER_VAD.sha256;
  } catch {
    return false;
  }
}

async function download(url, fetchImpl) {
  const response = await fetchImpl(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`could not download ${url} (HTTP ${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

function archiveFor(asset, archiveDir, fetchImpl) {
  if (!archiveDir) return download(`${WHISPER_RELEASE}/${asset.name}`, fetchImpl);
  const local = join(archiveDir, asset.name);
  if (!existsSync(local)) throw new Error(`${asset.name} is not in OMB_WHISPER_ARCHIVE_DIR`);
  return Promise.resolve(readFileSync(local));
}

function verifyExecutable(binary, target) {
  if (target !== `${process.platform}-${process.arch}`) return;
  const result = spawnSync(binary, ["--help"], { encoding: "utf8", windowsHide: true, timeout: 30_000 });
  if (result.status !== 0 || !`${result.stdout}\n${result.stderr}`.includes("whisper")) {
    throw new Error(`${target} whisper-cli did not start`);
  }
}

export async function stageWhisper({
  root = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  platform = process.platform,
  arch = process.arch,
  fetchImpl = fetch,
  archiveDir = process.env.OMB_WHISPER_ARCHIVE_DIR || "",
  log = (line) => console.log(line),
} = {}) {
  const target = targetForHost(platform, arch);
  if (!target) {
    log(`whisper: no local engine for ${platform}-${arch} (macOS uses Apple's recognizer)`);
    return { staged: false, target: null };
  }
  const asset = WHISPER_ASSETS[target];
  const executable = join(stageRoot(root), target, asset.executable);
  const model = join(stageRoot(root), "model", WHISPER_MODEL.name);
  const vad = join(stageRoot(root), "vad", WHISPER_VAD.name);
  const manifestPath = manifestFile(root, target);
  if (existsSync(executable) && existsSync(model) && existsSync(vad) && existsSync(manifestPath) && upToDate(manifestPath, target, model, vad)) {
    log(`whisper: ${target} engine, model and VAD model are current`);
    return { staged: true, target, reused: true };
  }

  const work = mkdtempSync(join(tmpdir(), "openduet-whisper-"));
  try {
    const archive = await archiveFor(asset, archiveDir, fetchImpl);
    verifySha256(archive, asset.sha256, `${target} whisper.cpp ${WHISPER_VERSION}`);
    const archivePath = join(work, asset.name);
    writeFileSync(archivePath, archive);
    const extracted = join(work, "extracted");
    mkdirSync(extracted);
    if (asset.name.endsWith(".zip")) extractZip(archivePath, extracted);
    else extractTarGz(archivePath, extracted);

    const files = findFiles(extracted, asset.keep);
    const binary = files.find((file) => file.endsWith(asset.executable));
    if (!binary) throw new Error(`${asset.name} does not contain ${asset.executable}`);
    const license = await download(WHISPER_LICENSE, fetchImpl);
    const modelBytes = await download(WHISPER_MODEL.url, fetchImpl);
    verifySha256(modelBytes, WHISPER_MODEL.sha256, `${WHISPER_MODEL.name}`);
    const vadBytes = await download(WHISPER_VAD.url, fetchImpl);
    verifySha256(vadBytes, WHISPER_VAD.sha256, `${WHISPER_VAD.name}`);

    const targetDir = join(stageRoot(root), target);
    rmSync(targetDir, { recursive: true, force: true });
    mkdirSync(targetDir, { recursive: true });
    for (const file of files) copyFileSync(file, join(targetDir, basename(file)));
    writeFileSync(join(targetDir, "LICENSE"), license);
    chmodSync(join(targetDir, asset.executable), 0o755);
    verifyExecutable(join(targetDir, asset.executable), target);

    const modelDir = join(stageRoot(root), "model");
    mkdirSync(modelDir, { recursive: true });
    const temporaryModel = join(modelDir, `${WHISPER_MODEL.name}.partial`);
    writeFileSync(temporaryModel, modelBytes);
    renameSync(temporaryModel, model);
    const vadDir = join(stageRoot(root), "vad");
    mkdirSync(vadDir, { recursive: true });
    const temporaryVad = join(vadDir, `${WHISPER_VAD.name}.partial`);
    writeFileSync(temporaryVad, vadBytes);
    renameSync(temporaryVad, vad);
    writeFileSync(manifestPath, `${JSON.stringify(manifestFor(target), null, 2)}\n`);
    log(`whisper: staged ${target} (${files.length} files), ${WHISPER_MODEL.name} (${statSync(model).size} bytes) and ${WHISPER_VAD.name} (${statSync(vad).size} bytes)`);
    return { staged: true, target, reused: false };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  stageWhisper().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
