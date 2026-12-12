import { z } from "zod";
import type { TablesInsert } from "../integrations/supabase/types";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const daysByName = new Map<string, string>(weekdays.flatMap((day) => [
  [day.toLowerCase(), day],
  [day.slice(0, 3).toLowerCase(), day],
]));
const day = z.string().trim().transform((value, context) => {
  const weekday = daysByName.get(value.toLowerCase());
  if (weekday) return weekday;
  context.addIssue({ code: "custom", message: "Use a valid weekday." });
  return z.NEVER;
});
const time = z.string().trim()
  .regex(/^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/, "Use a 24-hour time.")
  .transform((value) => value.split(":").map((part) => part.padStart(2, "0")).join(":"));
const optionalText = z.string().trim().nullish().transform((value) => value || null);

const classSchema = z.object({
  course_name: z.string().trim().min(1, "Course name is required."),
  course_code: optionalText,
  professor: optionalText,
  room_number: optionalText,
  building: optionalText,
  floor: optionalText,
  start_time: time,
  end_time: time,
  days_of_week: z.array(day).min(1, "Select at least one day.").transform((days) => [...new Set(days)]),
  notes: optionalText,
}).refine(({ start_time, end_time }) => end_time.padEnd(8, ":00") > start_time.padEnd(8, ":00"), {
  message: "End time must be after start time.",
  path: ["end_time"],
});

export type ImportClass = TablesInsert<"classes"> & { id: string };

export function prepareScheduleImport(
  rawClasses: unknown,
  scheduleId: string,
  createId = () => crypto.randomUUID(),
): ImportClass[] {
  const response = z.array(z.unknown()).min(1).safeParse(rawClasses);
  if (!response.success) {
    throw new Error("No classes found. Check that the file includes course names, days, and times.");
  }
  const classes = response.data.map((row, index) => {
    const entry = classSchema.safeParse(row);
    if (!entry.success) {
      const issue = entry.error.issues[0];
      const field = issue.path[0]?.toString().replace(/_/g, " ") ?? "class details";
      throw new Error(`Class ${index + 1} (${field}). ${issue.message}`);
    }
    return entry.data;
  });
  // Keep these IDs with the preview so a save can be repeated after a lost response.
  return classes.map((entry) => ({
    ...entry,
    id: createId(),
    schedule_id: scheduleId,
    course_name: entry.course_name,
    start_time: entry.start_time,
    end_time: entry.end_time,
    days_of_week: entry.days_of_week,
  }));
}
