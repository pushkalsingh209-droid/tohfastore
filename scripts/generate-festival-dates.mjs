// Calculates Hindu festival dates and writes app/utils/festivalDates.ts.
//   node scripts/generate-festival-dates.mjs
//
// Why generated and checked in, not computed per request or typed by hand:
// the table can be read, reviewed and corrected (a local panchang can differ
// by a day), and no dependency or CPU is added to the site.
//
// Method: apparent sun longitude and the main terms of the moon's longitude
// (Meeus, Astronomical Algorithms ch. 25 and 47) give the tithi; the sun's
// sidereal sign (Lahiri) at each new moon names the lunar month (amanta).
// A festival falls on the day its tithi is running at the hour it is observed,
// reckoned for Delhi (IST).
import { writeFileSync } from "node:fs";

const RAD = Math.PI / 180;
const DAY = 86400000;
const norm = (x) => ((x % 360) + 360) % 360;
const centuries = (ms) => (ms / DAY + 2440587.5 - 2451545) / 36525;

function sunLongitude(ms) {
  const t = centuries(ms);
  const l0 = 280.46646 + 36000.76983 * t;
  const m = (357.52911 + 35999.05029 * t) * RAD;
  const c = (1.914602 - 0.004817 * t) * Math.sin(m) + 0.019993 * Math.sin(2 * m) + 0.000289 * Math.sin(3 * m);
  return norm(l0 + c - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD));
}

// [D, M, M', F, coefficient in millionths of a degree]
const MOON_TERMS = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116],
  [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758],
  [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528],
  [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036], [2, 0, 2, 0, 3994],
  [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
];

function moonLongitude(ms) {
  const t = centuries(ms);
  const l = 218.3164477 + 481267.88123421 * t;
  const d = 297.8501921 + 445267.1114034 * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const mp = 134.9633964 + 477198.8675055 * t;
  const f = 93.272095 + 483202.0175233 * t;
  const e = 1 - 0.002516 * t;
  let sum = 0;
  for (const [a, b, c, g, coefficient] of MOON_TERMS) {
    sum += coefficient * e ** Math.abs(b) * Math.sin((a * d + b * m + c * mp + g * f) * RAD);
  }
  return norm(l + sum / 1e6 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD));
}

const elongation = (ms) => norm(moonLongitude(ms) - sunLongitude(ms));
// 1..30: 1-15 waxing (15 = full moon), 16-30 waning (30 = new moon).
const tithi = (ms) => Math.floor(elongation(ms) / 12) + 1;

function newMoonBefore(ms) {
  let hi = ms - (elongation(ms) / 12.19) * DAY;
  let lo = hi - 1.5 * DAY;
  hi += 1.5 * DAY;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (elongation(mid) > 180) lo = mid;
    else hi = mid;
  }
  return hi;
}

const ayanamsa = (ms) => 23.853 + 1.3968 * centuries(ms);
const siderealSign = (ms) => Math.floor(norm(sunLongitude(ms) - ayanamsa(ms)) / 30);

// 0 = Chaitra ... 11 = Phalguna. An adhik (extra) month is one in which the sun
// changes no sign; festivals are kept in the regular month that follows.
function lunarMonth(ms) {
  const start = newMoonBefore(ms);
  const next = newMoonBefore(start + 32 * DAY);
  return { month: (siderealSign(start) + 1) % 12, adhik: siderealSign(start) === siderealSign(next) };
}

// month is amanta, tithiNo as above, hour is IST (24 = midnight ending the day).
const FESTIVALS = [
  ["vasant-panchami", 10, 5, 10],
  ["maha-shivratri", 10, 29, 24],
  ["holi", 11, 15, 18.5, 1], // colours are played the day after Holika Dahan
  ["ram-navami", 0, 9, 12],
  ["hanuman-jayanti", 0, 15, 7],
  ["akshaya-tritiya", 1, 3, 10],
  ["guru-purnima", 3, 15, 10],
  ["raksha-bandhan", 4, 15, 13.5],
  ["janmashtami", 4, 23, 24],
  ["ganesh-chaturthi", 5, 4, 12],
  ["navratri", 6, 1, 6.5],
  ["dussehra", 6, 10, 14.5],
  ["karva-chauth", 6, 19, 20.5],
  ["dhanteras", 6, 28, 18.5],
  ["diwali", 6, 30, 18.5],
];

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const at = (dayMs, hour) => dayMs + (hour - 5.5) * 3600000;

export function festivalDates(year) {
  const found = {};
  for (let day = Date.UTC(year, 0, 1); day < Date.UTC(year + 1, 0, 1); day += DAY) {
    for (const [key, month, tithiNo, hour, shift = 0] of FESTIVALS) {
      if (found[key]) continue;
      const now = tithi(at(day, hour));
      // A short tithi can begin and end between two observance hours; it then
      // belongs to the day on which the hour was skipped over it.
      const before = tithi(at(day - DAY, hour));
      const previous = tithiNo === 1 ? 30 : tithiNo - 1;
      const skipped = before === previous && now === (tithiNo % 30) + 1;
      if (now !== tithiNo && !skipped) continue;
      // Name the month from inside the tithi (a new-moon tithi still belongs
      // to the month it closes).
      const probe = skipped ? at(day - DAY, hour) + DAY / 2 : at(day, hour);
      const lunar = lunarMonth(tithiNo === 30 ? probe - DAY : probe);
      if (lunar.month !== month || lunar.adhik) continue;
      found[key] = iso(day + shift * DAY);
    }
  }
  return found;
}

// Published dates that the calculation misses by a day (rules such as Bhadra
// timing that it doesn't model). Kept here so re-running doesn't lose them.
const PUBLISHED = {
  2027: { "raksha-bandhan": "2027-08-17", janmashtami: "2027-08-25", navratri: "2027-09-30" },
};

const FIRST = 2027;
const LAST = 2040;
const rows = [];
for (let year = FIRST; year <= LAST; year++) {
  const dates = { ...festivalDates(year), ...PUBLISHED[year] };
  const missing = FESTIVALS.filter(([key]) => !dates[key]).map(([key]) => key);
  if (missing.length) console.warn(year, "missing:", missing.join(", "));
  rows.push(`  ${year}: ${JSON.stringify(dates)},`);
}
writeFileSync(
  "app/utils/festivalDates.ts",
  `// GENERATED by scripts/generate-festival-dates.mjs -- calculated for Delhi (IST).
// A local panchang can differ by a day: correct a date here by hand if needed
// (re-running the script overwrites hand edits).
export const FESTIVAL_DATES: Record<number, Record<string, string>> = {
${rows.join("\n")}
};
`,
);

// Known published dates, to measure the method against.
if (process.argv.includes("--check")) {
  console.log(JSON.stringify({ 2024: festivalDates(2024), 2025: festivalDates(2025), 2026: festivalDates(2026), 2027: festivalDates(2027) }, null, 1));
}
