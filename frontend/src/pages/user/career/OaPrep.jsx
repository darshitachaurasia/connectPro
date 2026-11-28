import { useEffect, useState } from "react";
import { Alert, Button, Card, Checkbox, Input, InputNumber, Select, Spin } from "antd";
import { Navigate, useLocation } from "react-router-dom";
import api from "../../../apiManager";
import { getToken } from "../../../helper";
import OaPrepAssistant from "./OaPrepAssistant";

const labels = { coding: "Coding", aptitude: "Aptitude", fundamentals: "CS fundamentals" };
const outcomes = { solved: "Solved", hint: "Needed a Hint", unsolved: "Couldn't Solve", skipped: "Skipped" };
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const initial = {
  jd: "", invite: "", date: "", startTime: "", zone, dailyMinutes: 60, skills: "", weakness: "", requestedMode: "hybrid",
};
const example = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return {
    ...initial,
    jd: "Backend intern. Build REST APIs and write tests in C++. Familiarity with SQL and Git is a plus.",
    invite: "Coding: 2 coding problems in 60 minutes. Aptitude: 15 questions in 25 minutes.",
    date: new Intl.DateTimeFormat("sv-SE").format(date),
    startTime: "10:00",
    dailyMinutes: 90,
    skills: "C++, arrays, binary search",
    weakness: "I can write prefix sums, but I don't know when to use a hash map with them.",
  };
};

function Task({ task, today, passed, save, busy }) {
  const [minutes, setMinutes] = useState(null);
  const title = task.kind === "mock" ? "Timed mock" :
    task.kind === "retry" ? "Timed retry" : task.kind === "review" ? "Short review" : labels[task.section];
  return (
    <article className="rounded-xl border border-app-border p-4">
      <h3 className="font-semibold">{title} · {task.minutes} min</h3>
      {task.resources.map(resource => (
        <p key={resource.id}>
          <a className="font-medium text-blue-700 underline" href={resource.url} target="_blank" rel="noreferrer">
            {resource.title}
          </a>
        </p>
      ))}
      <p className="mt-2 text-sm text-app-muted">{task.reason}</p>
      {task.explanation && <p className="mt-1 text-sm">{task.explanation}</p>}
      {task.attempt ? (
        <p className="mt-3 font-medium">{outcomes[task.attempt.outcome]}
          {task.attempt.actualMinutes != null && ` · ${task.attempt.actualMinutes} min logged`}
        </p>
      ) : task.date <= today && !passed && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <InputNumber aria-label="Actual minutes (optional)" placeholder="Actual min"
            min={0} max={1440} precision={0} value={minutes} onChange={setMinutes} />
          {Object.entries(outcomes).map(([key, label]) => (
            <Button disabled={busy} key={key} onClick={() => save(task.id, key, minutes)}>{label}</Button>
          ))}
        </div>
      )}
    </article>
  );
}

