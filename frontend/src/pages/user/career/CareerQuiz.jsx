import React, { useState } from "react";
import CareerPathAI from "./AI-Suggestions";

const careerDomains = [
    {
        id: "technology",
        name: "Technology & Engineering",
        description:
            "Create and improve software, digital products, machines, and technical systems.",
        careers: "Software developer, engineer, data analyst, product designer",
    },
    {
        id: "healthcare",
        name: "Healthcare & Life Sciences",
        description:
            "Support health and wellbeing through patient care, research, and medical innovation.",
        careers: "Nurse, physician, lab scientist, public health specialist",
    },
    {
        id: "business",
        name: "Business, Finance & Entrepreneurship",
        description: "Build organizations, manage money, understand markets, and grow new ideas.",
        careers: "Accountant, financial analyst, entrepreneur, business consultant",
    },
    {
        id: "creative",
        name: "Creative Arts, Design & Media",
        description:
            "Use visual, written, or performing arts to tell stories and shape experiences.",
        careers: "Graphic designer, filmmaker, writer, animator",
    },
    {
        id: "education",
        name: "Education, Psychology & Social Impact",
        description: "Help people learn, grow, and navigate personal or community challenges.",
        careers: "Teacher, counsellor, learning designer, social worker",
    },
    {
        id: "public-service",
        name: "Law, Government & Public Policy",
        description: "Work with laws, public institutions, and policies that affect communities.",
        careers: "Lawyer, policy analyst, civil servant, community advocate",
    },
    {
        id: "environment",
        name: "Environment, Agriculture & Sustainability",
        description:
            "Protect natural resources and develop sustainable ways to produce food and energy.",
        careers: "Environmental scientist, agronomist, conservationist, sustainability analyst",
    },
    {
        id: "operations",
        name: "Skilled Trades, Manufacturing & Operations",
        description: "Build, repair, produce, and deliver the practical systems people rely on.",
        careers: "Electrician, technician, operations manager, logistics specialist",
    },
];

const questions = [
    {
        question: "Which kind of challenge would you most enjoy working on?",
        options: [
            { text: "Designing a useful app or improving a machine", domain: "technology" },
            { text: "Finding better ways to prevent or treat illness", domain: "healthcare" },
            { text: "Helping an organization grow or use money wisely", domain: "business" },
            {
                text: "Creating a story, visual identity, or memorable experience",
                domain: "creative",
            },
            {
                text: "Helping someone learn or overcome a personal challenge",
                domain: "education",
            },
            {
                text: "Making a rule, service, or public decision fairer",
                domain: "public-service",
            },
            {
                text: "Reducing pollution or making food and energy more sustainable",
                domain: "environment",
            },
            { text: "Fixing equipment or making a process work better", domain: "operations" },
        ],
    },
    {
        question: "What would you most like to spend your workday doing?",
        options: [
            { text: "Solving technical problems and testing ideas", domain: "technology" },
            { text: "Caring for people or investigating health questions", domain: "healthcare" },
            {
                text: "Planning projects, negotiating, or analyzing business results",
                domain: "business",
            },
            {
                text: "Making designs, media, performances, or written content",
                domain: "creative",
            },
            { text: "Teaching, coaching, or supporting people one-to-one", domain: "education" },
            {
                text: "Researching laws, public issues, or community needs",
                domain: "public-service",
            },
            {
                text: "Working with land, wildlife, climate, or renewable resources",
                domain: "environment",
            },
            {
                text: "Building, maintaining, or coordinating real-world operations",
                domain: "operations",
            },
        ],
    },
    {
        question: "Which outcome would make you feel most proud?",
        options: [
            { text: "A tool or system that makes a difficult task easier", domain: "technology" },
            {
                text: "Someone receiving better care or a health breakthrough",
                domain: "healthcare",
            },
            { text: "A successful business, project, or financial plan", domain: "business" },
            { text: "Work that moves, informs, or inspires an audience", domain: "creative" },
            {
                text: "A person gaining confidence, knowledge, or opportunity",
                domain: "education",
            },
            {
                text: "A policy or decision that protects people's rights",
                domain: "public-service",
            },
            {
                text: "A healthier ecosystem or a more sustainable community",
                domain: "environment",
            },
            {
                text: "A reliable product, building, or service delivered well",
                domain: "operations",
            },
        ],
    },
    {
        question: "Which strength would you most like to use in your career?",
        options: [
            { text: "Logical thinking and curiosity about how things work", domain: "technology" },
            { text: "Careful observation and compassion", domain: "healthcare" },
            {
                text: "Decision-making, organization, and working with numbers",
                domain: "business",
            },
            { text: "Imagination and communicating ideas", domain: "creative" },
            { text: "Listening, explaining, and encouraging others", domain: "education" },
            {
                text: "Reasoning, research, and standing up for what is right",
                domain: "public-service",
            },
            {
                text: "Understanding nature and thinking about long-term impact",
                domain: "environment",
            },
            { text: "Practical problem-solving and attention to detail", domain: "operations" },
        ],
    },
    {
        question: "Which project would you choose to join?",
        options: [
            { text: "Build a digital service or prototype a new device", domain: "technology" },
            { text: "Run a health study or improve a care experience", domain: "healthcare" },
            { text: "Create a business plan or manage a project budget", domain: "business" },
            { text: "Produce a short film, campaign, or design portfolio", domain: "creative" },
            { text: "Develop a workshop or a program for young people", domain: "education" },
            {
                text: "Research a local issue and recommend a public solution",
                domain: "public-service",
            },
            { text: "Restore a habitat or plan a sustainable garden", domain: "environment" },
            {
                text: "Make a product, repair a system, or improve a workflow",
                domain: "operations",
            },
        ],
    },
    {
        question: "What kind of work setting appeals to you most?",
        options: [
            { text: "A technology team, engineering site, or research lab", domain: "technology" },
            {
                text: "A clinic, hospital, laboratory, or health organization",
                domain: "healthcare",
            },
            { text: "A company, bank, startup, or consulting team", domain: "business" },
            { text: "A studio, newsroom, agency, or production space", domain: "creative" },
            {
                text: "A school, university, community group, or support service",
                domain: "education",
            },
            {
                text: "A court, government office, nonprofit, or advocacy group",
                domain: "public-service",
            },
            {
                text: "A farm, field site, conservation group, or energy project",
                domain: "environment",
            },
            {
                text: "A workshop, construction site, factory, or logistics hub",
                domain: "operations",
            },
        ],
    },
];

