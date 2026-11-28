export const embeddingModel = "nvidia/nemotron-3.5-embed-1b";
export const dimensions = 1024;
export const embeddingVersion = `${embeddingModel}:${dimensions}`;
export const embeddingKey = () => process.env.OA_EMBEDDING_API_KEY || process.env.NVIDIA_API_KEY || process.env.LLM_API_KEY;

export async function embed(input, inputType, signal) {
  const key = embeddingKey();
  if (!key) throw new Error("OA embedding credentials missing");
  const response = await fetch("https://integrate.api.nvidia.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: embeddingModel, input: [input], input_type: inputType, truncate: "END" }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`OA embedding provider HTTP ${response.status}`);
  const vector = (await response.json()).data?.[0]?.embedding?.slice(0, dimensions);
  if (!Array.isArray(vector) || vector.length !== dimensions || !vector.every(Number.isFinite)) {
    throw new Error("OA embedding has unexpected dimensions or values");
  }
  return vector;
}
