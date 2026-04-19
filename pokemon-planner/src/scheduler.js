import { timeToMinutes, minutesToTime } from './utils.js';

export const DEFAULT_BREAK_MINUTES = 3;

export function autoSchedule(tasks, startTime, bedtime, breakMinutes = DEFAULT_BREAK_MINUTES) {
  const bedMinutes = timeToMinutes(bedtime);
  let cursor = timeToMinutes(startTime);
  const result = [];

  const workTasks = tasks.filter((t) => !t.isBreak);

  workTasks.forEach((task, idx) => {
    if (cursor >= bedMinutes) return;

    const end = Math.min(cursor + task.estimatedMinutes, bedMinutes);
    result.push({ ...task, startTime: minutesToTime(cursor), endTime: minutesToTime(end) });
    cursor = end;

    if (idx < workTasks.length - 1 && cursor < bedMinutes) {
      const actualBreak = Math.min(breakMinutes, bedMinutes - cursor);
      result.push({
        id: `break-${idx}`,
        isBreak: true,
        name: 'Break',
        estimatedMinutes: actualBreak,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + actualBreak),
      });
      cursor += actualBreak;
    }
  });

  return result;
}

// Re-sequences an existing mixed task+break list, preserving individual break durations.
export function resequenceWithBreaks(tasks, startTime, bedtime, defaultBreakMinutes = DEFAULT_BREAK_MINUTES) {
  const bedMinutes = timeToMinutes(bedtime);
  let cursor = timeToMinutes(startTime);
  const result = [];

  const workTasks = tasks.filter((t) => !t.isBreak);
  const existingBreaks = tasks.filter((t) => t.isBreak);

  workTasks.forEach((task, idx) => {
    if (cursor >= bedMinutes) return;

    const end = Math.min(cursor + task.estimatedMinutes, bedMinutes);
    result.push({ ...task, startTime: minutesToTime(cursor), endTime: minutesToTime(end) });
    cursor = end;

    if (idx < workTasks.length - 1 && cursor < bedMinutes) {
      const breakMins = existingBreaks[idx]?.estimatedMinutes ?? defaultBreakMinutes;
      const actualBreak = Math.min(breakMins, bedMinutes - cursor);
      result.push({
        id: existingBreaks[idx]?.id || `break-${idx}`,
        isBreak: true,
        name: 'Break',
        estimatedMinutes: actualBreak,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + actualBreak),
      });
      cursor += actualBreak;
    }
  });

  return result;
}

export function recomputeTimes(tasks, startTime, bedtime) {
  const bedMinutes = timeToMinutes(bedtime);
  let cursor = timeToMinutes(startTime);
  return tasks.map((task) => {
    if (cursor >= bedMinutes) return task;
    const end = Math.min(cursor + task.estimatedMinutes, bedMinutes);
    const updated = { ...task, startTime: minutesToTime(cursor), endTime: minutesToTime(end) };
    cursor = end;
    return updated;
  });
}

export function totalTaskMinutes(tasks) {
  return tasks
    .filter((t) => !t.isBreak)
    .reduce((sum, t) => sum + t.estimatedMinutes, 0);
}