const initialScores = Object.fromEntries(careerDomains.map(({ id }) => [id, 0]));

const CareerCounsellingQuiz = () => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [scores, setScores] = useState(initialScores);
    const [results, setResults] = useState(null);

    const handleOptionClick = (domainId) => {
        const updatedScores = {
            ...scores,
            [domainId]: scores[domainId] + 1,
        };
        setScores(updatedScores);

        const nextQuestion = currentQuestion + 1;
        if (nextQuestion < questions.length) {
            setCurrentQuestion(nextQuestion);
            return;
        }

        const rankedDomains = careerDomains
            .map((domain) => ({ ...domain, score: updatedScores[domain.id] }))
            .sort((a, b) => b.score - a.score)
            .filter((domain) => domain.score > 0);
        const cutoffScore = rankedDomains[Math.min(2, rankedDomains.length - 1)]?.score;
        setResults(
            rankedDomains.filter((domain, index) => index < 3 || domain.score === cutoffScore)
        );
    };

    const resetQuiz = () => {
        setCurrentQuestion(0);
        setScores(initialScores);
        setResults(null);
    };

    return (
        <div className="mx-auto mt-10 w-full max-w-4xl px-4 py-8 sm:px-8">
            <header className="mb-8 text-center">
                <h1 className="text-3xl font-bold text-blue-700">Career Interests Quiz</h1>
                <p className="mt-2 text-gray-600">
                    Explore career areas that fit the work you enjoy, the strengths you want to
                    use, and the impact you want to make.
                </p>
            </header>

            {results ? (
                <section aria-labelledby="career-results-heading">
                    <h2
                        id="career-results-heading"
                        className="mb-2 text-2xl font-semibold text-blue-900"
                    >
                        Career domains to explore
                    </h2>
                    <p className="mb-6 text-gray-600">
                        These are starting points based on your answers, not a fixed career
                        decision.
                    </p>
                    <div className="grid gap-4">
                        {results.map((domain, index) => (
                            <article
                                key={domain.id}
                                className="rounded-lg border border-blue-200 bg-blue-50 p-5"
                            >
                                <h3 className="text-xl font-semibold text-blue-800">
                                    {index + 1}. {domain.name}
                                </h3>
                                <p className="mt-2 text-gray-700">{domain.description}</p>
                                <p className="mt-3 text-sm text-gray-600">
                                    <span className="font-semibold">Careers to explore:</span>{" "}
                                    {domain.careers}
                                </p>
                                <p className="mt-2 text-sm font-medium text-blue-700">
                                    Matched {domain.score} of {questions.length} answers
                                </p>
                            </article>
                        ))}
                    </div>
                    <div className="mt-6 text-center">
                        <button
                            className="rounded bg-blue-600 px-6 py-2 text-white transition hover:bg-blue-700"
                            onClick={resetQuiz}
                        >
                            Retake Quiz
                        </button>
                    </div>
                    <div className="mt-8">
                        <CareerPathAI />
                    </div>
                </section>
            ) : (
                <section aria-live="polite">
                    <div className="mb-3 flex items-center justify-between text-sm text-gray-600">
                        <span>
                            Question {currentQuestion + 1} of {questions.length}
                        </span>
                        <span>
                            {Math.round((currentQuestion / questions.length) * 100)}% complete
                        </span>
                    </div>
                    <div
                        className="mb-6 h-2 overflow-hidden rounded-full bg-blue-100"
                        role="progressbar"
                        aria-valuenow={currentQuestion}
                        aria-valuemin={0}
                        aria-valuemax={questions.length}
                        aria-label="Quiz progress"
                    >
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all"
                            style={{
                                width: `${(currentQuestion / questions.length) * 100}%`,
                            }}
                        />
                    </div>
                    <h2 className="mb-5 text-xl font-medium text-blue-900">
                        {questions[currentQuestion].question}
                    </h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {questions[currentQuestion].options.map((option) => (
                            <button
                                key={option.domain}
                                onClick={() => handleOptionClick(option.domain)}
                                className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-left text-blue-900 transition hover:border-blue-400 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                {option.text}
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default CareerCounsellingQuiz;
