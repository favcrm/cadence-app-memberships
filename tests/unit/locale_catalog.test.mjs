import { describe, expect, test } from "bun:test";
import { MESSAGES } from "../../src/i18n/messages.ts";

function collectLeafKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("Memberships translation catalog", () => {
  test("en and zh-TW dictionaries have identical non-empty nested key sets", () => {
    const enKeys = collectLeafKeys(MESSAGES.en);
    const zhKeys = collectLeafKeys(MESSAGES["zh-TW"]);
    expect(zhKeys).toEqual(enKeys);
    expect(MESSAGES.en.tiers.membersCount(2)).toBe("2 members");
    expect(MESSAGES["zh-TW"].tiers.membersCount(2)).toBe("2 位會員");
  });
});
