import { useState, useEffect, useCallback } from 'react';
import { nanoid, getDayOfWeek, timeToMinutes, msToMinutesSinceMidnight } from './utils.js';
import { autoSchedule, recomputeTimes, resequenceWithBreaks, DEFAULT_BREAK_MINUTES } from './scheduler.js';

const STORAGE_KEY = 'pokemon-planner-v1';

const DEFAULT_STATE = {
  taskTemplates: [],
  days: {},
  stars: 0,
  parentPin: null,
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

function save(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useStore() {
  const [state, setState] = useState(load);

  useEffect(() => {
    save(state);
  }, [state]);

  const update = useCallback((fn) => {
    setState((prev) => {
      const next = fn(prev);
      return next;
    });
  }, []);

  // Task templates
  const addTaskTemplate = useCallback((template) => {
    update((s) => ({
      ...s,
      taskTemplates: [
        ...s.taskTemplates,
        { ...template, id: nanoid() },
      ],
    }));
  }, [update]);

  const updateTaskTemplate = useCallback((id, changes) => {
    update((s) => ({
      ...s,
      taskTemplates: s.taskTemplates.map((t) =>
        t.id === id ? { ...t, ...changes } : t
      ),
    }));
  }, [update]);

  const removeTaskTemplate = useCallback((id) => {
    update((s) => ({
      ...s,
      taskTemplates: s.taskTemplates.filter((t) => t.id !== id),
    }));
  }, [update]);

  // Day management
  const getApplicableTemplates = useCallback((dateStr, allTemplates) => {
    const dow = getDayOfWeek(dateStr);
    return allTemplates.filter((t) => {
      if (t.recurrence.type === 'daily') return true;
      if (t.recurrence.type === 'weekly') return t.recurrence.days.includes(dow);
      return false;
    });
  }, []);

  const initDay = useCallback((dateStr, startTime, bedtime, extraTaskIds = [], breakMinutes = DEFAULT_BREAK_MINUTES) => {
    update((s) => {
      const applicable = getApplicableTemplates(dateStr, s.taskTemplates);
      const extraTasks = s.taskTemplates.filter((t) => extraTaskIds.includes(t.id));
      const allTemplates = [
        ...applicable,
        ...extraTasks.filter((t) => !applicable.find((a) => a.id === t.id)),
      ];

      const baseTasks = allTemplates.map((t) => ({
        id: nanoid(),
        templateId: t.id,
        name: t.name,
        pokemonId: t.pokemonId,
        estimatedMinutes: t.estimatedMinutes,
        isBreak: false,
        status: 'pending',
        startTime: startTime,
        endTime: startTime,
      }));

      const scheduled = autoSchedule(baseTasks, startTime, bedtime, breakMinutes);

      return {
        ...s,
        days: {
          ...s.days,
          [dateStr]: {
            startTime,
            bedtime,
            breakMinutes,
            locked: false,
            tasks: scheduled,
          },
        },
      };
    });
  }, [update, getApplicableTemplates]);

  const updateDaySettings = useCallback((dateStr, startTime, bedtime, breakMinutes) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const newBreak = breakMinutes ?? day.breakMinutes ?? DEFAULT_BREAK_MINUTES;
      const rescheduled = resequenceWithBreaks(day.tasks, startTime, bedtime, newBreak);
      return {
        ...s,
        days: {
          ...s.days,
          [dateStr]: { ...day, startTime, bedtime, breakMinutes: newBreak, tasks: rescheduled },
        },
      };
    });
  }, [update]);

  const reorderDayTasks = useCallback((dateStr, newTasks) => {
    update((s) => ({
      ...s,
      days: {
        ...s.days,
        [dateStr]: { ...s.days[dateStr], tasks: newTasks },
      },
    }));
  }, [update]);

  const autoScheduleDay = useCallback((dateStr) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;

      const existingTemplateIds = new Set(
        day.tasks.filter((t) => t.templateId).map((t) => t.templateId)
      );
      const newApplicable = getApplicableTemplates(dateStr, s.taskTemplates)
        .filter((t) => !existingTemplateIds.has(t.id))
        .map((t) => ({
          id: nanoid(),
          templateId: t.id,
          name: t.name,
          pokemonId: t.pokemonId,
          estimatedMinutes: t.estimatedMinutes,
          isBreak: false,
          status: 'pending',
        }));

      const allWork = [...day.tasks.filter((t) => !t.isBreak), ...newApplicable];
      const rescheduled = autoSchedule(allWork, day.startTime, day.bedtime, day.breakMinutes ?? DEFAULT_BREAK_MINUTES);
      return {
        ...s,
        days: {
          ...s.days,
          [dateStr]: { ...day, tasks: rescheduled },
        },
      };
    });
  }, [update, getApplicableTemplates]);

  const updateBreakMinutes = useCallback((dateStr, breakMinutes) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const workTasks = day.tasks.filter((t) => !t.isBreak);
      const rescheduled = autoSchedule(workTasks, day.startTime, day.bedtime, breakMinutes);
      return {
        ...s,
        days: { ...s.days, [dateStr]: { ...day, breakMinutes, tasks: rescheduled } },
      };
    });
  }, [update]);

  const updateScheduledTask = useCallback((dateStr, taskId, changes) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const tasks = day.tasks.map((t) => t.id === taskId ? { ...t, ...changes } : t);
      const resequenced = day.locked
        ? tasks
        : resequenceWithBreaks(tasks, day.startTime, day.bedtime, day.breakMinutes ?? DEFAULT_BREAK_MINUTES);
      return { ...s, days: { ...s.days, [dateStr]: { ...day, tasks: resequenced } } };
    });
  }, [update]);

  const resetDay = useCallback((dateStr) => {
    update((s) => {
      const days = { ...s.days };
      delete days[dateStr];
      return { ...s, days };
    });
  }, [update]);

  const lockDay = useCallback((dateStr) => {
    update((s) => ({
      ...s,
      days: {
        ...s.days,
        [dateStr]: { ...s.days[dateStr], locked: true },
      },
    }));
  }, [update]);

  const addOneOffTask = useCallback((dateStr, task) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const newTask = {
        id: nanoid(),
        templateId: null,
        ...task,
        isBreak: false,
        status: 'pending',
      };
      const tasks = [...day.tasks.filter((t) => !t.isBreak), newTask];
      const rescheduled = autoSchedule(tasks, day.startTime, day.bedtime, day.breakMinutes ?? DEFAULT_BREAK_MINUTES);
      return {
        ...s,
        days: {
          ...s.days,
          [dateStr]: { ...day, tasks: rescheduled },
        },
      };
    });
  }, [update]);

  const removeTaskFromDay = useCallback((dateStr, taskId) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const tasks = day.tasks.filter((t) => t.id !== taskId && !t.isBreak);
      const rescheduled = autoSchedule(tasks, day.startTime, day.bedtime, day.breakMinutes ?? DEFAULT_BREAK_MINUTES);
      return {
        ...s,
        days: {
          ...s.days,
          [dateStr]: { ...day, tasks: rescheduled },
        },
      };
    });
  }, [update]);

  const startTask = useCallback((dateStr, taskId) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const tasks = day.tasks.map((t) =>
        t.id === taskId ? { ...t, status: 'started', startedAt: Date.now() } : t
      );
      return { ...s, days: { ...s.days, [dateStr]: { ...day, tasks } } };
    });
  }, [update]);

  const completeTask = useCallback((dateStr, taskId, action) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;

      const task = day.tasks.find((t) => t.id === taskId);
      if (!task) return s;

      let status, starsEarned;

      if (action === 'skipped') {
        status = 'skipped';
        starsEarned = 0;
      } else {
        const scheduledStartMins = timeToMinutes(task.startTime);
        const actualStartMins = task.startedAt
          ? msToMinutesSinceMidnight(task.startedAt)
          : scheduledStartMins;
        const nowMins = msToMinutesSinceMidnight(Date.now());
        const scheduledEndMins = timeToMinutes(task.endTime);

        const lateStart = (actualStartMins - scheduledStartMins) > 2;
        const finishedOnTime = nowMins <= scheduledEndMins + 1;

        if (lateStart) {
          status = 'late_start';
          starsEarned = 0.5;
        } else if (finishedOnTime) {
          status = 'on_time';
          starsEarned = 1;
        } else {
          status = 'extended';
          starsEarned = 0.5;
        }
      }

      const prevStatus = task.status;
      let prevStars = 0;
      if (prevStatus === 'on_time') prevStars = 1;
      else if (prevStatus === 'extended' || prevStatus === 'late_start') prevStars = 0.5;

      const tasks = day.tasks.map((t) =>
        t.id === taskId ? { ...t, status } : t
      );

      return {
        ...s,
        stars: Math.max(0, s.stars - prevStars + starsEarned),
        days: { ...s.days, [dateStr]: { ...day, tasks } },
      };
    });
  }, [update]);

  const resetTaskStatus = useCallback((dateStr, taskId) => {
    update((s) => {
      const day = s.days[dateStr];
      if (!day) return s;
      const task = day.tasks.find((t) => t.id === taskId);
      if (!task) return s;
      let prevStars = 0;
      if (task.status === 'on_time') prevStars = 1;
      else if (task.status === 'extended' || task.status === 'late_start') prevStars = 0.5;
      const tasks = day.tasks.map((t) =>
        t.id === taskId ? { ...t, status: 'pending', startedAt: null } : t
      );
      return {
        ...s,
        stars: Math.max(0, s.stars - prevStars),
        days: { ...s.days, [dateStr]: { ...day, tasks } },
      };
    });
  }, [update]);

  // Parent
  const setParentPin = useCallback((pin) => {
    update((s) => ({ ...s, parentPin: pin }));
  }, [update]);

  const deductStars = useCallback((amount) => {
    update((s) => ({ ...s, stars: Math.max(0, s.stars - amount) }));
  }, [update]);

  return {
    state,
    addTaskTemplate,
    updateTaskTemplate,
    removeTaskTemplate,
    initDay,
    updateDaySettings,
    reorderDayTasks,
    autoScheduleDay,
    updateBreakMinutes,
    updateScheduledTask,
    resetDay,
    lockDay,
    addOneOffTask,
    removeTaskFromDay,
    startTask,
    completeTask,
    resetTaskStatus,
    setParentPin,
    deductStars,
    getApplicableTemplates,
  };
}
