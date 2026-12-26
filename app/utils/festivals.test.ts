import { describe, it, expect } from "vitest";
import { FESTIVALS, CALENDAR_YEARS, festivalsInYear, nextFestival, todayInIndia, pickRandom, isSolemn, isSolemnStory } from "./festivals";

describe("festival calendar", () => {
  it("has every festival, within its own year, for 2027-2040", () => {
    expect(CALENDAR_YEARS[0]).toBe(2027);
    expect(CALENDAR_YEARS.at(-1)).toBe(2040);
    for (const year of CALENDAR_YEARS) {
      const list = festivalsInYear(year);
      // A lunar Islamic date can come round twice in a year.
      expect(new Set(list.map((f) => f.key)).size).toBe(FESTIVALS.length);
      expect(list.every((f) => f.date.startsWith(String(year)))).toBe(true);
    }
  });

  it("gives every festival an article", () => {
    expect(FESTIVALS.every((f) => f.stories.length > 0 && f.stories.every((s) => /^[a-z0-9-]+$/.test(s)))).toBe(true);
    const all = FESTIVALS.flatMap((f) => f.stories);
    expect(new Set(all).size).toBe(all.length);
  });

  it("finds the next festival, rolling into the following year", () => {
    expect(nextFestival("2026-12-26")).toMatchObject({ key: "new-year", date: "2027-01-01", daysLeft: 6 });
    expect(nextFestival("2027-10-29")).toMatchObject({ key: "diwali", daysLeft: 0 });
    expect(nextFestival("2041-01-01")).toBeNull();
  });

  it("dates the other faiths' festivals", () => {
    const dates = Object.fromEntries(festivalsInYear(2027).map((f) => [f.key, f.date]));
    expect(dates.easter).toBe("2027-03-28");
    expect(dates["makar-sankranti"]).toBe("2027-01-15");
    expect(dates.baisakhi).toBe("2027-04-14");
    expect(dates["eid-al-fitr"]).toBe("2027-03-10");
  });

  it("tags faiths and the three national holidays", () => {
    const tagsOf = (key: string) => FESTIVALS.find((f) => f.key === key)!.tags;
    expect(tagsOf("eid-al-fitr")).toEqual(["Muslim", "Gazetted Holiday"]);
    expect(tagsOf("republic-day")).toEqual(["National Holiday"]);
    expect(FESTIVALS.filter((f) => f.tags.includes("National Holiday"))).toHaveLength(3);
  });

  it("sells nothing beside solemn days", () => {
    expect(isSolemn("good-friday")).toBe(true);
    expect(isSolemnStory("muharram-and-ashura-meaning")).toBe(true);
    expect(isSolemnStory("christmas-meaning-and-traditions")).toBe(false);
  });

  it("picks a different handful without repeats", () => {
    expect(pickRandom([1, 2, 3], 2, () => 0)).toEqual([1, 2]);
    expect(pickRandom([1, 2], 5)).toHaveLength(2);
  });

  it("uses the date in India", () => {
    expect(todayInIndia(new Date("2027-01-01T20:00:00Z"))).toBe("2027-01-02");
  });
});
