import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTypes, resolveDomains, mapLimit, type Lookup } from "../src/resolver.ts";
import { escapeCsv, rowsToCsv } from "../src/csv.ts";

test("normalizeTypes trims, uppercases, and dedupes", () => {
  assert.deepEqual(normalizeTypes("a, CNAME, a"), ["A", "CNAME"]);
});

test("normalizeTypes rejects unsupported types", () => {
  assert.throws(() => normalizeTypes("A,MX"), /Unsupported record type/);
});

test("mapLimit keeps input order", async () => {
  const result = await mapLimit([1, 2, 3, 4], 2, async (value) => {
    await new Promise((resolve) => setTimeout(resolve, value === 1 ? 5 : 1));
    return value * 2;
  });
  assert.deepEqual(result, [2, 4, 6, 8]);
});

test("resolveDomains records lookup errors without stopping", async () => {
  const seen: string[] = [];
  const lookup: Lookup = async (domain, type) => {
    seen.push(`${domain}:${type}`);
    if (domain === "bad.test") {
      throw new Error("NXDOMAIN");
    }
    return type === "A" ? ["192.0.2.10"] : ["alias.test"];
  };
  const rows = await resolveDomains(["alpha.test", "bad.test"], ["A", "CNAME"], 2, lookup);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].values.A, ["192.0.2.10"]);
  assert.match(rows[1].error, /A: NXDOMAIN/);
  assert.equal(seen.length, 4);
});

test("rowsToCsv escapes cells and joins multiple values", () => {
  const rows = [{
    domain: "alpha.test",
    values: { A: ["192.0.2.10", "192.0.2.11"], CNAME: [] },
    error: "",
  }];
  assert.equal(rowsToCsv(rows, ["A", "CNAME"]), "domain,A,CNAME\nalpha.test,192.0.2.10|192.0.2.11,\n");
});

test("escapeCsv quotes commas and quotes", () => {
  assert.equal(escapeCsv('a,b"c'), '"a,b""c"');
});
