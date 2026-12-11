import test from "node:test";
import assert from "node:assert/strict";
import { escapeCsv, rowsToCsv } from "../src/csv.ts";

test("escapeCsv quotes commas and quotes", () => {
  assert.equal(escapeCsv('a,b"c'), '"a,b""c"');
});

test("rowsToCsv adds a header and joins multiple values", () => {
  const rows = [{
    domain: "alpha.test",
    values: { A: ["192.0.2.10", "192.0.2.11"], CNAME: [] },
    error: "",
  }];
  assert.equal(rowsToCsv(rows, ["A", "CNAME"]), "domain,A,CNAME\nalpha.test,192.0.2.10|192.0.2.11,\n");
});