function PlanView({ plan, save, busy }) {
  const groups = new Map();
  for (const task of plan.tasks) {
    if (!groups.has(task.date)) groups.set(task.date, []);
    groups.get(task.date).push(task);
  }
  const dates = [...groups.keys()].sort();
  const render = task => <Task key={task.id} task={task} today={plan.today} passed={plan.passed} save={save} busy={busy} />;
  const todayTasks = groups.get(plan.today) || [];
  const upcoming = dates.filter(date => date > plan.today);
  const history = dates.filter(date => date < plan.today);
  return (
    <div className="space-y-4">
      <Card title="Today’s Plan">
        <p className="mb-4 text-sm text-app-muted">{plan.today} · {plan.zone} · {
          todayTasks.filter(task => !task.attempt).reduce((sum, task) => sum + task.minutes, 0)
        } min remaining</p>
        {plan.passed && <Alert className="mb-4" type="info" message="The assessment deadline has passed." />}
        {plan.changes && <Alert className="mb-4" type="info" message={plan.changes} />}
        {!todayTasks.length && !plan.passed && <p>No practice tasks fit today’s remaining schedule.</p>}
        <div className="space-y-3">{todayTasks.map(render)}</div>
      </Card>
      <OaPrepAssistant key={plan.id} planId={plan.id} />
      <Card title="Upcoming days">
        {upcoming.length ? upcoming.map(date => (
          <details key={date} className="mb-3 rounded-xl border border-app-border p-3">
            <summary className="cursor-pointer font-medium">{date} · {groups.get(date).reduce((sum, task) => sum + task.minutes, 0)} min</summary>
            <div className="mt-3 space-y-2">{groups.get(date).map(render)}</div>
          </details>
        )) : <p>No upcoming tasks are scheduled.</p>}
      </Card>
      {!!history.length && <Card title="Practice history">
        {history.map(date => <details key={date} className="mb-3">
          <summary className="cursor-pointer font-medium">{date}</summary>
          <div className="mt-2 space-y-2">{groups.get(date).map(render)}</div>
        </details>)}
      </Card>}
      <Card title="Assessment format">
        <p className="mb-2">{plan.date}{plan.startTime && ` at ${plan.startTime}`} · {plan.zone}</p>
        {plan.provisional && <Alert className="mb-3" type="warning" message="Provisional format. These sections are planning assumptions." />}
        <ul className="list-disc pl-5">
          {plan.sections.map(section => <li key={section.section}>
            {labels[section.section]}{section.count && ` · ${section.count} questions`}{section.minutes && ` · ${section.minutes} min`}
            {section.evidence && <blockquote className="text-sm text-app-muted">{section.evidence}</blockquote>}
          </li>)}
        </ul>
        {!!plan.roleSkills.core.length && <p className="mt-3">Role context from the JD · {plan.roleSkills.core.join(", ")}</p>}
        {!!plan.roleSkills.optional.length && <p className="mt-2">Preferred or optional in the JD · {plan.roleSkills.optional.join(", ")}</p>}
        <p className="mt-3 text-sm text-app-muted">Resource matching · {plan.retrievalMode === "hybrid" ? "Hybrid" :
          plan.retrievalMode === "mixed" ? "Hybrid and tags" : "Tags"}{plan.fallback && " · Semantic search unavailable for some matches"}</p>
      </Card>
    </div>
  );
}

function PlanForm({ form, setForm, preview, setPreview, provisional, setProvisional, busy, review, create }) {
  const field = (key, value) => {
    setForm({ ...form, [key]: value });
    if (key === "invite") setPreview(null);
  };
  const updateSection = (section, changes) => setPreview({
    ...preview, sections: preview.sections.map(row => row.section === section ? { ...row, ...changes } : row),
  });
  return (
    <Card title="Set up your assessment" extra={<Button disabled={busy} onClick={() => {
      setForm(example());
      setPreview(null);
    }}>Fill synthetic example</Button>}>
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        if (preview) create();
        else review();
      }}>
        <label className="block">Job description
          <Input.TextArea required maxLength={4000} rows={4} value={form.jd} onChange={event => field("jd", event.target.value)} />
        </label>
        <label className="block">OA invitation (optional)
          <Input.TextArea disabled={busy} maxLength={4000} rows={3} value={form.invite} onChange={event => field("invite", event.target.value)} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Assessment date
            <Input required type="date" value={form.date} onChange={event => field("date", event.target.value)} />
          </label>
          <label>Assessment start time (optional)
            <Input type="time" value={form.startTime} onChange={event => field("startTime", event.target.value)} />
          </label>
          <label>Time zone
            <Input required maxLength={100} placeholder="Asia/Kolkata" value={form.zone} onChange={event => field("zone", event.target.value)} />
          </label>
          <label>Daily study minutes
            <Input required type="number" min={1} max={720} value={form.dailyMinutes}
              onChange={event => field("dailyMinutes", event.target.value)} />
          </label>
          <label>Current skills
            <Input maxLength={500} placeholder="C++, arrays, binary search" value={form.skills}
              onChange={event => field("skills", event.target.value)} />
          </label>
          <label>Resource matching
            <Select className="w-full" aria-label="Resource matching" value={form.requestedMode}
              onChange={value => field("requestedMode", value)}
              options={[{ label: "Hybrid", value: "hybrid" }, { label: "Tags", value: "tags" }]} />
          </label>
        </div>
        <label className="block">What do you struggle with? (optional)
          <Input.TextArea rows={2} maxLength={750} value={form.weakness}
            placeholder="Describe a practice topic without personal or invitation details."
            onChange={event => field("weakness", event.target.value)} />
        </label>
        {preview && <fieldset className="space-y-3 rounded-xl border border-app-border p-4">
          <legend className="px-2 font-semibold">Confirm the assessment format</legend>
          <Select mode="multiple" className="w-full" aria-label="Assessment sections"
            placeholder="Choose assessment sections" value={preview.sections.map(row => row.section)}
            options={Object.entries(labels).map(([value, label]) => ({ value, label }))}
            onChange={selected => setPreview({ ...preview,
              sections: selected.map(section => preview.sections.find(row => row.section === section) || { section }) })} />
          {preview.sections.map(row => <div key={row.section} className="rounded-lg bg-app-page p-3">
            <p className="font-medium">{labels[row.section]}</p>
            {row.evidence && <blockquote className="my-2 text-sm text-app-muted">{row.evidence}</blockquote>}
            <div className="flex flex-wrap gap-3">
              <label>Questions <InputNumber aria-label={`${labels[row.section]} question count`}
                min={1} max={500} precision={0} value={row.count ?? null}
                onChange={count => updateSection(row.section, { count })} /></label>
              <label>Minutes <InputNumber aria-label={`${labels[row.section]} minutes`}
                min={1} max={600} precision={0} value={row.minutes ?? null}
                onChange={minutes => updateSection(row.section, { minutes })} /></label>
            </div>
          </div>)}
          <Checkbox checked={provisional} onChange={event => setProvisional(event.target.checked)}>Use a provisional format</Checkbox>
          {provisional && !preview.sections.length && <p className="text-sm text-app-muted">Assume coding and aptitude until the assessment format is known.</p>}
        </fieldset>}
        <Button type="primary" htmlType="submit" loading={busy} disabled={preview && !preview.sections.length && !provisional}>
          {preview ? "Confirm and build plan" : "Review assessment format"}
        </Button>
      </form>
    </Card>
  );
}

