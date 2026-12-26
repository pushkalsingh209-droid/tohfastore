// app/utils/festivals.ts
// The festival calendar: what each festival is, which pieces suit it, and
// "what comes next". Dates live in the generated festivalDates.ts.
import { FESTIVAL_DATES } from "@/app/utils/festivalDates";

export interface Festival {
  key: string;
  name: string;
  about: string;
  // Tested against a product's "name category".
  products: RegExp;
  // Tested against a blog post's title and keywords.
  stories: RegExp;
}

export const FESTIVALS: Festival[] = [
  { key: "vasant-panchami", name: "Vasant Panchami", about: "Saraswati Puja, welcoming spring and learning.", products: /saraswati|sarswati/i, stories: /saraswati|vasant|basant/i },
  { key: "maha-shivratri", name: "Maha Shivratri", about: "The great night of Shiva.", products: /\bshiv|natraj|ardhanari/i, stories: /shiv|mahadev|nataraj/i },
  { key: "holi", name: "Holi", about: "The festival of colours.", products: /krishna|gopal/i, stories: /holi\b|krishna|radha/i },
  { key: "ram-navami", name: "Ram Navami", about: "The birth of Shri Ram.", products: /\bram\b/i, stories: /\bram\b|ramayan|ram navami/i },
  { key: "hanuman-jayanti", name: "Hanuman Jayanti", about: "The birth of Hanuman.", products: /hanuman/i, stories: /hanuman/i },
  { key: "akshaya-tritiya", name: "Akshaya Tritiya", about: "A day for new beginnings and lasting prosperity.", products: /lakshmi|laxmi|kuber/i, stories: /akshaya|lakshmi|kuber/i },
  { key: "guru-purnima", name: "Guru Purnima", about: "Honouring teachers.", products: /buddha|bhudha|\bsai\b|saraswati|sarswati/i, stories: /guru|buddha/i },
  { key: "raksha-bandhan", name: "Raksha Bandhan", about: "Brothers and sisters.", products: /earring|keychain|krishna/i, stories: /raksha|rakhi|sister|brother/i },
  { key: "janmashtami", name: "Janmashtami", about: "The birth of Krishna.", products: /krishna|gopal/i, stories: /janmashtami|krishna|gopal/i },
  { key: "ganesh-chaturthi", name: "Ganesh Chaturthi", about: "Welcoming Ganesha home.", products: /ganesh|ganpati|vinayak/i, stories: /ganesh|ganpati|vinayak/i },
  { key: "navratri", name: "Navratri begins", about: "Nine nights of the Divine Mother.", products: /durga|\bambe\b|\bkali\b/i, stories: /navratri|durga|devi|kali/i },
  { key: "dussehra", name: "Dussehra", about: "The victory of good over evil.", products: /\bram\b|durga|hanuman/i, stories: /dussehra|vijay|ravan|ramayan/i },
  { key: "karva-chauth", name: "Karva Chauth", about: "A fast for one's partner.", products: /radha|earring|couple/i, stories: /karva|chauth/i },
  { key: "dhanteras", name: "Dhanteras", about: "Buying brass and metal for prosperity.", products: /lakshmi|laxmi|kuber|lota|diya/i, stories: /dhanteras|kuber/i },
  { key: "diwali", name: "Diwali", about: "Lakshmi Puja and the festival of lights.", products: /lakshmi|laxmi|diya|lamp/i, stories: /diwali|deepavali|lakshmi|diya/i },
];

export const CALENDAR_YEARS = Object.keys(FESTIVAL_DATES).map(Number);

export function festivalsInYear(year: number): (Festival & { date: string })[] {
  const dates = FESTIVAL_DATES[year] ?? {};
  return FESTIVALS.filter((f) => dates[f.key])
    .map((f) => ({ ...f, date: dates[f.key] }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Today's date in India, as YYYY-MM-DD, whatever timezone the server is in.
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function nextFestival(today: string) {
  for (const year of CALENDAR_YEARS) {
    const found = festivalsInYear(year).find((f) => f.date >= today);
    if (found) return { ...found, daysLeft: Math.round((Date.parse(found.date) - Date.parse(today)) / 86400000) };
  }
  return null;
}

export function formatFestivalDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
