import {
  ArrowRight,
  BookOpen,
  Compass,
  MessageCircle,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";

const guidanceOptions = [
  {
    number: "01",
    icon: Compass,
    title: "Discover what you're good at",
    description:
      "Take a career quiz to explore your interests, strengths, and working style.",
    prompt: "Not sure where to start?",
    action: "Take the career quiz",
    to: "/quiz",
    accent: "bg-sky-50 text-sky-700",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Find careers that fit",
    description:
      "Share your skills and get AI-powered career suggestions to explore next.",
    prompt: "Have strengths, need ideas?",
    action: "Explore career matches",
    to: "/path",
    accent: "bg-violet-50 text-violet-700",
  },
  {
    number: "03",
    icon: MessageCircle,
    title: "Understand the journey",
    description:
      "Ask questions and learn about career paths with industry insight and AI-supported research.",
    prompt: "Want to know what comes next?",
    action: "Talk to the AI counsellor",
    to: "/ai",
    accent: "bg-amber-50 text-amber-700",
  },
  {
    number: "04",
    icon: UsersRound,
    title: "Learn from people who've been there",
    description:
      "Connect with mentors for practical guidance, roadmaps, and useful resources.",
    prompt: "Ready for a human perspective?",
    action: "Find a mentor",
    to: "/mentor-page",
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    number: "05",
    icon: BookOpen,
    title: "Build your career knowledge",
    description:
      "Explore learning modules, articles, videos, and courses across different careers.",
    prompt: "Prefer to learn at your own pace?",
    action: "Browse learning resources",
    to: "/Learn",
    accent: "bg-rose-50 text-rose-700",
  },
];

function LandingPage() {
  return (
    <div className="overflow-hidden bg-white text-slate-900">
      <section className="relative isolate bg-gradient-to-br from-slate-50 via-white to-blue-50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10 lg:py-28">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-4 py-2 text-sm font-medium text-blue-800 shadow-sm">
              <Sparkles size={16} aria-hidden="true" />
              Career guidance made personal
            </div>
            <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Find a career direction that{" "}
              <span className="text-blue-700">feels like you.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Unsure what you’re good at, or where it could take you? ConnectPro
              brings career discovery, AI guidance, mentors, and learning
              resources together—so your next step feels clearer.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/quiz"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-blue-700 px-6 py-3 font-semibold text-white no-underline shadow-lg shadow-blue-700/15 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                Start with the career quiz
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a
                href="#how-we-help"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 no-underline transition hover:border-blue-200 hover:text-blue-800"
              >
                Explore how we help
              </a>
            </div>
            <p className="mt-5 text-sm text-slate-500">
              Start with what’s on your mind. You can explore at your own pace.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div
              aria-hidden="true"
              className="absolute inset-8 rounded-[2.5rem] bg-gradient-to-br from-blue-200/70 via-indigo-100/60 to-cyan-100/70 blur-2xl"
            />
            <div className="relative rounded-[2rem] border border-white/80 bg-white/85 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
                    Your strengths, your options
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                    One starting point.
                    <br />
                    Many possible paths.
                  </h2>
                </div>
                <div className="rounded-2xl bg-blue-50 p-3 text-blue-700">
                  <Compass size={25} aria-hidden="true" />
                </div>
              </div>

              <div className="my-7 flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Sparkles size={20} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    You enjoy data and spotting patterns
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Explore a few directions that may fit
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {["Data analyst", "Software engineer", "Data scientist"].map(
                  (career, index) => (
                    <div
                      key={career}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-3"
                    >
                      <span className="font-medium text-slate-800">
                        {career}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        0{index + 1}
                      </span>
                    </div>
                  ),
                )}
              </div>

              <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Explore possibilities, then choose what fits you.
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-lg sm:flex">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                <UsersRound size={18} aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-slate-700">
                Guidance at every step
              </span>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-we-help"
        className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24 lg:px-10"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
              A path for wherever you are
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Start with the question you have.
            </h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              Career decisions don’t happen all at once. Find the kind of
              support you need today, and take it one step at a time.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {guidanceOptions.map((option) => {
              const Icon = option.icon;
              return (
                <article
                  key={option.number}
                  className="group flex h-full flex-col rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-900/5 sm:p-7"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-2xl p-3 ${option.accent}`}>
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <span className="text-sm font-semibold tracking-wider text-slate-300">
                      {option.number}
                    </span>
                  </div>
                  <p className="mt-6 text-sm font-medium text-slate-500">
                    {option.prompt}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
                    {option.title}
                  </h3>
                  <p className="mt-3 flex-1 leading-7 text-slate-600">
                    {option.description}
                  </p>
                  <Link
                    to={option.to}
                    className="mt-6 inline-flex items-center gap-2 font-semibold text-blue-700 no-underline group-hover:text-blue-900"
                  >
                    {option.action}
                    <ArrowRight
                      size={17}
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[2rem] bg-slate-950 px-7 py-10 text-white sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:px-14">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-300">
              Your next step can be a small one
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Begin with a little more clarity.
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-300">
              Take the quiz to reflect on your strengths, then explore careers
              and people who can help you move forward.
            </p>
          </div>
          <Link
            to="/quiz"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-slate-950 no-underline transition hover:bg-blue-50"
          >
            Take the career quiz
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
