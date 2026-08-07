import { resolve4, resolveCname } from "node:dns/promises";

export type RecordType = "A" | "CNAME";
export type Lookup = (domain: string, type: RecordType) => Promise<string[]>;

export type ResolveRow = {
  domain: string;
  values: Record<string, string[]>;
  error: string;
};

const SUPPORTED: RecordType[] = ["A", "CNAME"];

export function normalizeTypes(input: string): RecordType[] {
  const parts = input.split(",").map((part) => part.trim().toUpperCase()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error("At least one record type is required");
  }
  const types: RecordType[] = [];
  for (const part of parts) {
    if (!SUPPORTED.includes(part as RecordType)) {
      throw new Error(`Unsupported record type: ${part}`);
    }
    if (!types.includes(part as RecordType)) {
      types.push(part as RecordType);
    }
  }
  return types;
}

export async function dnsLookup(domain: string, type: RecordType): Promise<string[]> {
  if (type === "A") {
    return resolve4(domain);
  }
  return resolveCname(domain);
}

export async function resolveDomain(domain: string, types: RecordType[], lookup: Lookup = dnsLookup): Promise<ResolveRow> {
  const values: Record<string, string[]> = {};
  const errors: string[] = [];
  for (const type of types) {
    try {
      values[type] = await lookup(domain, type);
    } catch (error) {
      values[type] = [];
      errors.push(`${type}: ${errorMessage(error)}`);
    }
  }
  return { domain, values, error: errors.join("; ") };
}

export async function resolveDomains(domains: string[], types: RecordType[], concurrency = 5, lookup: Lookup = dnsLookup): Promise<ResolveRow[]> {
  const unique = [...new Set(domains.map((domain) => domain.trim().toLowerCase()).filter(Boolean))];
  const limit = Math.max(1, Math.min(32, concurrency));
  return mapLimit(unique, limit, (domain) => resolveDomain(domain, types, lookup));
}

export async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(runners);
  return results;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
