import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const OLD_PLUGIN_ID = "quota-guard";
export const NEW_PLUGIN_ID = "agent-policy";

export function defaultPaseoHome(): string {
  return process.env.PASEO_HOME || path.join(os.homedir(), ".paseo");
}

/**
 * Moves per-host plugin settings from the legacy `quota-guard` folder to `agent-policy`.
 * Never overwrites existing `agent-policy` settings, and always removes the old entry.
 */
export function migrateHostSettingsFile(paseoHome = defaultPaseoHome()): boolean {
  const settingsRoot = path.join(paseoHome, "plugin-settings");
  const oldDir = path.join(settingsRoot, OLD_PLUGIN_ID);
  const oldFile = path.join(oldDir, `${OLD_PLUGIN_ID}.json`);
  if (!fs.existsSync(oldFile)) return false;

  const newDir = path.join(settingsRoot, NEW_PLUGIN_ID);
  const newFile = path.join(newDir, `${NEW_PLUGIN_ID}.json`);
  if (!fs.existsSync(newFile)) {
    fs.mkdirSync(newDir, { recursive: true });
    fs.copyFileSync(oldFile, newFile);
  }
  fs.unlinkSync(oldFile);
  try {
    if (fs.readdirSync(oldDir).length === 0) fs.rmdirSync(oldDir);
  } catch {
    // Ignore if the legacy folder was already removed or has unrelated files.
  }
  return true;
}
