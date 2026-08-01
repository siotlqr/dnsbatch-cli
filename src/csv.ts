import type { RecordType, ResolveRow } from "./resolver.ts";

export function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsvRow(values: string[]): string {
  return values.map(escapeCsv).join(",");
}

export function rowsToCsv(rows: ResolveRow[], types: RecordType[]): string {
  const lines = [toCsvRow(["domain", ...types])];
  for (const row of rows) {
    const cells = types.map((type) => (row.values[type] ?? []).join("|"));
    lines.push(toCsvRow([row.domain, ...cells]));
  }
  return `${lines.join("\n")}\n`;
}
