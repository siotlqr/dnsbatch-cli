# dnsbatch-cli

`dnsbatch-cli` is a small batch DNS resolver. It reads one domain per line, looks up A and CNAME records, and writes a CSV file. I built it as a learning project around Node's built-in DNS and file APIs.

## Quick start

```sh
node --experimental-strip-types src/cli.ts domains.txt --types A,CNAME --out results.csv
```

`domains.txt`:

```text
alpha.test
www.beta.test
```

`results.csv`:

```csv
domain,A,CNAME
alpha.test,192.0.2.10,
www.beta.test,,beta.test
```

## Flags

| Flag | Default | Notes |
| --- | --- | --- |
| `--types` | `A,CNAME` | Comma-separated record types. Only `A` and `CNAME` are supported. |
| `--out` | `dns-results.csv` | CSV path to write after all lookups finish. |
| `--concurrency` | `5` | Number of lookups in flight at once. Allowed range is 1 to 32. |
| `--help` | | Prints usage and exits with code 0. |

There are no environment variables. Input lines starting with `#` are ignored.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | CSV written successfully, or help was shown. |
| `1` | Input file could not be read or the output file could not be written. |
| `2` | Bad arguments, unsupported record type, or no domains in the input file. |

## Tests

```sh
npm test
```

The tests use `node:test` and an injected lookup function, so they do not touch the network.
