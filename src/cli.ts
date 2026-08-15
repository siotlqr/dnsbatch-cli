import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import process from "node:process";
import { normalizeTypes, resolveDomains, errorMessage, type RecordType } from "./resolver.ts";
import { rowsToCsv } from "./csv.ts";

export type CliOptions = {
  input: string;
  types: RecordType[];
  out: string;
  concurrency: number;
};

const HELP = `Usage: dnsbatch <domains.txt> [options]

Options:
  --types <list>        Record types to resolve (default: A,CNAME)
  --out <file>          CSV output path (default: dns-results.csv)
  --concurrency <n>     Parallel lookups, 1-32 (default: 5)
  --help                Show this help

Example:
  dnsbatch domains.txt --types A,CNAME --out results.csv`;

export function parseArgs(argv: string[]): CliOptions | null {
  const args = [...argv];
  if (args.includes("--help") || args.includes("-h")) {
    return null;
  }
  let input = "";
  let types: RecordType[] = ["A", "CNAME"];
  let out = "dns-results.csv";
  let concurrency = 5;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--types") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--types needs a value");
      }
      index += 1;
      types = normalizeTypes(value);
    } else if (arg === "--out") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--out needs a value");
      }
      index += 1;
      out = value;
    } else if (arg === "--concurrency") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--concurrency needs a value");
      }
      index += 1;
      concurrency = Number.parseInt(value, 10);
      if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 32) {
        throw new Error("--concurrency must be an integer from 1 to 32");
      }
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!input) {
      input = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!input) {
    throw new Error("Missing domains file");
  }
  return { input, types, out, concurrency };
}

export function parseDomains(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  let options: CliOptions | null;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(errorMessage(error));
    return 2;
  }
  if (!options) {
    console.log(HELP);
    return 0;
  }
  try {
    const text = await readFile(options.input, "utf8");
    const domains = parseDomains(text);
    if (domains.length === 0) {
      console.error("No domains found in input file");
      return 2;
    }
    const rows = await resolveDomains(domains, options.types, options.concurrency);
    await writeFile(options.out, rowsToCsv(rows, options.types), "utf8");
    const failures = rows.filter((row) => row.error.length > 0).length;
    console.error(`Wrote ${rows.length} rows to ${options.out}`);
    if (failures > 0) {
      console.error(`${failures} rows had lookup errors`);
    }
    return 0;
  } catch (error) {
    console.error(errorMessage(error));
    return 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  main().then((code) => {
    process.exitCode = code;
  }).catch((error) => {
    console.error(errorMessage(error));
    process.exitCode = 1;
  });
}
