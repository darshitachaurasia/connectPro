import { ChatOpenAI } from "@langchain/openai";
import dotenv from 'dotenv';
dotenv.config();
function nemotron(temperature, timeout, modelKwargs) {
  const apiKey = process.env.NVIDIA_API_KEY || process.env.LLM_API_KEY;
  if (!apiKey) {
    const error = new Error("NVIDIA_API_KEY or LLM_API_KEY is missing in .env");
    error.code = "OA_NEMOTRON_KEY_MISSING";
    throw error;
  }

  return new ChatOpenAI({
    apiKey,
    modelName: "nvidia/nemotron-3.5-lightning-30b-a3b",
    temperature,
    maxTokens: 1024,
    timeout,
    modelKwargs,
    maxRetries: timeout ? 0 : undefined,
    configuration: { baseURL: "https://integrate.api.nvidia.com/v1" },
  });
}

export function createNemotronToolInvoker(tools) {
  const bound = nemotron(0.15, 9000, {
    chat_template_kwargs: { enable_thinking: true, reasoning_budget: 640 },
  }).bindTools(tools, { tool_choice: "auto", parallel_tool_calls: false });
  return (messages, options) => bound.invoke(messages, options);
}

export async function invokeNemotron(system, content) {
  const response = await nemotron(0.1, 10000, { chat_template_kwargs: { enable_thinking: false } }).invoke([
    { role: "system", content: system },
    { role: "user", content },
  ]);
  if (typeof response.content !== "string") throw new Error("Expected text from Nemotron");
  return response.content;
}

export const generateCareerSuggestions = async (skills) => {
  const prompt = `
Suggest 3 career paths for someone with skills in: ${skills}.
For each path give a short reason.

Rules:
- Do not use bullet points
- Use numbered list
- Keep response concise
`;

  try {
    const response = await nemotron(0.7).invoke(prompt);

    return response.content?.trim() || "No response generated.";
  } catch (error) {
    console.error("LLM Error:", error.response?.data || error.message);
    throw error;
  }
};
