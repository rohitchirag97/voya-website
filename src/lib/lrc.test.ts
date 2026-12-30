import { expect, test } from "bun:test";
import { formatTime, lrcProblems, parseLrc, readTime, serializeLrc, singers, withSingers } from "./lrc";

test("parses tags, times, repeated times and untimed lines; writes them back", () => {
  const lrc = parseLrc("[ar:Someone]\r\n[00:01.5]one\n[00:10.00][00:04.00]chorus <00:04.50>word\n\nplain line\n[01:02.345][A]duet");
  expect(lrc.tags).toEqual(["[ar:Someone]"]);
  expect(lrc.lines).toEqual([
    { t: 1500, text: "one" },
    { t: 4000, text: "chorus <00:04.50>word" },
    { t: 10000, text: "chorus <00:04.50>word" },
    { t: null, text: "plain line" },
    { t: 62345, text: "[A]duet" },
  ]);
  expect(serializeLrc(lrc)).toBe("[ar:Someone]\n[00:01.50]one\n[00:04.00]chorus <00:04.50>word\n[00:10.00]chorus <00:04.50>word\nplain line\n[01:02.35][A]duet\n");
});

test("reads and formats times", () => {
  expect(readTime("1:02.5")).toBe(62500);
  expect(readTime("62.5")).toBe(62500);
  expect(readTime("00:07")).toBe(7000);
  expect(readTime("abc")).toBeNull();
  expect(formatTime(62500)).toBe("01:02.50");
  expect(formatTime(-5)).toBe("00:00.00");
});

test("lists what to fix", () => {
  expect(lrcProblems([{ t: 1000, text: "a" }, { t: 2000, text: "b" }])).toEqual([]);
  expect(lrcProblems([{ t: 1000, text: "a" }, { t: null, text: "b" }])).toEqual(["Give at least two lines a time.", "1 line has no time yet and won't show in the app."]);
  expect(lrcProblems([{ t: 3000, text: "a" }, { t: 2000, text: "b" }])).toEqual(['Times go backwards at "b".']);
});

test("ticks who sings a line as the app's duet marks", () => {
  expect(singers("[A]hi")).toEqual({ male: false, female: true, words: "hi" });
  expect(singers("hi")).toEqual({ male: false, female: false, words: "hi" });
  for (const [m, f, text] of [[true, false, "[B]hi"], [false, true, "[A]hi"], [true, true, "[AB]hi"], [false, false, "hi"]] as const) {
    expect(withSingers("hi", m, f)).toBe(text);
    expect(singers(text)).toEqual({ male: m, female: f, words: "hi" });
  }
});
