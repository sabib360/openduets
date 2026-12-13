import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

interface Step {
  id?: string;
  name?: string;
  if?: string;
  run?: string;
  uses?: string;
  env?: Record<string, string>;
  with?: Record<string, unknown>;
}

interface Job {
  if?: string;
  steps: Step[];
}

interface Workflow {
  on: Record<string, Record<string, unknown>>;
  jobs: Record<string, Job>;
}

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const workflow = (path: string) => parse(read(path)) as Workflow;
const step = (job: Job, name: string) => job.steps.find((candidate) => candidate.name === name);
const artifactUpload = (job: Job, name: string) =>
  job.steps.find((candidate) => candidate.uses?.startsWith("actions/upload-artifact@") && candidate.with?.name === name);
const uploadedPath = (job: Job, name: string) => String(artifactUpload(job, name)!.with?.path);

const release = workflow(".github/workflows/release.yml");
const linuxPackage = workflow(".github/workflows/package-linux.yml");
const macPackage = workflow(".github/workflows/package-mac.yml");

describe("release triggers", () => {
  it("releases from a v* tag push and from a manual draft/publish/package choice", () => {
    const push = release.on.push as unknown as { branches: string[]; tags: string[]; paths: string[] };
    expect(push.tags).toEqual(["v*"]);
    expect(push.branches).toEqual(["main"]);
    expect(push.paths).toEqual(["package.json"]);

    const inputs = release.on.workflow_dispatch.inputs as Record<string, { type: string; default?: string; options?: string[] }>;
    expect(inputs.release_mode.type).toBe("choice");
    expect(inputs.release_mode.options).toEqual(["draft", "publish", "package"]);
    expect(inputs.release_mode.default).toBe("draft");
    expect(inputs.tag.type).toBe("string");
  });

  it("builds installers without assembling a release in package mode", () => {
    expect(release.jobs.assemble.if).toContain("needs.prepare.outputs.release_mode != 'package'");
    expect(step(release.jobs.assemble, "Publish (only when asked to)")!.if).toBe("needs.prepare.outputs.release_mode == 'publish'");
    expect(release.jobs.ci.if).toContain("needs.prepare.outputs.release_mode != 'package'");
  });

  it("keeps the release commit pinned to the requested tag", () => {
    const checkout = release.jobs.prepare.steps.find((candidate) => candidate.uses?.startsWith("actions/checkout@"))!;
    expect(checkout.with?.ref).toBe("${{ inputs.tag || inputs.ref || github.sha }}");
    const pin = release.jobs.prepare.steps.find((candidate) => candidate.id === "pin")!;
    expect(pin.run).toContain('require_tag "$REQUESTED_TAG"');
    expect(pin.run).toContain('if [ "$REF_TYPE" = tag ]');
    expect(pin.run).toContain('if [ "$GITHUB_EVENT_NAME" = push ] && [ "$REF_TYPE" = branch ]');
  });
});

describe("macOS packaging", () => {
  it("signs and notarizes only when the Apple secrets exist", () => {
    const mac = release.jobs.mac;
    expect(step(mac, "Import the Developer ID certificate into a throwaway keychain")!.if).toBe("steps.signing.outputs.signed == 'true'");
    expect(step(mac, "Package both architectures (Developer ID)")!.if).toBe("steps.signing.outputs.signed == 'true'");
    expect(step(mac, "Package both architectures (ad-hoc)")!.if).toBe("steps.signing.outputs.signed != 'true'");
    expect(step(mac, "Package both architectures (ad-hoc)")!.run).toBe("pnpm package:mac:adhoc");
    expect(step(mac, "Notarize all four artifacts")!.if).toBe("steps.signing.outputs.notarize == 'true'");
    expect(step(mac, "Staple, re-zip, regenerate blockmaps and the feed")!.if).toBe("steps.signing.outputs.notarize == 'true'");
    expect(step(mac, "Gate: both ad-hoc signed apps verify")!.if).toBe("steps.signing.outputs.signed != 'true'");
  });

  it("verifies Xcode tools, typechecks, and audits the packaged payload", () => {
    const mac = release.jobs.mac;
    expect(step(mac, "Verify the Xcode command line tools")!.run).toContain("swiftc");
    expect(step(mac, "Typecheck the release tree")).toBeDefined();
    expect(step(mac, "Refuse secrets, private keys, source maps and fixtures in the payload")!.run).toContain("pnpm verify:release");
    expect(uploadedPath(mac, "mac-release")).toContain("release/latest-mac.yml");
  });

  it("offers an artifact-only macOS lane that uploads every installer and feed", () => {
    const job = macPackage.jobs.package;
    const build = step(job, "Build the universal speech helper and package both architectures")!;
    expect(build.run).toBe("pnpm package:mac:adhoc");
    expect(build.env).toEqual({ NODE_OPTIONS: "--max-old-space-size=4096" });
    expect(step(job, "Verify the Xcode command line tools")!.run).toContain("swiftc");
    expect(step(job, "Refuse secrets, private keys, source maps and fixtures in the payload")!.run).toContain("pnpm verify:release");
    const upload = uploadedPath(job, "mac-installers");
    expect(upload).toContain("release/*.dmg");
    expect(upload).toContain("release/*.zip");
    expect(upload).toContain("release/*.blockmap");
    expect(upload).toContain("release/latest-mac.yml");
  });
});

