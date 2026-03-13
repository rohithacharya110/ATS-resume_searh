import React, { useState } from "react";
import { ChatPanel } from "./components/ChatPanel.jsx";
import { CandidateList } from "./components/CandidateList.jsx";
import { UploadPanel } from "./components/UploadPanel.jsx";
import { extractIntent, executeSearch } from "./api.js";

export function App() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [intentDraft, setIntentDraft] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null); // { total, latency }

  // ── Search settings (from settings bar) ──
  const [dbEngine, setDbEngine] = useState("azure_search");
  const [topK, setTopK] = useState(10);
  const [searchMode, setSearchMode] = useState("smart"); // "smart" | "manual"

  // ── Upload panel toggle ──
  const [showUpload, setShowUpload] = useState(false);

  // Convert backend intent → flat UI shape
  function backendIntentToUI(query, backendIntent) {
    const i = backendIntent ?? {};
    return {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      originalQuery: query,
      roleTitle: i.desired_role ?? "",
      location: i.location ?? "",
      minExperience: i.min_years != null ? String(i.min_years) : "",
      seniority: i.seniority ?? "",
      skills: Array.isArray(i.required_skills) ? i.required_skills.join(", ") : "",
      preferredSkills: Array.isArray(i.preferred_skills) ? i.preferred_skills.join(", ") : "",
      industries: Array.isArray(i.industries) ? i.industries.join(", ") : "",
      _backendIntent: i,
    };
  }

  // Convert UI form → backend execute payload
  function uiIntentToPayload(uiIntent) {
    const base = uiIntent._backendIntent ?? {};
    return {
      query: uiIntent.originalQuery,
      intent: {
        ...base,
        desired_role: uiIntent.roleTitle || base.desired_role || uiIntent.originalQuery,
        location: uiIntent.location || base.location || null,
        min_years: uiIntent.minExperience ? Number(uiIntent.minExperience) : base.min_years ?? null,
        seniority: uiIntent.seniority || base.seniority || null,
        required_skills: uiIntent.skills
          ? uiIntent.skills.split(",").map((s) => s.trim()).filter(Boolean)
          : base.required_skills ?? [],
        preferred_skills: uiIntent.preferredSkills
          ? uiIntent.preferredSkills.split(",").map((s) => s.trim()).filter(Boolean)
          : base.preferred_skills ?? [],
        industries: uiIntent.industries
          ? uiIntent.industries.split(",").map((s) => s.trim()).filter(Boolean)
          : base.industries ?? [],
      },
      top_k: topK,
      db_engine: dbEngine,
    };
  }

  function buildFallbackIntent(messageText) {
    return {
      id: `${Date.now()}-fb`,
      originalQuery: messageText,
      roleTitle: messageText,
      location: "",
      minExperience: "",
      seniority: "",
      skills: "",
      preferredSkills: "",
      industries: "",
      _backendIntent: {},
    };
  }

  async function runSearch(payload) {
    setIsLoading(true);
    setError("");
    try {
      const result = await executeSearch(payload);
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

    if (searchMode === "smart") {
      // Smart mode: extract intent then immediately execute
      setIsLoading(true);
      try {
        const data = await extractIntent(message);
        const payload = uiIntentToPayload(backendIntentToUI(message, data.intent));
        await runSearch(payload);
      } catch (e) {
        console.error(e);
        setError("Smart search failed: " + e.message);
        setIsLoading(false);
      }
    } else {
      // Manual mode: show intent editor first
      try {
        const data = await extractIntent(message);
        setIntentDraft(backendIntentToUI(message, data.intent));
      } catch (e) {
        console.error(e);
        setIntentDraft(buildFallbackIntent(message));
        setError("Could not extract intent. Using basic intent instead.");
      }
    }
  }

  async function handleSubmitIntent(finalUiIntent) {
    if (!finalUiIntent) return;
    await runSearch(uiIntentToPayload(finalUiIntent));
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
          {/* DB Engine */}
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

          {/* Search mode */}
          <div className="settings-group">
            <span className="settings-label">Search Mode</span>
            <div className="settings-toggle-row">
              <button
                type="button"
                className={`settings-chip ${searchMode === "smart" ? "settings-chip-active" : ""}`}
                onClick={() => setSearchMode("smart")}
                title="Auto: extract intent then immediately search"
              >
                ⚡ Smart
              </button>
              <button
                type="button"
                className={`settings-chip ${searchMode === "manual" ? "settings-chip-active" : ""}`}
                onClick={() => setSearchMode("manual")}
                title="Review and edit the extracted intent before searching"
              >
                ✏️ Manual
              </button>
            </div>
          </div>

          {/* Top K */}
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

          {/* Upload toggle */}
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

        {/* ── Upload panel (collapsible) ── */}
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