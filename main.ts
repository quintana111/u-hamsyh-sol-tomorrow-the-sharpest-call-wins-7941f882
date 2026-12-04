// SOL Tomorrow: The Sharpest Call Wins
// Writes the locked entry text (no trailing newline) to the resolved output path.
//
// Output resolution:
//   1. MAKEFUN_OUTPUT_DIR -> join entry.txt
//   2. OUTPUT_PATH
//   3. argv[2] (directory -> join entry.txt, file -> use directly)
//   4. default /output/entry.txt
// Paths from the environment resolve against the script dir; a relative
// argv[2] resolves against process.cwd(), never the script dir.
// The write is atomic (temp file + rename) with an explicit UTF-8 encoding
// and an fsync before the rename, so a partial write can never land.
// Never writes into the repo dir.
import { writeFileSync, existsSync, statSync, mkdirSync, renameSync, openSync, fsyncSync, closeSync } from "node:fs";
import { join, resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY =
  "SOL closes tomorrow at $63-$64: BTC is down 5.4% to $50,466 and SOL already broke $68 support to a 7-day low of $66.50, so the selloff carries into the $63-$65 demand zone. Wrong if SOL reclaims $68.50 — that would mark a failed breakdown and a squeeze back toward $70.";

function resolveOutputPath(scriptDir: string): string {
  if (process.env.MAKEFUN_OUTPUT_DIR) {
    return join(resolve(scriptDir, process.env.MAKEFUN_OUTPUT_DIR), "entry.txt");
  }
  if (process.env.OUTPUT_PATH) {
    return resolve(scriptDir, process.env.OUTPUT_PATH);
  }
  const arg = process.argv[2];
  if (arg) {
    const p = resolve(arg); // relative argv paths resolve against process.cwd()
    const isDir = arg.endsWith(sep) || (existsSync(p) && statSync(p).isDirectory());
    return isDir ? join(p, "entry.txt") : p;
  }
  return "/output/entry.txt";
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outPath = resolveOutputPath(scriptDir);
mkdirSync(dirname(outPath), { recursive: true });

// Atomic, fsync-safe UTF-8 write: write the full bytes to a temp file in the
// same directory, fsync it, then rename over the destination.
const tmpPath = join(dirname(outPath), `.entry.${process.pid}.tmp`);
const fd = openSync(tmpPath, "w");
try {
  writeFileSync(fd, ENTRY, "utf8");
  fsyncSync(fd);
} finally {
  closeSync(fd);
}
renameSync(tmpPath, outPath);