describe("Linux packaging", () => {
  it("installs the AppImage tooling, typechecks, and audits the payload", () => {
    const linux = release.jobs.linux;
    const packages = step(linux, "Install package validation and native smoke tools")!.run!;
    expect(packages).toContain("libfuse2t64");
    expect(packages).toContain("squashfs-tools");
    expect(step(linux, "Typecheck the release tree")).toBeDefined();
    expect(step(linux, "Package the DEB and AppImage")!.env).toEqual({ NODE_OPTIONS: "--max-old-space-size=4096" });
    expect(step(linux, "Refuse secrets, private keys, source maps and fixtures in the payload")!.run).toContain("pnpm verify:release");
    expect(uploadedPath(linux, "linux-release")).toContain("release/latest-linux.yml");
  });

  it("keeps the manual DEB + AppImage lane uploading feeds and blockmaps", () => {
    const job = linuxPackage.jobs.package;
    expect(step(job, "Package from the verified offline CUA stage")!.env).toEqual({ NODE_OPTIONS: "--max-old-space-size=4096" });
    expect(step(job, "Install package validation and native smoke tools")!.run).toContain("libfuse2t64");
    expect(step(job, "Install package validation and native smoke tools")!.run).toContain("libgomp1");
    expect(step(job, "Refuse secrets, private keys, source maps and fixtures in the payload")!.run).toContain("pnpm verify:release");
    const upload = job.steps.find(
      (candidate) => candidate.uses?.startsWith("actions/upload-artifact@") && String(candidate.with?.name).includes("steps.release.outputs.artifact-name"),
    )!;
    const path = String(upload.with?.path);
    expect(path).toContain("release/OpenDuets-*-x86_64.AppImage");
    expect(path).toContain("release/OpenDuets-*-amd64.deb");
    expect(path).toContain("release/*.blockmap");
    expect(path).toContain("release/latest-linux.yml");
  });
});

describe("packaging configuration", () => {
  it("declares the Linux and macOS electron-builder targets", () => {
    const config = parse(read("electron-builder.yml")) as {
      linux: { target: { target: string; arch: string }[] };
      deb: { fpm: string[] };
      mac: { target: { target: string; arch: string[] }[] };
    };
    expect(config.linux.target.map((entry) => entry.target)).toEqual(["AppImage", "deb"]);
    // whisper-cli links libgomp, so the DEB has to pull it in itself.
    expect(config.deb.fpm.join(" ")).toContain("--depends libgomp1");
    expect(config.mac.target.map((entry) => entry.target)).toEqual(["dmg", "zip"]);
    expect(config.mac.target.flatMap((entry) => entry.arch)).toEqual(["arm64", "x64", "arm64", "x64"]);
  });

  it("ships an ad-hoc mac script that pins the codesign identity", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    expect(pkg.scripts["package:mac:adhoc"]).toContain("electron-builder --mac --publish never -c.mac.identity=-");
  });

  it("keeps the WSL2 helper LF-only and pointed at the real scripts", () => {
    const linux = read("scripts/build-linux-wsl.sh");
    expect(linux).not.toContain("\r");
    expect(linux).toContain("pnpm install --frozen-lockfile");
    expect(linux).toContain('NODE_OPTIONS="--max-old-space-size=4096" pnpm package:linux');
    expect(linux).toContain("pnpm verify:release --dir release/linux-unpacked/resources");
    expect(linux).toContain("--exclude 'node_modules/'");
    expect(linux).toContain("--exclude 'release/'");
    expect(linux).toContain("--exclude 'dist-native/'");
    // The WSL image ships neither the OpenMP runtime whisper-cli needs nor unzip.
    expect(linux).toContain("libgomp1");
    expect(linux).toContain("unzip");

    const windows = read("scripts/build-linux-wsl.ps1");
    expect(windows).toContain("wslpath -a");
    // wsl.exe strips backslashes from its arguments, so the path must be normalized first.
    expect(windows).toContain('-replace "\\\\", "/"');
    expect(windows).toContain("-DryRun");
    expect(windows).toContain("build-linux-wsl.sh");
  });
});
