// app/utils/festivals.ts
// The festival calendar: what each festival is, which pieces suit it, and
// "what comes next". Dates live in the generated festivalDates.ts.
import { FESTIVAL_DATES } from "@/app/utils/festivalDates";

export interface Festival {
  key: string;
  name: string;
  about: string;
  // Faith and holiday labels, shown on the calendar and used to filter it.
  tags: string[];
  // Tested against a product's "name category".
  products: RegExp;
  // Blog posts about this festival, best first: the link goes to the first one
  // that is approved, so a pending explainer falls back to an older article.
  stories: string[];
}

// For festivals the catalogue has no piece for; the page shows games instead.
const NOTHING = /(?!)/;

export const FESTIVALS: Festival[] = [
  { key: "vasant-panchami", tags: ["Hindu"], name: "Vasant Panchami", about: "Saraswati Puja, welcoming spring and learning.", products: /saraswati|sarswati/i, stories: ["vasant-panchami-meaning-story-and-saraswati-puja", "saraswati-goddess-of-knowledge-basant-panchami-and-the-trio-of-blessings"] },
  { key: "maha-shivratri", tags: ["Hindu"], name: "Maha Shivratri", about: "The great night of Shiva.", products: /\bshiv|natraj|ardhanari/i, stories: ["maha-shivratri-guide-fast-vigil-and-abhishek"] },
  { key: "holi", tags: ["Hindu"], name: "Holi", about: "The festival of colours.", products: /krishna|gopal/i, stories: ["holi-and-radha-krishna-braj-holi-traditions"] },
  { key: "ram-navami", tags: ["Hindu"], name: "Ram Navami", about: "The birth of Shri Ram.", products: /\bram\b/i, stories: ["ram-navami-meaning-and-the-birth-of-shri-ram", "ram-navami-celebration-at-home-ram-darbaar-frames-and-simple-puja"] },
  { key: "hanuman-jayanti", tags: ["Hindu"], name: "Hanuman Jayanti", about: "The birth of Hanuman.", products: /hanuman/i, stories: ["hanuman-jayanti-story-meaning-and-observance", "hanuman-jayanti-and-tuesday-puja-at-home-idols-and-what-to-offer"] },
  { key: "akshaya-tritiya", tags: ["Hindu"], name: "Akshaya Tritiya", about: "A day for new beginnings and lasting prosperity.", products: /lakshmi|laxmi|kuber/i, stories: ["akshaya-tritiya-meaning-stories-and-why-people-buy", "what-to-buy-on-akshaya-tritiya-brass-lakshmi-and-auspicious-purchases"] },
  { key: "guru-purnima", tags: ["Hindu", "Buddhist", "Jain"], name: "Guru Purnima", about: "Honouring teachers.", products: /buddha|bhudha|\bsai\b|saraswati|sarswati/i, stories: ["guru-purnima-meaning-rituals-and-gifts-for-teachers"] },
  { key: "raksha-bandhan", tags: ["Hindu"], name: "Raksha Bandhan", about: "Brothers and sisters.", products: /earring|keychain|krishna/i, stories: ["raksha-bandhan-meaning-stories-and-rituals", "raksha-bandhan-gift-ideas-for-brothers-and-sisters-beyond-sweets"] },
  { key: "janmashtami", tags: ["Hindu", "Gazetted Holiday"], name: "Janmashtami", about: "The birth of Krishna.", products: /krishna|gopal/i, stories: ["janmashtami-story-of-krishnas-birth-and-how-it-is-celebrated", "janmashtami-decoration-at-home-laddu-gopal-jhula-and-krishna-idols"] },
  { key: "ganesh-chaturthi", tags: ["Hindu"], name: "Ganesh Chaturthi", about: "Welcoming Ganesha home.", products: /ganesh|ganpati|vinayak/i, stories: ["ganesh-chaturthi-story-of-ganesha-and-the-ten-days", "ganesh-chaturthi-at-home-choosing-a-ganesha-idol-and-setting-it-up"] },
  { key: "navratri", tags: ["Hindu"], name: "Navratri begins", about: "Nine nights of the Divine Mother.", products: /durga|\bambe\b|\bkali\b/i, stories: ["navadurga-nine-forms-of-durga-navratri-day-by-day"] },
  { key: "dussehra", tags: ["Hindu", "Gazetted Holiday"], name: "Dussehra", about: "The victory of good over evil.", products: /\bram\b|durga|hanuman/i, stories: ["dussehra-vijayadashami-ram-ravana-and-durga"] },
  { key: "karva-chauth", tags: ["Hindu"], name: "Karva Chauth", about: "A fast for one's partner.", products: /radha|earring|couple/i, stories: ["karva-chauth-meaning-rituals-and-gift-ideas"] },
  { key: "dhanteras", tags: ["Hindu"], name: "Dhanteras", about: "Buying brass and metal for prosperity.", products: /lakshmi|laxmi|kuber|lota|diya/i, stories: ["dhanteras-meaning-stories-and-traditions", "what-to-buy-on-dhanteras-brass-lakshmi-kuber"] },
  { key: "diwali", tags: ["Hindu", "Sikh", "Jain", "Gazetted Holiday"], name: "Diwali", about: "Lakshmi Puja and the festival of lights.", products: /lakshmi|laxmi|diya|lamp/i, stories: ["why-we-celebrate-diwali-stories-and-meaning", "lakshmi-puja-at-home-diwali-evening-step-by-step"] },
  { key: "new-year", tags: ["Observance"], name: "New Year's Day", about: "The first day of the calendar year.", products: NOTHING, stories: ["new-year-meaning-and-how-it-is-welcomed"] },
  { key: "makar-sankranti", tags: ["Hindu"], name: "Makar Sankranti / Pongal", about: "The sun's move into Capricorn and the harvest.", products: NOTHING, stories: ["makar-sankranti-and-pongal-meaning-and-customs"] },
  { key: "navroz", tags: ["Parsi"], name: "Navroz", about: "The Parsi and Persian new year at the spring equinox.", products: NOTHING, stories: ["navroz-meaning-and-traditions"] },
  { key: "good-friday", tags: ["Christian", "Gazetted Holiday"], name: "Good Friday", about: "Christians remember the crucifixion of Jesus.", products: NOTHING, stories: ["good-friday-meaning-and-observance"] },
  { key: "easter", tags: ["Christian"], name: "Easter", about: "Christians celebrate the resurrection of Jesus.", products: /angel/i, stories: ["easter-meaning-and-traditions"] },
  { key: "mahavir-jayanti", tags: ["Jain", "Gazetted Holiday"], name: "Mahavir Jayanti", about: "The birth of Bhagwan Mahavira, honoured by Jains.", products: NOTHING, stories: ["mahavir-jayanti-meaning-and-observance"] },
  { key: "baisakhi", tags: ["Sikh"], name: "Baisakhi", about: "Harvest festival and the founding of the Khalsa.", products: /wahe guru/i, stories: ["baisakhi-meaning-and-history"] },
  { key: "buddha-purnima", tags: ["Buddhist", "Gazetted Holiday"], name: "Buddha Purnima", about: "The birth, awakening and passing of the Buddha.", products: /buddha|bhudha/i, stories: ["buddha-purnima-meaning-and-observance"] },
  { key: "islamic-new-year", tags: ["Muslim"], name: "Islamic New Year", about: "The start of the month of Muharram.", products: NOTHING, stories: ["islamic-new-year-meaning-and-history"] },
  { key: "muharram-ashura", tags: ["Muslim", "Gazetted Holiday"], name: "Ashura (Muharram)", about: "A solemn day of remembrance for Muslims.", products: NOTHING, stories: ["muharram-and-ashura-meaning"] },
  { key: "milad-un-nabi", tags: ["Muslim", "Gazetted Holiday"], name: "Milad-un-Nabi", about: "Marking the birth of the Prophet Muhammad.", products: NOTHING, stories: ["milad-un-nabi-meaning-and-observance"] },
  { key: "ramadan", tags: ["Muslim"], name: "Ramadan begins", about: "The Islamic month of fasting and prayer.", products: NOTHING, stories: ["ramadan-meaning-and-observance"] },
  { key: "eid-al-fitr", tags: ["Muslim", "Gazetted Holiday"], name: "Eid al-Fitr", about: "The festival that ends the Ramadan fast.", products: NOTHING, stories: ["eid-al-fitr-meaning-and-celebration"] },
  { key: "eid-al-adha", tags: ["Muslim", "Gazetted Holiday"], name: "Eid al-Adha (Bakrid)", about: "The festival of sacrifice and sharing.", products: NOTHING, stories: ["eid-al-adha-meaning-and-observance"] },
  { key: "bhai-dooj", tags: ["Hindu"], name: "Bhai Dooj", about: "Sisters pray for their brothers after Diwali.", products: /earring|keychain|krishna/i, stories: ["bhai-dooj-meaning-and-story"] },
  { key: "chhath", tags: ["Hindu"], name: "Chhath Puja", about: "Offerings to the setting and rising sun.", products: /diya/i, stories: ["chhath-puja-meaning-and-rituals"] },
  { key: "guru-nanak-jayanti", tags: ["Sikh", "Gazetted Holiday"], name: "Guru Nanak Jayanti", about: "Gurpurab, the birth of the first Sikh Guru.", products: /wahe guru/i, stories: ["guru-nanak-jayanti-meaning-and-celebration"] },
  { key: "christmas", tags: ["Christian", "Gazetted Holiday"], name: "Christmas", about: "Christians celebrate the birth of Jesus.", products: /angel/i, stories: ["christmas-meaning-and-traditions"] },
  { key: "republic-day", tags: ["National Holiday"], name: "Republic Day", about: "The Constitution of India came into force in 1950.", products: NOTHING, stories: ["republic-day-meaning-and-history"] },
  { key: "ambedkar-jayanti", tags: ["Observance"], name: "Ambedkar Jayanti", about: "The birth of Dr B. R. Ambedkar.", products: NOTHING, stories: ["ambedkar-jayanti-meaning-and-legacy"] },
  { key: "labour-day", tags: ["Observance"], name: "Labour Day", about: "Honouring working people.", products: NOTHING, stories: ["labour-day-meaning-and-history"] },
  { key: "independence-day", tags: ["National Holiday"], name: "Independence Day", about: "India became independent in 1947.", products: NOTHING, stories: ["independence-day-meaning-and-history"] },
  { key: "teachers-day", tags: ["Observance"], name: "Teachers' Day", about: "Marked on Dr S. Radhakrishnan's birthday.", products: NOTHING, stories: ["teachers-day-gift-ideas-saraswati-ganesha-and-meaningful-brass-gifts"] },
  { key: "onam", tags: ["Hindu"], name: "Onam", about: "Kerala's harvest festival, welcoming King Mahabali.", products: NOTHING, stories: ["onam-meaning-story-and-celebration"] },
  { key: "gandhi-jayanti", tags: ["National Holiday"], name: "Gandhi Jayanti", about: "The birth of Mahatma Gandhi.", products: NOTHING, stories: ["gandhi-jayanti-meaning-and-legacy"] },
  { key: "childrens-day", tags: ["Observance"], name: "Children's Day", about: "Marked on Jawaharlal Nehru's birthday.", products: NOTHING, stories: ["childrens-day-meaning-and-gift-ideas"] },
  { key: "valentines-day", tags: ["Gifting Day"], name: "Valentine's Day", about: "A day for the people we love.", products: /radha|couple|pair/i, stories: ["valentines-day-gift-ideas-that-last"] },
  { key: "womens-day", tags: ["Gifting Day"], name: "Women's Day", about: "Celebrating women.", products: /earring/i, stories: ["womens-day-gift-ideas"] },
  { key: "mothers-day", tags: ["Gifting Day"], name: "Mother's Day", about: "Thanking mothers.", products: /earring|lakshmi/i, stories: ["mothers-day-gift-ideas"] },
  { key: "environment-day", tags: ["Gifting Day"], name: "World Environment Day", about: "Care for the planet.", products: /diya|lota/i, stories: ["world-environment-day-gifts-that-last"] },
  { key: "fathers-day", tags: ["Gifting Day"], name: "Father's Day", about: "Thanking fathers.", products: /chess|kuber|camel/i, stories: ["fathers-day-gift-ideas"] },
  { key: "yoga-day", tags: ["Gifting Day"], name: "International Yoga Day", about: "Yoga for body and mind.", products: /buddha|natraj|\bshiv/i, stories: ["international-yoga-day-meaning-and-gifts"] },
  { key: "doctors-day", tags: ["Gifting Day"], name: "Doctors' Day", about: "Thanking doctors.", products: /buddha|ganesh/i, stories: ["national-doctors-day-gift-ideas"] },
  { key: "chess-day", tags: ["Gifting Day"], name: "International Chess Day", about: "A day for the game born in India.", products: /chess/i, stories: ["international-chess-day-why-we-celebrate"] },
  { key: "friendship-day", tags: ["Gifting Day"], name: "Friendship Day", about: "For friends.", products: /keychain|board game|earring/i, stories: ["friendship-day-gift-ideas"] },
  { key: "engineers-day", tags: ["Gifting Day"], name: "Engineers' Day", about: "Thanking engineers.", products: /chess|board game/i, stories: ["engineers-day-gift-ideas"] },
  { key: "grandparents-day", tags: ["Gifting Day"], name: "Grandparents' Day", about: "Time with grandparents.", products: /pocket temple|diya/i, stories: ["grandparents-day-gift-ideas"] },
  { key: "daughters-day", tags: ["Gifting Day"], name: "Daughters' Day", about: "Celebrating daughters.", products: /earring|angel/i, stories: ["daughters-day-gift-ideas"] },
  { key: "boss-day", tags: ["Gifting Day"], name: "Boss's Day", about: "A thank you at work.", products: /chess|elephant/i, stories: ["bosss-day-gift-ideas"] },
];

export const TAGS = [...new Set(FESTIVALS.flatMap((f) => f.tags))].sort();

// Days of mourning and remembrance: nothing is offered for sale beside them,
// on the calendar or on their articles (which would otherwise fill the product
// carousel with related pieces).
const SOLEMN = new Set(["good-friday", "muharram-ashura"]);

export const isSolemn = (festivalKey: string) => SOLEMN.has(festivalKey);

export const isSolemnStory = (slug: string) => FESTIVALS.some((f) => isSolemn(f.key) && f.stories.includes(slug));

export const CALENDAR_YEARS = Object.keys(FESTIVAL_DATES).map(Number);

export function festivalsInYear(year: number): (Festival & { date: string })[] {
  const dates = FESTIVAL_DATES[year] ?? {};
  // "eid-al-fitr#2" is the second occurrence of the same festival in one year.
  return Object.entries(dates)
    .flatMap(([key, date]) => FESTIVALS.filter((f) => f.key === key.split("#")[0]).map((f) => ({ ...f, date })))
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

// A changing selection: a different set on each visit.
export function pickRandom<T>(items: T[], count: number, random: () => number = Math.random): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) out.push(...pool.splice(Math.floor(random() * pool.length), 1));
  return out;
}
