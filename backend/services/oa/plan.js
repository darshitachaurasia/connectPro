import { catalog, resourcesById } from "./catalog.js";
import { retrieve, topicMatches } from "./retrieval.js";
import { schedule, studyDays, weakAttempts } from "./scheduler.js";

export const sections = ["coding", "aptitude", "fundamentals"];
const topicBank = [...new Set(catalog.flatMap(resource => resource.tags))];

export function roleContext(jd) {
  const terms = [...topicBank.filter(topic => topic !== "c++"), "backend", "REST", "APIs", "C++", "Java", "Python", "Git"];
  const clauses = jd.split(/\n|;|\.(?=\s|$)/);
  const preferred = /\b(?:optional|preferred|nice to have|a plus|bonus)\b/i;
  const core = terms.filter(term => clauses.some(clause => !preferred.test(clause) && topicMatches(clause, [term])));
  const optional = terms.filter(term => !core.includes(term) &&
    clauses.some(clause => preferred.test(clause) && topicMatches(clause, [term])));
  return { core, optional };
}

export function appendAttempt(plan, taskId, values, now) {
  const task = plan.tasks.find(row => row.id === taskId);
  if (!task) return "missing";
  if (task.attempt) return "existing";
  const { today, passed } = studyDays(plan, now);
  if (task.date > today || (passed && task.date === today)) return "closed";
  task.attempt = { ...values, at: now, date: today };
  return "saved";
}

export async function replan(plan, now, search = retrieve) {
  const { days } = studyDays(plan, now);
  const maxMinutes = Math.max(0, ...days.map(day => day.minutes));
  const results = await Promise.all(plan.sections.map(async ({ section }) => {
    const signals = weakAttempts(plan).filter(task => task.section === section).slice(0, 4)
      .flatMap(task => resourcesById.get(task.resourceId)?.tags || []);
    const context = plan.provisional ? roleContext(plan.jd).core : [];
    const topics = [...new Set([...signals, ...topicBank.filter(tag => topicMatches(plan.skills, [tag])), ...context])];
    const result = await search({
      section, topics, weakness: plan.weakness, maxMinutes, difficulties: ["easy", "medium"], mode: plan.requestedMode,
    });
    return [section, result];
  }));
  const ranked = new Map(results.map(([section, result]) => [section, result.resources]));
  const fallback = results.find(([, result]) => result.fallback)?.[1].fallback;
  const servedModes = new Set(results.filter(([, result]) => result.resources.length).map(([, result]) => result.mode));
  return {
    ...schedule(plan, ranked, now),
    retrievalMode: servedModes.size > 1 ? "mixed" : [...servedModes][0] || "tags",
    fallback: fallback || "",
  };
}

export function publicPlan(plan, now) {
  const { today, passed } = studyDays(plan, now);
  const { date, startTime, zone, dailyMinutes, skills, sections, provisional, changes, retrievalMode, fallback } = plan;
  return {
    id: String(plan._id), date, startTime, zone, dailyMinutes, skills, sections, provisional, changes, retrievalMode,
    fallback: Boolean(fallback), today, passed, roleSkills: roleContext(plan.jd),
    tasks: plan.tasks.map(task => ({
      id: task.id, date: task.date, kind: task.kind, section: task.section, minutes: task.minutes,
      reason: task.reason, explanation: task.explanation, attempt: task.attempt,
      resources: task.resourceIds.map(id => resourcesById.get(id)).filter(Boolean)
        .map(({ id, title, url, summary }) => ({ id, title, url, summary })),
    })),
  };
}
