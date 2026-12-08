// Chat: ask questions about your own money in simple words.
// PRIVACY: only the numbers-only summary (core/summary.js) and the typed question are
// sent, to our own /api/chat. Notes, reasons, history text and goal names never are.
// Messages are kept in memory only: leaving the tab or locking clears them (Q16).
import { useState } from "react";
import { useApp } from "../state/AppState.jsx";
import { buildSummary } from "../core/summary.js";
import { askChat } from "../chat/client.js";
import { button, card, input } from "../components/ui.js";

const QUESTION_MAX = 500;

const IDEAS = [
  "How much can I spend on food today?",
  "How much did I spend this week?",
  "Where did my money go this month?",
  "When will I reach my next goal?",
  "Is my medicine money on track?",
];

const PROBLEMS = {
  passcode: "The chat passcode is wrong. Check it in Settings.",
  busy: "Too many questions for now. Wait a minute and try again.",
  setup: "The chat is not switched on yet: the server has no chat passcode. Add the settings in Vercel and redeploy.",
  offline: "No internet. Chat needs internet; the rest of the app works without it.",
  resting: "The assistant is resting right now. Your numbers above are always up to date.",
  error: "The assistant is resting right now. Your numbers above are always up to date.",
};

export default function Chat({ onOpenSettings }) {
  const { view, today, data } = useApp();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]); // { from: "you" | "app", text, problem? }
  const [waiting, setWaiting] = useState(false);
  const passcode = data.prefs.chatPasscode;

  async function ask(text) {
    const q = text.trim();
    if (q === "" || waiting) return;
    setMessages((m) => [...m, { from: "you", text: q }]);
    setQuestion("");
    setWaiting(true);
    const result = await askChat({ question: q, summary: buildSummary(view, today), passcode });
    setWaiting(false);
    setMessages((m) => [
      ...m,
      result.ok ? { from: "app", text: result.reply } : { from: "app", text: PROBLEMS[result.kind], problem: true },
    ]);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">Ask about your money</h1>
      <div className="rounded-[22px] bg-mustard-soft p-4 text-sm text-ink">
        Don't type private details here (names, phone or account numbers). Only your app's numbers and your question
        are sent. Nothing here is saved.
      </div>

      {!passcode ? (
        <div className={`${card} space-y-3`}>
          <p>Chat is off until you type your chat passcode in Settings.</p>
          <button type="button" className={button} onClick={onOpenSettings}>
            Open Settings
          </button>
        </div>
      ) : (
        <>
          {messages.length === 0 && (
            <div className={`${card} space-y-2`}>
              <p className="text-sm font-semibold text-muted">Try asking:</p>
              <div className="flex flex-wrap gap-2">
                {IDEAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => ask(idea)}
                    className="rounded-full bg-sand px-3 py-2 text-left text-sm text-ink"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          )}

          <ul className="space-y-3" aria-live="polite">
            {messages.map((m, i) => (
              <li key={i} className={m.from === "you" ? "flex justify-end" : ""}>
                {m.from === "you" ? (
                  <p className="max-w-[85%] rounded-[18px] bg-ink px-4 py-2 text-cream">{m.text}</p>
                ) : (
                  <div className={`${card} max-w-[92%] space-y-1`}>
                    <p className={`whitespace-pre-wrap ${m.problem ? "text-muted" : "text-ink"}`}>{m.text}</p>
                    {!m.problem && (
                      <p className="text-xs text-muted">Numbers come from your app. The assistant can make mistakes.</p>
                    )}
                  </div>
                )}
              </li>
            ))}
            {waiting && <li className="text-sm text-muted">Thinking…</li>}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            className="flex gap-2"
          >
            <label htmlFor="chat-question" className="sr-only">
              Your question
            </label>
            <input
              id="chat-question"
              className={input}
              maxLength={QUESTION_MAX}
              autoComplete="off"
              placeholder="Type your question…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button
              type="submit"
              disabled={waiting || question.trim() === ""}
              className="shrink-0 rounded-full bg-ink px-5 font-bold text-cream disabled:opacity-40"
            >
              Ask
            </button>
          </form>
        </>
      )}
    </div>
  );
}
