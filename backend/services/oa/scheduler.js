import { resourcesById } from "./catalog.js";

const dayMs = 86_400_000;
const minuteMs = 60_000;
export const addDays = (date, count) => new Date(Date.parse(date + "T00:00Z") + count * dayMs).toISOString().slice(0, 10);

function localParts(time, zone) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const fields = Object.fromEntries(formatter.formatToParts(time).map(part => [part.type, part.value]));
  return { date: `${fields.year}-${fields.month}-${fields.day}`, time: `${fields.hour}:${fields.minute}` };
}

export const calendarDate = (now, zone) => localParts(now, zone).date;

export function deadlineInstant(date, time, zone) {
  const target = Date.parse(`${date}T${time}Z`);
  const candidates = new Set();
  for (const delta of [-dayMs, 0, dayMs]) {
    const probe = target + delta;
    const parts = localParts(probe, zone);
    const offset = Date.parse(`${parts.date}T${parts.time}Z`) - probe;
    const instant = target - offset;
    const match = localParts(instant, zone);
    if (match.date === date && match.time === time) candidates.add(instant);
  }
  return candidates.size ? Math.min(...candidates) : null;
}

function dayStart(date, zone, deadline) {
  const midnight = deadlineInstant(date, "00:00", zone);
  if (midnight !== null) return midnight;
  // Some time zones move clocks forward at midnight.
  let low = Math.floor((deadline - 2 * dayMs) / minuteMs);
  let high = Math.floor(deadline / minuteMs);
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (calendarDate(middle * minuteMs, zone) < date) low = middle;
    else high = middle;
  }
  return high * minuteMs;
}

export function studyDays(plan, now) {
  const today = calendarDate(now, plan.zone);
  const deadline = plan.startTime ? deadlineInstant(plan.date, plan.startTime, plan.zone) : null;
  const days = [];
  for (let date = today; date <= plan.date; date = addDays(date, 1)) {
    let minutes = plan.dailyMinutes;
    if (date === plan.date && deadline !== null) {
      const start = date === today ? now.getTime() : dayStart(date, plan.zone, deadline);
      minutes = Math.min(minutes, Math.floor((deadline - start) / minuteMs));
    }
    days.push({ date, minutes: Math.max(0, minutes) });
  }
  return { today, days, passed: today > plan.date || (deadline !== null && now.getTime() >= deadline) };
}

function attemptedTasks(plan) {
  return plan.tasks.filter(task => task.attempt).sort((a, b) =>
    new Date(a.attempt.at) - new Date(b.attempt.at));
}

export function weakAttempts(plan) {
  const attempted = attemptedTasks(plan).filter(task => task.resourceId);
  const latest = new Map(attempted.map(task => [task.resourceId, task]));
  return attempted.reverse().filter(task => latest.get(task.resourceId) === task &&
    ["hint", "unsolved"].includes(task.attempt.outcome));
}

export function availableStudyMinutes(plan, date, deadlineMinutes) {
  const logged = plan.tasks.filter(task => task.attempt && (task.attempt.date || task.date) === date)
    .reduce((total, task) => total + (task.attempt.actualMinutes ?? (task.attempt.outcome === "skipped" ? 0 : task.minutes)), 0);
  return Math.max(0, Math.min(deadlineMinutes, plan.dailyMinutes - logged));
}

