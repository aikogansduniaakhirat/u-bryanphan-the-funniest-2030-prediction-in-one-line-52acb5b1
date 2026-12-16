/**
 * "The Funniest 2030 Prediction in One Line" — entry writer.
 *
 * The deliverable is a single sentence. Everything else in this file exists to
 * make sure that sentence reaches ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt
 * byte for byte, or not at all. Node 22, standard library, no network.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// The entry. One constant, one line, verbatim. Never composed, never a
// template — nothing here can leak "undefined" into the sentence.
// ---------------------------------------------------------------------------
//
// Why an ordinary bus and an ordinary pigeon, instead of a technology gag:
//
// A "technology gag" asks the reader to admire the gadget — the bus that
// parks itself, the drone that reads your face — and the laugh has to come
// from the machine behaving cleverly. That is a spec sheet with a punchline,
// and it ages the moment the real 2030 ships something slightly different.
// A pigeon needs no explanation and no upgrade path: it is the same bird in
// 2026 and in 2030, so the only thing that has actually changed is the bus.
// Because the bird is unimpressed by the future, the reader gets to be
// unimpressed too — and being unimpressed by a self-driving bus is a much
// funnier position than being amazed by one.
//
// Why the twist lands on the commuters and not on the bus:
//
// If the bus were the joke ("it stopped for a pigeon — how quirky"), the
// sentence would end as a product review. Instead the bus does the correct,
// boring thing, and the humans do the funny thing: forty adults, half of them
// late for work, quietly reclassify a two-minute delay as a "politest hostage
// situation". The comedy is in the etiquette they invent to avoid admitting
// they are powerless — which is exactly what daily life a decade out will
// feel like. The bus is the straight man; the passengers get the punchline.
const LINE =
  "2030: the self-driving bus stops for a pigeon, the pigeon takes its time, and forty commuters agree this is the politest hostage situation ever.";

// ---------------------------------------------------------------------------
// Published limits. Anything outside these is not written at all.
// ---------------------------------------------------------------------------
const MIN_CHARS = 1;
const MAX_CHARS = 160;
/** Printable ASCII only: above this, bytes stop matching characters. */
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/;
/** Cheap tell that a template expression never got filled in. */
const TEMPLATE_HOLE = /\$\{|\b(undefined|NaN|null)\b|\[object Object\]/;

/** Exit non-zero, naming the rule that was broken. */
function halt(rule: string, detail: string): never {
  process.stderr.write(`refused — broke the "${rule}" rule: ${detail}\n`);
  process.exit(1);
}

/**
 * Validate the line and return what the writer needs to report.
 * Every check is fatal: a broken line must leave no file behind.
 */
// Check order is deliberate: the arithmetic length test is O(1) and decides
// most bad candidates on its own. Then the shape checks that must name
// themselves precisely (newline, edge spaces), then the whole-string scans
// (doubled spaces, printable ASCII), and the template-hole probe last — it is
// the most expensive and the least likely to fire.
function inspect(text: string): number {
  // Two different numbers matter here, so keep them apart:
  //   chars -> code points, which is what the 1..160 character limit counts;
  //   bytes -> UTF-8 bytes on disk, which is what the Size column shows.
  // They are equal for pure ASCII (the only thing this gate lets through),
  // but the check is written against code points so a stray emoji or accent
  // cannot slip past on a byte count that happens to look small.
  const chars = [...text].length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    halt("length 1..160", `${chars} characters is outside ${MIN_CHARS}..${MAX_CHARS}`);
  }
  // A newline is tested before trim() and before the ASCII scan: both of those
  // would also reject a multi-line string, but they would blame the wrong rule
  // ("edge spaces", "ASCII only") when the real fault is that it is not one line.
  if (/[\r\n]/.test(text)) {
    halt("one line", "the text contains a newline or carriage return");
  }
  if (text !== text.trim()) {
    halt("no edge spaces", "the text has a leading or trailing space");
  }
  if (text.trim().length === 0) {
    halt("not blank", "the text is white space only");
  }
  if (text.includes("  ")) {
    halt("no doubled spaces", "two or more spaces in a row");
  }
  if (!PRINTABLE_ASCII.test(text)) {
    halt("ASCII only", "a non-ASCII character would make bytes stop matching characters");
  }
  if (TEMPLATE_HOLE.test(text)) {
    halt("no template holes", "the text still holds an unfilled ${...}, undefined, NaN, null or [object Object]");
  }

  // Bytes are deliberately not returned: the honest byte count is the one
  // measured on the file after the write, not the one predicted here.
  return chars;
}

/** Resolve the output directory the same way the shell default does. */
function outputDir(): string {
  const configured = process.env.MAKEFUN_OUTPUT_DIR;
  return configured !== undefined && configured.length > 0 ? configured : "/output";
}

function main(): void {
  const chars = inspect(LINE);
  const dir = outputDir();
  const outPath = join(dir, "entry.txt");

  mkdirSync(dir, { recursive: true });
  // No trailing newline: the leaderboard's Size column is this file's bytes.
  writeFileSync(outPath, LINE, "utf8");

  // Byte-exact verification: decode-free. The string we meant to write is
  // re-encoded and compared against the raw bytes on disk with Buffer.compare,
  // so a BOM, a lost character or a stray newline is caught as a mismatch
  // rather than being smoothed over by a UTF-8 round trip.
  const onDisk = readFileSync(outPath);
  const intended = Buffer.from(LINE, "utf8");
  if (Buffer.compare(onDisk, intended) !== 0) {
    halt(
      "read-back",
      `the bytes at ${outPath} differ from the string in memory ` +
        `(disk ${onDisk.length} bytes, memory ${intended.length} bytes)`,
    );
  }

  process.stderr.write(
    `chars=${chars} bytes=${onDisk.length} path=${outPath}\n`,
  );
}

main();
