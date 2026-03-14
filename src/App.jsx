import React, { useState } from "react";
import { ChatPanel } from "./components/ChatPanel.jsx";
import { CandidateList } from "./components/CandidateList.jsx";
import { UploadPanel } from "./components/UploadPanel.jsx";
import { executeSearch, buildIntentFromQuery } from "./api.js";

export function App() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [intentDraft, setIntentDraft] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null);

  // ── Search settings ──
  const [dbEngine, setDbEngine] = useState("azure_search");
  const [topK, setTopK] = useState(10);
  const [searchMode, setSearchMode] = useState("smart");

  // ── Upload panel toggle ──
  const [showUpload, setShowUpload] = useState(false);

  async function runSearch(uiIntent) {
    setIsLoading(true);
    setError("");
    try {
      const result = await executeSearch({
        query: uiIntent.originalQuery || uiIntent.roleTitle,
        intent: uiIntent,   // api.js will convert to correct backend field names
        top_k: topK,
        db_engine: dbEngine,
      });
      setCandidates(result.candidates);
      setSearchMeta({ total: result.total, latency: result.latency });
      const count = result.candidates.length;
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          text: count > 0
            ? `Found ${count} candidate${count === 1 ? "" : "s"} from ${result.total} evaluated${result.latency ? ` in ${(result.latency / 1000).toFixed(1)}s` : ""}.`
            : "No candidates found. Try refining your search.",
        },
      ]);
      setIntentDraft(null);
    } catch (e) {
      console.error(e);
      setError("Search failed: " + e.message);
      setCandidates([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSend(message) {
    setQuery(message);
    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, role: "user", text: message }]);
    setError("");
    setSearchMeta(null);

    // Build intent client-side (no /api/search/intent call — field names mismatch)
    const uiIntent = buildIntentFromQuery(message);

    if (searchMode === "smart") {
      // Smart mode: search immediately
      await runSearch(uiIntent);
    } else {
      // Manual mode: show intent editor first
      setIntentDraft(uiIntent);
    }
  }

  async function handleSubmitIntent(finalUiIntent) {
    if (!finalUiIntent) return;
    await runSearch(finalUiIntent);
  }

  function handleRefineSearch() {
    setQuery("");
    setCandidates([]);
    setError("");
    setMessages([]);
    setIntentDraft(null);
    setSearchMeta(null);
  }

  return (
    <div className="app-root">
      <div className="app-container">
        <header className="app-header">
          <div className="app-header-logo">
            <div className="app-logo-mark">
              <img src="/logo.png" alt="App logo" className="app-logo-image" />
            </div>
          </div>
          <div className="app-header-center">
            <span className="app-title">AI Candidate Search Assistant</span>
          </div>
          <div className="app-header-right">
            <div className="user-pill">
              <div className="user-avatar">R</div>
              <span className="user-name">Recruiter</span>
              <span className="user-chevron">▾</span>
            </div>
          </div>
        </header>

        {/* ── Settings bar ── */}
        <div className="settings-bar">
          <div className="settings-group">
            <span className="settings-label">DB Engine</span>
            <div className="settings-toggle-row">
              {["azure_search", "pgvector", "faiss", "chromadb"].map((eng) => (
                <button
                  key={eng}
                  type="button"
                  className={`settings-chip ${dbEngine === eng ? "settings-chip-active" : ""}`}
                  onClick={() => setDbEngine(eng)}
                >
                  {eng === "azure_search" ? "Azure" : eng === "pgvector" ? "PGVector" : eng === "faiss" ? "FAISS" : "ChromaDB"}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-group">
            <span className="settings-label">Search Mode</span>
            <div className="settings-toggle-row">
              <button
                type="button"
                className={`settings-chip ${searchMode === "smart" ? "settings-chip-active" : ""}`}
                onClick={() => setSearchMode("smart")}
                title="Auto: search immediately"
              >
                ⚡ Smart
              </button>
              <button
                type="button"
                className={`settings-chip ${searchMode === "manual" ? "settings-chip-active" : ""}`}
                onClick={() => setSearchMode("manual")}
                title="Review and edit intent before searching"
              >
                ✏️ Manual
              </button>
            </div>
          </div>

          <div className="settings-group">
            <span className="settings-label">Top K results</span>
            <div className="settings-toggle-row">
              {[5, 10, 20].map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`settings-chip ${topK === k ? "settings-chip-active" : ""}`}
                  onClick={() => setTopK(k)}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-group" style={{ marginLeft: "auto" }}>
            <button
              type="button"
              className={`settings-chip ${showUpload ? "settings-chip-active" : ""}`}
              onClick={() => setShowUpload((v) => !v)}
            >
              📄 Upload Resume
            </button>
          </div>
        </div>

        {/* ── Upload panel ── */}
        {showUpload && (
          <UploadPanel dbEngine={dbEngine} onClose={() => setShowUpload(false)} />
        )}

        <main className="app-layout">
          <section className="chat-column">
            <ChatPanel
              onSend={handleSend}
              isLoading={isLoading}
              messages={messages}
              intentDraft={intentDraft}
              onUpdateIntent={setIntentDraft}
              onSubmitIntent={handleSubmitIntent}
              searchMode={searchMode}
            />
          </section>
          <section className="results-column">
            <CandidateList
              query={query}
              candidates={candidates}
              isLoading={isLoading}
              error={error}
              searchMeta={searchMeta}
              onRefineSearch={handleRefineSearch}
            />
          </section>
        </main>
      </div>
    </div>
  );
}