export function schedule(plan, ranked, now) {
  const { today, days } = studyDays(plan, now);
  const completed = attemptedTasks(plan);
  const retry = weakAttempts(plan);
  const retryIds = new Set(retry.map(task => task.resourceId));
  const used = new Set(completed.flatMap(task => task.resourceIds || [task.resourceId]).filter(Boolean));
  const tasks = [...completed];
  const counts = new Map(plan.sections.map(({ section }) => [
    section, completed.filter(task => task.section === section).length,
  ]));
  const priorities = new Map(plan.sections.map(({ section, minutes, count }) => [section, minutes || count || 1]));
  const resources = [...ranked.values()].flat();
  const eligible = new Set(resources.map(resource => resource.id));
  const mockDone = completed.some(task => task.kind === "mock" && task.attempt.outcome !== "skipped");
  const mockDate = mockDone ? undefined : [...days].reverse().find(day => day.minutes >= 45 && day.date > today)?.date;
  let nextSerial = plan.nextSerial || 1;
  const pending = plan.tasks.filter(task => !task.attempt);

  function add(date, kind, section, resources, minutes, reason, retryOf) {
    const resourceId = kind === "mock" ? undefined : resources[0]?.id;
    const resourceIds = resources.map(resource => resource.id);
    const previous = pending.find(task => task.kind === kind && task.retryOf === retryOf &&
      (kind === "mock" ? task.resourceIds?.join() === resourceIds.join() : task.resourceId === resourceId));
    tasks.push({
      id: previous?.id || String(nextSerial++), date, kind, section, resourceId, resourceIds,
      retryOf, minutes, reason, explanation: previous?.reason === reason ? previous.explanation : undefined,
    });
    resources.forEach(resource => used.add(resource.id));
    if (section) counts.set(section, (counts.get(section) || 0) + 1);
  }

  for (const [dayIndex, day] of days.entries()) {
    let budget = availableStudyMinutes(plan, day.date, day.minutes);
    if (day.date === mockDate && budget >= 45) {
      const selection = [];
      let mockMinutes = 0;
      for (const list of ranked.values()) {
        const choice = list.find(resource => !used.has(resource.id) && mockMinutes + resource.minutes <= 45)
          || list.find(resource => mockMinutes + resource.minutes <= 45);
        if (choice) {
          selection.push(choice);
          mockMinutes += choice.minutes;
        }
      }
      if (selection.length) {
        add(day.date, "mock", undefined, selection, 45, "Use one timed block to practice pacing, then review mistakes.");
        budget -= 45;
      }
    }

    for (const task of retry) {
      const resource = resourcesById.get(task.resourceId);
      if (!retryIds.has(task.resourceId) || !resource || !eligible.has(resource.id) ||
        day.date <= (task.attempt.date || task.date) || resource.minutes > budget) continue;
      add(day.date, "retry", resource.section, [resource], resource.minutes,
        task.attempt.outcome === "hint" ? "You needed a hint last time. Retry under a timer before opening hints." :
          "You could not solve this last time. Retry under a timer and review where you get stuck.", task.id);
      retryIds.delete(resource.id);
      budget -= resource.minutes;
    }

    const initialBudget = budget;
    const remainingLoad = resources.filter(resource => !used.has(resource.id))
      .reduce((sum, resource) => sum + resource.minutes, 0);
    const remainingDays = days.slice(dayIndex).filter(day => day.minutes >= 10).length || 1;
    const dailyTarget = Math.ceil(remainingLoad / remainingDays);
    while (budget > 0 && initialBudget - budget < dailyTarget) {
      const sections = [...ranked.keys()].sort((a, b) =>
        counts.get(a) / priorities.get(a) - counts.get(b) / priorities.get(b));
      const choice = sections.map(section => ranked.get(section).find(resource =>
        resource.minutes <= budget && !used.has(resource.id))).find(Boolean);
      if (!choice) break;
      const weakTopic = retry.some(task => resourcesById.get(task.resourceId)?.tags.some(tag => choice.tags.includes(tag)));
      const selfReported = choice.tags.some(tag => plan.weakness.toLowerCase().includes(tag));
      const context = plan.provisional ? "Practice for a provisional assessment section." :
        "Practice for a section you confirmed.";
      add(day.date, "practice", choice.section, [choice], choice.minutes,
        `${context} ${weakTopic ? "It reinforces a topic from an earlier attempt. " : selfReported ?
          "It targets a topic from your weakness notes. " : ""}${choice.summary}`);
      budget -= choice.minutes;
    }
    if (day.date === today && budget === initialBudget && budget > 0 && budget < 15 &&
      !completed.some(task => task.date === today && task.kind === "review")) {
      const { section } = plan.sections[0];
      add(day.date, "review", section, [], budget,
        "Use the short window to recall one method from this section and write down a mistake to avoid.");
    }
  }

  const active = new Map(tasks.map(task => [task.id, task]));
  const missed = pending.filter(task => task.date < today).length;
  const moved = pending.filter(task => active.has(task.id) && active.get(task.id).date !== task.date).length;
  const dropped = pending.filter(task => !active.has(task.id)).length;
  const addedRetries = tasks.filter(task => !task.attempt && task.kind === "retry" && !pending.some(old => old.id === task.id)).length;
  const changes = [
    missed && `${missed} unlogged past task(s)`,
    moved && `${moved} task(s) moved`,
    dropped && `${dropped} task(s) no longer fit the revised schedule`,
    addedRetries && `${addedRetries} timed retry added`,
  ].filter(Boolean).join(". ");
  return { tasks, nextSerial, changes, scheduledFor: today, scheduledBudget: days[0]?.minutes ?? 0 };
}
