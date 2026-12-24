import { describe, expect, it } from "vitest";
import { CHAPTERS, type Chapter } from "./chapters";
import { createStoryTimeline, type StoryStop } from "./storyTimeline";

const timeline = createStoryTimeline([
  { day: 0, focus: [0, 0], travel: 0, hold: 2, form: "globe" },
  { day: 10, focus: [90, 0], travel: 4, hold: 1, form: "globe" },
  { day: 30, focus: [90, 60], travel: 5, hold: 3, form: "wave" },
]);

describe("createStoryTimeline", () => {
  it("rests at a stop, travels to the next and ends at the last", () => {
    expect(timeline.duration).toBe(15);
    expect(timeline.getFrame(1)).toMatchObject({ day: 0, stop: 0, focus: [0, 0] });
    expect(timeline.getFrame(4)).toMatchObject({ day: 5, stop: 0 });
    expect(timeline.getFrame(4).focus[0]).toBeCloseTo(45);
    expect(timeline.getFrame(6)).toMatchObject({ day: 10, stop: 1 });
    expect(timeline.getFrame(99)).toMatchObject({ day: 30, stop: 2 });
    expect(timeline.getFrame(-1)).toMatchObject({ day: 0, stop: 0 });
  });

  it("finds the moment of every day, so that scrubbing and playing agree", () => {
    const start = Date.parse(CHAPTERS[0].date);
    const toStop = ({ date, focus, travel, hold, form }: Chapter): StoryStop => ({
      day: (Date.parse(date) - start) / 86_400_000,
      ...{ focus, travel, hold, form },
    });
    const [first, ...others] = CHAPTERS;
    const story = createStoryTimeline([toStop(first), ...others.map(toStop)]);
    const days = Array.from({ length: 1143 }, (_, day) => day);
    // Exactly, because a day that is a little too small would show the day before.
    expect(days.map((day) => story.getFrame(story.getSecondsAtDay(day)).day)).toEqual(days);
  });

  it("gathers the stars first and changes the form only where a chapter asks for it", () => {
    expect(timeline.getFrame(0)).toMatchObject({ from: "stars", to: "globe", morph: 0 });
    expect(timeline.getFrame(5)).toMatchObject({ from: "globe", to: "globe", morph: 1 });
    const flight = timeline.getFrame(10);
    expect(flight).toMatchObject({ from: "globe", to: "wave" });
    expect(flight.morph).toBeGreaterThan(0);
    expect(flight.morph).toBeLessThan(1);
    expect(timeline.getFrame(12)).toMatchObject({ from: "wave", to: "wave", morph: 1 });
  });

  it("comes to rest at the end", () => {
    const speed = (seconds: number) =>
      timeline.getFrame(seconds + 0.1).motion - timeline.getFrame(seconds).motion;
    expect(speed(5)).toBeCloseTo(0.1);
    expect(speed(14.8)).toBeLessThan(0.02);
  });

  it("jumps to the beginning of a stop and stays within the story", () => {
    expect(timeline.getSecondsAtStop(1)).toBe(6);
    expect(timeline.getSecondsAtStop(-1)).toBe(0);
    expect(timeline.getSecondsAtStop(9)).toBe(12);
  });
});

describe("chapters", () => {
  it("are in order and take little more than a minute", () => {
    const dates = CHAPTERS.map(({ date }) => date);
    expect(dates).toEqual(dates.toSorted());
    const seconds = CHAPTERS.reduce((sum, { travel, hold }) => sum + travel + hold, 0);
    // The last picture stays for a while, but by then everything has been told.
    expect(seconds - (CHAPTERS.at(-1)?.hold ?? 0)).toBeLessThanOrEqual(85);
  });

  it("name a source for every event that the archive cannot prove", () => {
    const facts = {
      confirmed: 1,
      deaths: 1,
      countries: 1,
      worldAverage: 1,
      getConfirmed: () => 1,
      getNewCases: () => 1,
      getAverage: () => 1,
    };
    for (const chapter of CHAPTERS) {
      const mentionsEvent = /Weltgesundheit|geimpft|Menschen\. /.test(chapter.getText(facts));
      expect(chapter.source !== undefined, chapter.title).toBe(mentionsEvent);
      if (chapter.source) expect(chapter.source.url).toMatch(/^https:/);
    }
  });
});
