import assert from "node:assert/strict";
import { test } from "node:test";
import { prepareScheduleImport } from "../src/lib/schedule-import.ts";

const scheduleId = "timetable";
const row = {
  course_name: "  Computer Networks ",
  start_time: "9:30",
  end_time: "10:20",
  days_of_week: [" monday ", "Thu", "MON"],
};

test("normalizes class rows and assigns each preview row a stable ID", () => {
  let id = 0;
  const result = prepareScheduleImport([row, row], scheduleId, () => String(++id));
  assert.deepEqual(result.map((entry) => entry.id), ["1", "2"]);
  assert.deepEqual(result[0].days_of_week, ["Monday", "Thursday"]);
  assert.equal(result[0].course_name, "Computer Networks");
  assert.equal(result[0].start_time, "09:30");
  assert.equal(result[0].schedule_id, scheduleId);
  assert.equal(result[0].notes, null);
});

test("rejects the batch before assigning IDs if a class is invalid", () => {
  const unused = () => assert.fail("Invalid batches must not create rows");
  assert.throws(() => prepareScheduleImport([row, { ...row, days_of_week: ["Someday"] }], scheduleId, unused), /Class 2.*days of week/);
  assert.throws(() => prepareScheduleImport([{ ...row, end_time: "09:00" }], scheduleId, unused), /End time must be after/);
  assert.throws(() => prepareScheduleImport([{ ...row, start_time: "25:00" }], scheduleId, unused), /24-hour time/);
  assert.throws(() => prepareScheduleImport([], scheduleId, unused), /No classes found/);
});
