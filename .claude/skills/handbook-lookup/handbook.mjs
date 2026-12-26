// Prints one part of docs/HANDBOOK.html as plain text, so a lookup costs a few
// thousand tokens instead of the whole file. Chosen over splitting the handbook
// into many files: it is also published as one page and served at /handbook.
// Run from the repo root.
import { readFileSync } from "node:fs";

const html = readFileSync("docs/HANDBOOK.html", "utf8");
const [cmd = "list", arg] = process.argv.slice(2);

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rarr: "->", larr: "<-", mdash: "-", ndash: "-", middot: "·", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', le: "<=", ge: ">=", times: "x", sect: "§", hellip: "..." };

const text = (s) =>
  s
    .replace(/<(svg|style)[\s\S]*?<\/\1>/g, "")
    .replace(/<\/t[dh]>\s*/g, " | ")
    .replace(/<li[^>]*>/g, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n) => ENTITIES[n] ?? m)
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();

// Headings without an id get one from their title (the eyebrow span is dropped).
const headings = [...html.matchAll(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g)].map((m) => {
  const title = text(m[3].replace(/<span class="eyebrow">[\s\S]*?<\/span>/, "")).replace(/\s+/g, " ");
  const id = /id="([^"]+)"/.exec(m[2])?.[1] ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { level: Number(m[1]), id, title, start: m.index };
});

// A section ends at the next heading of the same or higher level, or where its tab ends.
function section(i) {
  const h = headings[i];
  const next = headings.slice(i + 1).find((x) => x.level <= h.level);
  let end = next ? next.start : html.length;
  const tabEnd = html.indexOf('<section class="tab"', h.start);
  if (tabEnd !== -1 && tabEnd < end) end = tabEnd;
  return html.slice(h.start, end);
}

// The change log is by far the largest part, so it is only ever read by row.
const logStart = html.indexOf('<section id="changelog"');
const rows = () => html.slice(logStart).match(/<tr>\s*<td>[\s\S]*?<\/tr>/g) ?? [];

if (cmd === "list") {
  for (const h of headings.filter((h) => h.start < logStart)) console.log(`${h.level === 3 ? "  " : ""}${h.id}  (${h.title})`);
  console.log("\nchange log: use `log [n]` or `search <term>`");
} else if (cmd === "log") {
  console.log(rows().slice(0, Number(arg ?? 3)).map(text).join("\n---\n"));
} else if (cmd === "search" && arg) {
  const q = arg.toLowerCase();
  headings.forEach((h, i) => {
    if (h.start < logStart && text(section(i)).toLowerCase().includes(q)) console.log(`section: ${h.id}`);
  });
  const hits = rows().map(text).filter((r) => r.toLowerCase().includes(q));
  console.log(`change-log rows matching: ${hits.length}`);
  for (const r of hits.slice(0, 5)) console.log(`  ${r.replace(/\s+/g, " ").slice(0, 160)}`);
} else {
  const i = headings.findIndex((h) => h.id === cmd);
  if (i === -1) {
    console.error(`No section "${cmd}". Run with "list".`);
    process.exit(1);
  }
  console.log(text(section(i)));
}
