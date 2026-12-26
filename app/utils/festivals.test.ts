import { describe, it, expect } from "vitest";
import { FESTIVALS, CALENDAR_YEARS, festivalsInYear, nextFestival, todayInIndia } from "./festivals";

describe("festival calendar", () => {
  it("has every festival, within its own year, for 2027-2040", () => {
    expect(CALENDAR_YEARS[0]).toBe(2027);
    expect(CALENDAR_YEARS.at(-1)).toBe(2040);
    for (const year of CALENDAR_YEARS) {
      const list = festivalsInYear(year);
      expect(list).toHaveLength(FESTIVALS.length);
      expect(list.every((f) => f.date.startsWith(String(year)))).toBe(true);
    }
  });

  it("finds the next festival, rolling into the following year", () => {
    expect(nextFestival("2026-12-26")).toMatchObject({ key: "vasant-panchami", date: "2027-02-11", daysLeft: 47 });
    expect(nextFestival("2027-10-29")).toMatchObject({ key: "diwali", daysLeft: 0 });
    expect(nextFestival("2041-01-01")).toBeNull();
  });

  it("uses the date in India", () => {
    expect(todayInIndia(new Date("2027-01-01T20:00:00Z"))).toBe("2027-01-02");
  });
});
