import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  sha256,
  stageWhisper,
  targetForHost,
  verifySha256,
  WHISPER_ASSETS,
  WHISPER_MODEL,
  WHISPER_VAD,
  WHISPER_VERSION,
} from "./prepare-whisper.mjs";

const roots = [];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "omb-whisper-prepare-test-"));
  roots.push(root);
  return root;
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("pinned whisper.cpp preparation", () => {
  it("pins the shipped binaries and the model", () => {
    expect(WHISPER_VERSION).toBe("b5454");
    expect(WHISPER_ASSETS["win32-x64"]).toMatchObject({
      name: "whisper-bin-x64.zip",
      sha256: "6ba69e3482d7826214f90a6a9c84ca07782aec1e1d0c6a7c30c994fd5d816ccb",
      executable: "whisper-cli.exe",
    });
    expect(WHISPER_ASSETS["linux-x64"]).toMatchObject({
      name: "whisper-bin-ubuntu-x64.tar.gz",
      sha256: "a72becf15d7917f990f6313867a52638b82b7f9ef237fb0c980dac56a135781c",
      executable: "whisper-cli",
    });
    expect(WHISPER_MODEL).toMatchObject({
      name: "ggml-base-q5_1.bin",
      sha256: "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898",
      bytes: 59_707_625,
    });
    expect(WHISPER_VAD).toMatchObject({
      name: "ggml-silero-v5.1.2.bin",
      sha256: "29940d98d42b91fbd05ce489f3ecf7c72f0a42f027e4875919a28fb4c04ea2cf",
      bytes: 885_098,
    });
  });

  it("targets only the platforms whisper.cpp ships for", () => {
    expect(targetForHost("win32", "x64")).toBe("win32-x64");
    expect(targetForHost("linux", "x64")).toBe("linux-x64");
    expect(targetForHost("darwin", "arm64")).toBeNull();
    expect(targetForHost("linux", "arm64")).toBeNull();
    expect(targetForHost("freebsd", "x64")).toBeNull();
  });

  it("rejects bytes that do not match the pin", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(() => verifySha256("abc", "00", "archive")).toThrow(/failed SHA-256 verification/);
  });

  it("leaves macOS alone", async () => {
    const log = vi.fn();
    const result = await stageWhisper({ platform: "darwin", arch: "arm64", root: fixture(), log });
    expect(result).toEqual({ staged: false, target: null });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Apple"));
  });

  it("refuses a tampered archive before touching the tree", async () => {
    const root = fixture();
    const archiveDir = join(root, "archives");
    mkdirSync(archiveDir);
    writeFileSync(join(archiveDir, "whisper-bin-ubuntu-x64.tar.gz"), "not-the-release");
    await expect(stageWhisper({
      root,
      platform: "linux",
      arch: "x64",
      archiveDir,
      log: () => {},
    })).rejects.toThrow(/failed SHA-256 verification/);
    expect(existsSync(join(root, "dist-native"))).toBe(false);
  });

  it("names the missing archive instead of downloading silently", async () => {
    const root = fixture();
    const fetchImpl = vi.fn();
    await expect(stageWhisper({
      root,
      platform: "win32",
      arch: "x64",
      archiveDir: join(root, "nothing-here"),
      fetchImpl,
      log: () => {},
    })).rejects.toThrow(/not in OMB_WHISPER_ARCHIVE_DIR/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
