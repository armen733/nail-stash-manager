import { subDays } from "date-fns";

// A 60-day report includes today plus the preceding 59 calendar days.
export const getLast60DaysStart = (now: Date) => subDays(now, 59);
