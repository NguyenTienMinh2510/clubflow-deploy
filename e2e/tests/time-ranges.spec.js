// The arithmetic under the time grid (client/src/lib/timeRanges.js).
import { expect, test } from "@playwright/test";
import {
  coversRanges,
  hourRows,
  moveToDate,
  resizeWindows,
  setAvailability,
  setWindows,
} from "../../client/src/lib/timeRanges.js";

const DAY = "2026-11-07";
const range = (start, end) => ({
  start: `${DAY}T${start}:00`,
  end: `${DAY}T${end}:00`,
});
const times = (ranges) =>
  ranges.map((r) => `${r.start.slice(11, 16)}-${r.end.slice(11, 16)}`);

test("availability joins neighbours and splits around a removed time", () => {
  const joined = setAvailability(
    [range("09:00", "09:20")],
    [range("09:20", "09:40"), range("09:40", "10:00")],
    true,
  );
  expect(times(joined)).toEqual(["09:00-10:00"]);
  expect(
    times(setAvailability(joined, [range("09:20", "09:40")], false)),
  ).toEqual(["09:00-09:20", "09:40-10:00"]);
});

test("windows keep their IDs and never overlap", () => {
  const saved = [{ id: "w-1", ...range("09:00", "09:30") }];
  const next = setWindows(
    saved,
    [range("09:20", "09:40"), range("09:40", "10:00")],
    true,
  );
  expect(times(next)).toEqual(["09:00-09:30", "09:40-10:00"]);
  expect(next[0].id).toBe("w-1");
  expect(times(setWindows(next, [range("09:20", "09:40")], false))).toEqual([
    "09:40-10:00",
  ]);
});

test("a new slot length recuts the same hours", () => {
  const twenties = setWindows(
    [],
    [range("09:00", "09:20"), range("09:20", "09:40"), range("09:40", "10:00")],
    true,
  );
  expect(times(resizeWindows(twenties, 30))).toEqual([
    "09:00-09:30",
    "09:30-10:00",
  ]);
  expect(times(resizeWindows(twenties.slice(0, 2), 30))).toEqual([
    "09:00-09:30",
  ]);
  const fifteens = setWindows(
    [],
    [range("09:15", "09:30"), range("09:30", "09:45")],
    true,
  );
  expect(times(resizeWindows(fifteens, 30))).toEqual(["09:15-09:45"]);
});

test("clearing a partly covered cell removes an indivisible window or trims availability", () => {
  const saved = [{ id: "w-offgrid", ...range("09:10", "09:30") }];
  expect(times(setWindows(saved, [range("09:00", "09:20")], false))).toEqual(
    [],
  );
  expect(times(setWindows(saved, [range("09:20", "09:40")], false))).toEqual(
    [],
  );

  const avail = [range("09:10", "09:30")];
  expect(
    times(setAvailability(avail, [range("09:00", "09:20")], false)),
  ).toEqual(["09:20-09:30"]);
  expect(
    times(setAvailability(avail, [range("09:20", "09:40")], false)),
  ).toEqual(["09:10-09:20"]);
});

test("the grid widens for early or late ranges and stops before midnight", () => {
  const hours = (ranges) => hourRows(DAY, 30, ranges).map((row) => row.hour);
  expect([hours([])[0], hours([]).at(-1)]).toEqual(["07:00", "20:00"]);
  expect(hours([range("05:30", "06:00"), range("22:00", "23:30")])).toEqual(
    expect.arrayContaining(["05:00", "23:00"]),
  );
  expect(
    hourRows(DAY, 30, [range("22:00", "23:30")]).at(-1).cells,
  ).toHaveLength(1);
});

test("moving the interview date keeps the times", () => {
  expect(moveToDate([range("09:00", "09:20")], "2026-11-08")[0].start).toBe(
    "2026-11-08T09:00:00",
  );
});

test("coversRanges checks whether availability covers all offered windows", () => {
  const windows = [
    range("09:00", "09:20"),
    range("09:20", "09:40"),
    range("14:00", "14:20"),
  ];
  expect(coversRanges([], [])).toBe(false);
  expect(
    coversRanges([range("09:00", "09:40"), range("14:00", "14:20")], windows),
  ).toBe(true);
  expect(coversRanges([range("08:00", "15:00")], windows)).toBe(true);
  expect(coversRanges([range("09:00", "09:40")], windows)).toBe(false);
});

test("hourRows supports compact bounds and limiting to offered window hours", () => {
  const compact = hourRows(DAY, 30, [], { from: 8, to: 18 }).map((r) => r.hour);
  expect([compact[0], compact.at(-1)]).toEqual(["08:00", "17:00"]);

  const widened = hourRows(
    DAY,
    30,
    [range("07:00", "07:30"), range("18:00", "18:30")],
    { from: 8, to: 18 },
  ).map((r) => r.hour);
  expect([widened[0], widened.at(-1)]).toEqual(["07:00", "18:00"]);

  const only = hourRows(DAY, 20, [], {
    only: [range("09:00", "10:00"), range("14:00", "15:00")],
  }).map((r) => r.hour);
  expect(only).toEqual(["09:00", "14:00"]);
});
