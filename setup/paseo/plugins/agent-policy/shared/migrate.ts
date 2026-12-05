function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findActiveAccount(accounts: unknown, activeAccount: unknown): Record<string, unknown> | null {
  if (!Array.isArray(accounts)) return null;
  const records = accounts.filter(isRecord);
  if (typeof activeAccount === "string") {
    return records.find((entry) => entry.id === activeAccount) ?? null;
  }
  return records[0] ?? null;
}

/** Migrates stored agent-policy settings from earlier schema versions. */
export function migrateSettings(values: unknown, fromVersion: number): unknown {
  if (fromVersion >= 3 || !isRecord(values)) {
    return values;
  }
  const { accounts, activeAccount, ...rest } = values;
  const oldActive = findActiveAccount(accounts, activeAccount);
  const existingCaps = isRecord(rest.caps) ? rest.caps : null;
  if (oldActive && isRecord(oldActive.caps) && (!existingCaps || existingCaps.gemini === undefined)) {
    rest.caps = { ...(existingCaps ?? {}), gemini: { ...oldActive.caps } };
  }
  return rest;
}
