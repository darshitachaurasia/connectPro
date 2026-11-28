import { useState } from "react";
import { Alert, Button, Card, Input } from "antd";
import api from "../../../apiManager";

const suggestions = ["What did I struggle with last time?", "What should I practise today?"];

export default function OaPrepAssistant({ planId }) {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(text) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const { data } = await api.post(`/oa-prep/plans/${planId}/ask`, { question: text.trim() });
      setResult(data);
    } catch (error) {
      setError(error.response?.data?.message || "Could not reach the prep assistant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Ask about my prep">
      <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        ask(question);
      }}>
        <div className="flex flex-wrap gap-2">
          {suggestions.map(suggestion => (
            <Button key={suggestion} size="small" disabled={busy} onClick={() => {
              setQuestion(suggestion);
              ask(suggestion);
            }}>{suggestion}</Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input aria-label="Ask about my prep" placeholder="Ask about your progress or find a practice problem"
            maxLength={350} value={question} disabled={busy} onChange={event => setQuestion(event.target.value)} />
          <Button type="primary" htmlType="submit" loading={busy} disabled={!question.trim()}>Ask</Button>
        </div>
      </form>
      <div className="mt-3" aria-live="polite" aria-busy={busy}>
        {busy && <p className="text-sm text-app-muted">Checking your question…</p>}
        {error && <Alert type="error" showIcon message={error} />}
        {result && <>
          <p>{result.answer}</p>
          {result.resource && <a className="mt-2 inline-block font-medium text-blue-700 underline"
            href={result.resource.url} target="_blank" rel="noreferrer">{result.resource.title}</a>}
        </>}
      </div>
    </Card>
  );
}
