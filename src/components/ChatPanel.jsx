import React, { useState, useEffect, useRef } from "react";
import "../styles/chat-panel.css";

export function ChatPanel({ onSend, isLoading, messages, intentDraft, onUpdateIntent, onSubmitIntent, searchMode }) {
  const [input, setInput] = useState("");
  const [localIntent, setLocalIntent] = useState(intentDraft || null);
  const chatWindowRef = useRef(null);

  useEffect(() => { setLocalIntent(intentDraft || null); }, [intentDraft]);

  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    }
  }, [messages, localIntent, isLoading]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setInput("");
  }

  const hasMessages = Array.isArray(messages) && messages.length > 0;

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <svg className="chat-panel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span className="chat-panel-title">Chat</span>
        <span style={{ marginLeft: "auto", fontSize: 11, color: "#7b6cae", padding: "2px 8px", border: "1px solid rgba(120,90,255,0.3)", borderRadius: 999 }}>
          {searchMode === "smart" ? "⚡ Smart" : "✏️ Manual"}
        </span>
      </div>

      <div className="chat-window" ref={chatWindowRef}>
        {!hasMessages && !isLoading && !localIntent && (
          <div className="chat-empty-state">
            {searchMode === "smart"
              ? "Describe the role you need — I'll search instantly."
              : "Describe the role — I'll extract the intent for you to review first."}
          </div>
        )}

        {hasMessages && messages.map((message) => (
          <div key={message.id} className={`chat-message ${message.role === "assistant" ? "chat-message-assistant" : "chat-message-user"}`}>
            <div className={`chat-avatar${message.role === "assistant" ? " assistant" : ""}`}>
              {message.role === "assistant" ? "A" : "R"}
            </div>
            <div className="chat-bubble">
              <div className="chat-meta">{message.role === "assistant" ? "Assistant" : "You • Recruiter"}</div>
              <div className="chat-text">{message.text}</div>
            </div>
          </div>
        ))}

        {isLoading && <div className="chat-loading">Searching for candidates…</div>}

        {/* Intent editor — only shown in manual mode */}
        {localIntent && !isLoading && (
          <div className="intent-draft-card">
            <div className="intent-draft-header">
              <span className="intent-draft-title">Review search intent</span>
              <span className="intent-draft-subtitle">Edit the extracted requirements before searching.</span>
            </div>
            <div className="intent-draft-body">
              <table className="intent-draft-table">
                <tbody>
                  <tr>
                    <th>Query</th>
                    <td style={{ color: "#c2b7ff", fontSize: 11, padding: "3px 0" }}>{localIntent.originalQuery}</td>
                  </tr>
                  {[
                    ["Role / title", "roleTitle", "text", "e.g. Data Scientist"],
                    ["Location", "location", "text", "e.g. Bangalore, Remote"],
                    ["Seniority", "seniority", "text", "e.g. Senior, Mid-level"],
                    ["Min experience (yrs)", "minExperience", "number", "e.g. 3"],
                    ["Required skills", "skills", "text", "e.g. Python, SQL"],
                    ["Preferred skills", "preferredSkills", "text", "e.g. TensorFlow, Spark"],
                    ["Industries", "industries", "text", "e.g. Fintech, SaaS"],
                  ].map(([label, field, type, placeholder]) => (
                    <tr key={field}>
                      <th>{label}</th>
                      <td>
                        <input
                          type={type}
                          placeholder={placeholder}
                          value={localIntent[field] ?? ""}
                          onChange={(e) => setLocalIntent((prev) => ({ ...prev, [field]: e.target.value }))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="intent-draft-footer">
              <button type="button" className="secondary-button" onClick={() => onUpdateIntent?.(localIntent)}>Save</button>
              <button type="button" className="primary-button" disabled={isLoading}
                onClick={() => { onUpdateIntent?.(localIntent); onSubmitIntent?.(localIntent); }}>
                {isLoading ? "Searching…" : "Search"}
              </button>
            </div>
          </div>
        )}
      </div>

      <form className="chat-input-row" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-input"
          placeholder="Type your requirements…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
        />
        <button type="submit" className="primary-button" disabled={isLoading || !input.trim()}>
          {isLoading ? "Searching…" : "Send"}
        </button>
      </form>
    </div>
  );
}
