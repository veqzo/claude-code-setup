import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { migrateHostSettingsFile } from "./settings-migration.ts";

function makeTempPaseoHome(t: test.TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "paseo-settings-mig-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("moves existing quota-guard settings to agent-policy and removes the old entry", (t) => {
  const paseoHome = makeTempPaseoHome(t);
  const oldDir = path.join(paseoHome, "plugin-settings", "quota-guard");
  const oldFile = path.join(oldDir, "quota-guard.json");
  const newFile = path.join(paseoHome, "plugin-settings", "agent-policy", "agent-policy.json");
  const payload = JSON.stringify({ version: 3, values: { pollSeconds: 180, switchHintPct: 75 } });

  fs.mkdirSync(oldDir, { recursive: true });
  fs.writeFileSync(oldFile, payload, "utf8");

  const migrated = migrateHostSettingsFile(paseoHome);

  assert.equal(migrated, true);
  assert.equal(fs.existsSync(oldFile), false);
  assert.equal(fs.existsSync(oldDir), false);
  assert.equal(fs.readFileSync(newFile, "utf8"), payload);
});

test("does not overwrite existing agent-policy settings and still removes the old entry", (t) => {
  const paseoHome = makeTempPaseoHome(t);
  const oldDir = path.join(paseoHome, "plugin-settings", "quota-guard");
  const oldFile = path.join(oldDir, "quota-guard.json");
  const newDir = path.join(paseoHome, "plugin-settings", "agent-policy");
  const newFile = path.join(newDir, "agent-policy.json");

  const oldPayload = JSON.stringify({ version: 3, values: { pollSeconds: 180 } });
  const newPayload = JSON.stringify({ version: 3, values: { pollSeconds: 420 } });

  fs.mkdirSync(oldDir, { recursive: true });
  fs.mkdirSync(newDir, { recursive: true });
  fs.writeFileSync(oldFile, oldPayload, "utf8");
  fs.writeFileSync(newFile, newPayload, "utf8");

  const migrated = migrateHostSettingsFile(paseoHome);

  assert.equal(migrated, true);
  assert.equal(fs.existsSync(oldFile), false);
  assert.equal(fs.existsSync(oldDir), false);
  assert.equal(fs.readFileSync(newFile, "utf8"), newPayload);
});

test("returns false when no quota-guard settings exist", (t) => {
  const paseoHome = makeTempPaseoHome(t);
  assert.equal(migrateHostSettingsFile(paseoHome), false);
});