export default function OaPrep() {
  const location = useLocation();
  const token = getToken();
  const [plans, setPlans] = useState([]);
  const [plan, setPlan] = useState(null);
  const [form, setForm] = useState(initial);
  const [preview, setPreview] = useState(null);
  const [provisional, setProvisional] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    async function load() {
      try {
        const { data } = await api.get("/oa-prep/plans");
        if (!active) return;
        setPlans(data.plans);
        if (data.plans.length) {
          const result = await api.get(`/oa-prep/plans/${data.plans[0]._id}`);
          if (active) setPlan(result.data.plan);
        }
      } catch (error) {
        if (active) setError(error.response?.data?.message || "Could not load prep plans.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [token]);

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(error.response?.data?.message || "Could not save or load your prep plan.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) return <Navigate to="/login" state={{ from: location }} replace />;
  return (
    <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-app-ink">Today’s OA Prep</h1>
        {plan && <Button disabled={busy} onClick={() => {
          setCreating(!creating);
          setForm(initial);
          setPreview(null);
        }}>{creating ? "Back to plan" : "New plan"}</Button>}
      </header>
      {error && <Alert type="error" showIcon message={error} />}
      {loading ? <Spin /> : (
        <>
          {!!plans.length && !creating && <Select aria-label="Saved assessment plans" className="w-full sm:w-80"
            placeholder="Open a saved plan" value={plan?.id} disabled={busy}
            options={plans.map(({ _id, date, startTime, zone }, index) => ({
              value: _id, label: `${date}${startTime ? ` at ${startTime}` : ""} · ${zone} · Plan ${plans.length - index}`,
            }))}
            onChange={id => run(async () => setPlan((await api.get(`/oa-prep/plans/${id}`)).data.plan))} />}
          {plan && !creating ? <PlanView plan={plan} busy={busy}
            save={(taskId, outcome, actualMinutes) => run(async () => {
              const { data } = await api.put(`/oa-prep/plans/${plan.id}/tasks/${taskId}/attempt`, {
                outcome, actualMinutes: actualMinutes ?? undefined,
              });
              setPlan(data.plan);
            })} /> : <PlanForm form={form} setForm={setForm} preview={preview} setPreview={setPreview}
            provisional={provisional} setProvisional={setProvisional} busy={busy}
            review={() => run(async () => {
              const { data } = await api.post("/oa-prep/preview", { invite: form.invite });
              setPreview(data);
              setProvisional(!data.sections.length);
            })}
            create={() => run(async () => {
              const { data } = await api.post("/oa-prep/plans", { ...form, sections: preview.sections, provisional, confirmed: true });
              setPlan(data.plan);
              setPlans(current => [{ _id: data.plan.id, date: data.plan.date, startTime: data.plan.startTime, zone: data.plan.zone }, ...current]);
              setCreating(false);
            })} />}
        </>
      )}
    </section>
  );
}
