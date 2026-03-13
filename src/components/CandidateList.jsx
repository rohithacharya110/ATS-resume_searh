import React, { useState } from "react";
import { CandidateCard } from "./CandidateCard.jsx";
import "../styles/candidate-panel.css";

export function CandidateList({ query, candidates, isLoading, error, searchMeta, onRefineSearch }) {
  const hasQuery = query && query.trim().length > 0;
  const [filterTerm, setFilterTerm] = useState("");
  const [activeCandidate, setActiveCandidate] = useState(null);

  function matchesFilter(c, t) {
    const term = t.toLowerCase();
    return [c.name, c.skillsStr, c.currentCompany, c.location, c.currentRole, c.reason, c.seniority, (c.industries || []).join(" ")]
      .map((v) => (v || "").toLowerCase()).some((v) => v.includes(term));
  }

  const filtered = filterTerm.trim() ? candidates.filter((c) => matchesFilter(c, filterTerm)) : candidates;

  return (
    <div className="candidate-panel">
      <div className="candidate-panel-header">
        <div className="candidate-panel-header-left">
          <h2 className="section-title">Top Candidates</h2>
          {searchMeta && (
            <p className="section-subtitle">
              {filtered.length} shown · {searchMeta.total} evaluated
              {searchMeta.latency ? ` · ${(searchMeta.latency / 1000).toFixed(1)}s` : ""}
            </p>
          )}
          {!searchMeta && hasQuery && <p className="section-subtitle">Based on your latest search.</p>}
        </div>
        <div className="candidate-panel-header-right">
          <form className="chip-search" onSubmit={(e) => e.preventDefault()}>
            <input type="text" className="chip-search-input" placeholder="Filter candidates…"
              value={filterTerm} onChange={(e) => setFilterTerm(e.target.value)} />
          </form>
          <button className="ghost-button" type="button" onClick={() => { onRefineSearch?.(); setFilterTerm(""); }}>
            Refine search
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="candidate-list">
        {isLoading ? (
          <p className="empty-state">Searching candidates…</p>
        ) : filtered.length === 0 && filterTerm.trim() ? (
          <p className="empty-state">No candidates match &quot;{filterTerm}&quot;.</p>
        ) : filtered.length === 0 && hasQuery ? (
          <p className="empty-state">No candidates found. Try refining your search.</p>
        ) : filtered.length === 0 ? (
          <p className="empty-state">Type your requirements in the chat to search candidates.</p>
        ) : (
          filtered.map((c) => (
            <CandidateCard key={c.id} candidate={c} onOpenDetails={() => setActiveCandidate(c)} />
          ))
        )}
      </div>

      {/* ── Detail Modal ── */}
      {activeCandidate && (
        <div className="candidate-modal-backdrop" onClick={() => setActiveCandidate(null)}>
          <div className="candidate-modal" onClick={(e) => e.stopPropagation()}>
            <div className="candidate-modal-header">
              <div className="candidate-modal-title">
                <span>{activeCandidate.name}</span>
                {typeof activeCandidate.score === "number" && (
                  <span className="candidate-modal-score">{activeCandidate.score.toFixed(1).replace(/\.0$/, "")}</span>
                )}
              </div>
              <button type="button" className="candidate-modal-close" onClick={() => setActiveCandidate(null)}>×</button>
            </div>

            <div className="candidate-modal-body">
              {/* Col 1: basic */}
              <div className="candidate-modal-section">
                {activeCandidate.headline && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Headline</span>
                    <span className="candidate-modal-value" style={{ fontStyle: "italic", color: "#c2b7ff" }}>{activeCandidate.headline}</span>
                  </div>
                )}
                {[["Current role", "currentRole"], ["Company", "currentCompany"], ["Location", "location"], ["Seniority", "seniority"]].map(([label, key]) =>
                  activeCandidate[key] ? (
                    <div key={key} className="candidate-modal-row">
                      <span className="candidate-modal-label">{label}</span>
                      <span className="candidate-modal-value">{activeCandidate[key]}</span>
                    </div>
                  ) : null
                )}
                {activeCandidate.experienceYears != null && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Experience</span>
                    <span className="candidate-modal-value">{activeCandidate.experienceYears} years</span>
                  </div>
                )}
              </div>

              {/* Col 2: skills + scores */}
              <div className="candidate-modal-section">
                {activeCandidate.skillsStr && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Skills</span>
                    <span className="candidate-modal-value">{activeCandidate.skillsStr}</span>
                  </div>
                )}
                {activeCandidate.industries?.length > 0 && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Industries</span>
                    <span className="candidate-modal-value">{activeCandidate.industries.join(", ")}</span>
                  </div>
                )}
                {/* Score breakdown */}
                {(activeCandidate.relevanceScore != null || activeCandidate.llmScore != null) && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Score breakdown</span>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                      {[
                        ["Relevance", activeCandidate.relevanceScore],
                        ["LLM score", activeCandidate.llmScore],
                      ].map(([label, val]) => val != null && (
                        <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 10, color: "#a69ad6", width: 70, flexShrink: 0 }}>{label}</span>
                          <div style={{ flex: 1, height: 4, background: "rgba(120,90,255,0.2)", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${val * 100}%`, background: "linear-gradient(90deg,#7b4bff,#ff00ff)", borderRadius: 2 }} />
                          </div>
                          <span style={{ fontSize: 10, color: "#a69ad6", width: 32, textAlign: "right" }}>{(val * 100).toFixed(0)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* LLM insight bars */}
                {activeCandidate.llmInsights && (
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">LLM assessment</span>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                      {[
                        ["Overall fit", activeCandidate.llmInsights.overall_fit],
                        ["Experience", activeCandidate.llmInsights.experience_relevance],
                        ["Skill depth", activeCandidate.llmInsights.skill_depth],
                        ["Achievements", activeCandidate.llmInsights.achievement_quality],
                        ["Trajectory", activeCandidate.llmInsights.career_trajectory],
                      ].map(([label, val]) => (
                        <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 10, color: "#a69ad6", width: 75, flexShrink: 0 }}>{label}</span>
                          <div style={{ flex: 1, height: 4, background: "rgba(120,90,255,0.2)", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${((val ?? 0) * 100)}%`, background: "linear-gradient(90deg,#7b4bff,#ff00ff)", borderRadius: 2, transition: "width 0.5s ease" }} />
                          </div>
                          <span style={{ fontSize: 10, color: "#a69ad6", width: 28, textAlign: "right" }}>{((val ?? 0) * 100).toFixed(0)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Verdict */}
              {activeCandidate.verdict && (
                <div className="candidate-modal-section" style={{ gridColumn: "1/-1" }}>
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Verdict</span>
                    <span className="candidate-modal-value" style={{ fontStyle: "italic", color: "#e6defe" }}>{activeCandidate.verdict}</span>
                  </div>
                </div>
              )}

              {/* Strengths & Concerns */}
              {activeCandidate.strengths?.length > 0 && (
                <div className="candidate-modal-section">
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">✅ Strengths</span>
                    <ul style={{ margin: 0, paddingLeft: 14, color: "#a8f0c0", fontSize: 12, display: "flex", flexDirection: "column", gap: 3 }}>
                      {activeCandidate.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              {activeCandidate.concerns?.length > 0 && (
                <div className="candidate-modal-section">
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">⚠ Concerns</span>
                    <ul style={{ margin: 0, paddingLeft: 14, color: "#ffb3b3", fontSize: 12, display: "flex", flexDirection: "column", gap: 3 }}>
                      {activeCandidate.concerns.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              {/* Best match chunk */}
              {activeCandidate.bestChunkText && (
                <div className="candidate-modal-section" style={{ gridColumn: "1/-1" }}>
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Best matching excerpt</span>
                    <span className="candidate-modal-value" style={{ fontStyle: "italic", color: "#a69ad6", fontSize: 11 }}>&ldquo;{activeCandidate.bestChunkText}&rdquo;</span>
                  </div>
                </div>
              )}

              {/* Match reason */}
              {activeCandidate.reason && (
                <div className="candidate-modal-section" style={{ gridColumn: "1/-1" }}>
                  <div className="candidate-modal-row">
                    <span className="candidate-modal-label">Why this candidate</span>
                    <span className="candidate-modal-value">{activeCandidate.reason}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="candidate-modal-footer">
              <button type="button" className="ghost-button candidate-modal-action" onClick={() => setActiveCandidate(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
