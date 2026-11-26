import { useState } from "react";
import { Link } from "react-router-dom";
import { Input, Button, Card, Spin, Alert } from "antd";
import { useCareerCounsellor} from "../../../apiManager/useCareerCounsellor"
import ReactMarkdown from "react-markdown";

const SUGGESTION_PROMPTS = [
  "Software Engineer",
  "Data Scientist",
  "Product Manager",
  "Cybersecurity Analyst",
];

export default function Counsellor() {
  const [prompt, setPrompt] = useState("");
  const { career, loading, error, generateCareer } = useCareerCounsellor();

  const handleGenerate = (currentPrompt) => {
    if (currentPrompt.trim()) {
      generateCareer(currentPrompt);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setPrompt(suggestion);
    handleGenerate(suggestion);
  };

  return (
    <section aria-labelledby="career-counsellor-heading" className="flex-1 bg-app-page">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
        <header className="mb-6">
          <h1 id="career-counsellor-heading" className="text-3xl font-bold tracking-tight text-app-ink sm:text-4xl">
            AI Career Counsellor
          </h1>
          <p className="mt-2 text-base text-app-muted">
            Get a concise guide on career paths, skills, salaries, and future trends.
          </p>
        </header>

        <Card className="shadow-sm">
          <div className="flex flex-col gap-6">
            {/* Input and Button Group */}
            <div className="flex w-full gap-2">
              <Input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onPressEnter={() => handleGenerate(prompt)}
                placeholder="Enter a career field, e.g., 'UI/UX Designer'"
                disabled={loading}
                size="large"
              />
              <Button
                type="primary"
                onClick={() => handleGenerate(prompt)}
                loading={loading}
                size="large"
              >
                Generate
              </Button>
            </div>

            {/* Suggestion Buttons */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-sm font-medium text-gray-700">Try:</span>
              {SUGGESTION_PROMPTS.map((text) => (
                <button
                  key={text}
                  onClick={() => handleSuggestionClick(text)}
                  disabled={loading}
                  className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-800 transition hover:bg-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {text}
                </button>
              ))}
            </div>

            {/* Output Card */}
            <div className="min-h-[300px] rounded-lg bg-slate-100/70 p-4 sm:p-6">
              {loading && !career && (
                <div className="flex h-full items-center justify-center pt-10">
                  <Spin size="large" />
                </div>
              )}
              {error && <Alert message={error} type="error" showIcon />}
              {career && (
                <div className="prose prose-blue max-w-none">
                  <ReactMarkdown>{career}</ReactMarkdown>
                </div>
              )}
              {!loading && !career && !error && (
                <p className="pt-16 text-center text-gray-500">
                  Your career guidance will appear here.
                </p>
              )}
            </div>
          </div>
        </Card>
        {career && (
          <section aria-labelledby="career-next-steps" className="mt-8">
            <h2
              id="career-next-steps"
              className="mb-4 text-2xl font-semibold text-app-ink"
            >
              Continue exploring
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="h-full shadow-sm">
                <h3 className="text-lg font-semibold text-blue-800">
                  Browse learning resources
                </h3>
                <p className="my-3 text-app-muted">
                  Find articles, courses, and learning materials for your career
                  interests.
                </p>
                <Link
                  to="/Learn"
                  className="font-semibold text-blue-700 hover:text-blue-900"
                >
                  Explore resources
                </Link>
              </Card>
              <Card className="h-full shadow-sm">
                <h3 className="text-lg font-semibold text-blue-800">
                  Meet a mentor
                </h3>
                <p className="my-3 text-app-muted">
                  Connect with an experienced professional for personalized
                  career advice.
                </p>
                <Link
                  to="/mentor-page"
                  className="font-semibold text-blue-700 hover:text-blue-900"
                >
                  Find a mentor
                </Link>
              </Card>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
