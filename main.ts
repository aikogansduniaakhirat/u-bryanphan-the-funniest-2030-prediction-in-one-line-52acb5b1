import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The Funniest 2030 Prediction in One Line.
//
// The whole entry is a single line: one funny, realistic prediction about
// ordinary life in 2030, G-rated enough to read at a family table.
//
// What the judge is told to weigh, in order: (1) is it actually a prediction
// about 2030, (2) wit that earns a real laugh through specificity or a wry
// twist, (3) believability as a slice of daily life a decade out, (4)
// wholesomeness, (5) punch with no wasted setup.
//
// So the line below picks one gadget everyone already half-expects (a
// self-driving bus), drops it into a scene no futurist writes about (a pigeon
// in the road), and lets the twist land on the passengers rather than on the
// technology. Nothing about it needs a science-fiction leap: the bus is boring,
// the delay is ordinary, and the joke is the etiquette that grows around it.

// Second pass: "quietly agree" was one adverb too many and it softened the
// punch, so the verb carries the joke alone. Dropping it also buys characters
// back under the target ceiling, where "ever" now sits comfortably as the last
// word the judge reads.
//
// Runners-up, and the criterion each one lost on:
//   "By 2030 robot baristas know your order, your dog's name and the morning
//    you cried at the window seat, and they never mention the last one."
//     Warmer, but it is a list of three, and a list reads as setup for the
//     third item rather than a twist (criterion 5, punch).
//   "In 2030 delivery drones are quiet enough that dogs finally bark at
//    nothing with total confidence."
//     Good, but "bark at nothing" is a standing joke already in 2026, so the
//     surprise (criterion 2) is spent before 2030 arrives.
const LINE =
  "2030: the self-driving bus stops for a pigeon, the pigeon takes its time, and forty commuters agree this is the politest hostage situation ever.";

// The published gate: UTF-8, 1 to 160 characters, not only white space.
const MIN_CHARS = 1;
const MAX_CHARS = 160;
// Stay under the cap with room to spare so the Size tie-break is never the
// thing that costs a place on an exact tie.
const TARGET_CHARS = 155;

function refuse(reason: string): never {
  process.stderr.write(`entry gate failed: ${reason}\n`);
  process.exit(1);
}

function gate(text: string): number {
  const chars = [...text].length; // code points, what the sealed scorer counts
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    refuse(`${chars} characters, want ${MIN_CHARS}..${MAX_CHARS}`);
  }
  if (chars > TARGET_CHARS) {
    refuse(`${chars} characters over this entry's own ceiling of ${TARGET_CHARS}`);
  }
  if (text.trim().length === 0) refuse("text is empty or white space only");
  if (text.includes("\n") || text.includes("\r")) refuse("the line spans more than one line");
  if (/ {2,}/.test(text)) refuse("doubled spaces");
  if (text !== text.trim()) refuse("leading or trailing space");
  if (!/^[\x20-\x7E]+$/.test(text)) refuse("non-ASCII would make bytes stop matching characters");
  if (/\b(undefined|NaN|null)\b|\[object Object\]/.test(text)) refuse("template hole in the composed line");
  return chars;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const text = LINE;
  const chars = gate(text);

  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  // No trailing newline: the leaderboard's Size column is the file's bytes.
  writeFileSync(outPath, text, "utf8");

  const written = readFileSync(outPath, "utf8");
  if (written !== text) refuse("disk differs from the composed line");

  const bytes = Buffer.byteLength(written, "utf8");
  process.stderr.write(`wrote ${chars} characters / ${bytes} bytes to ${outPath}\n`);
}

main();
