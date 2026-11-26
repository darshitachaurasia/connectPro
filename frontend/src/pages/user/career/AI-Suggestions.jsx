import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BASE_URL } from "../../../const/env.const.js";

const CareerPathAI = () => {
  const [skills, setSkills] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState("");

 const handleGenerateSuggestions = async () => {
  setError("");
  try {
    const res = await fetch(`${BASE_URL}/career-suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skills }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || data.error || "Failed to fetch career suggestions.");
    }

    // Convert AI text to array (optional)
    const parsed = data.suggestions.split("\n").filter(line => line.trim() !== "");
    setSuggestions(parsed.map(item => ({ title: item, reason: "" })));
  } catch (err) {
    setError(err.message || "Error fetching career suggestions.");
  }
};


  return (
    <section className="bg-blue-50 py-12 px-32 rounded-lg max-w-full mx-auto shadow-md">
      <h2 className="text-3xl font-bold text-center text-blue-700 mb-6">
        Career Domain Finder
      </h2>
      <p className="mb-6 text-center text-gray-600">
        Enter your skills and interests to discover career domains and roles
        that may suit you.
      </p>

      {/* Input */}
      <div className="flex flex-col md:flex-row gap-4 justify-center">
        <input
          type="text"
          placeholder="Enter your skills or interests..."
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          className="border border-blue-300 px-4 py-3 rounded-md w-full md:w-2/3 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleGenerateSuggestions}
          className="bg-blue-700 text-white px-6 py-3 rounded-md hover:bg-blue-800 transition"
        >
          Get Suggestions
        </button>
      </div>
      {error && <p role="alert" className="mt-4 text-center text-red-600">{error}</p>}

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="mt-8 grid gap-4">
          {suggestions.map((item, index) => (
            <div
              key={index}
              className="bg-white border border-blue-200 p-4 rounded-lg shadow-sm"
            >
              <h3 className="text-xl font-semibold text-blue-700">
                {item.title}
              </h3>
              <p className="text-gray-600">{item.reason}</p>
            </div>
          ))}
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-lg border border-blue-200 bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-blue-800">
              Next step: talk with a career counsellor
            </h3>
            <p className="mt-1 text-gray-600">
              Get guidance on the career paths that match your interests.
            </p>
          </div>
          <Link
            to="/ai"
            className="rounded-md bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
          >
            Continue to career counselling
          </Link>
        </div>
      )}
    </section>
  );
};

export default CareerPathAI;
