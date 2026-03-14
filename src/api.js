const BASE_URL = import.meta.env.VITE_API_URL ?? "https://cxsearch-backend-c4d5cdbqhygrb4f2.centralindia-01.azurewebsites.net";

export async function extractIntent(query) {
  const response = await fetch(`${BASE_URL}/api/search/intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!response.ok) throw new Error("Failed to extract intent");
  return response.json();
}

export async function executeSearch({ query, intent, top_k = 10, db_engine = "azure_search" }) {
  const response = await fetch(`${BASE_URL}/api/search/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, intent, top_k, db_engine }),
  });
  if (!response.ok) throw new Error("Failed to execute search");
  const data = await response.json();
  return {
    candidates: (data.results ?? []).map(normalizeCandidateFromBackend),
    total: data.total_candidates_evaluated ?? 0,
    latency: data.latency_ms ?? null,
    queryIntent: data.query_intent ?? null,
  };
}

export async function uploadResume({ file, mode = "advanced", db_engine = "azure_search", start_row = 1, end_row = 0, use_llm = true }) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", mode);
  formData.append("db_engine", db_engine);
  formData.append("start_row", String(start_row));
  formData.append("end_row", String(end_row));
  formData.append("use_llm", String(use_llm));
  const response = await fetch(`${BASE_URL}/api/upload`, { method: "POST", body: formData });
  if (!response.ok) throw new Error("Upload failed");
  return response.json();
}

export async function setupVectorStore({ db_engine, credentials = {} }) {
  const response = await fetch(`${BASE_URL}/api/setup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ db_engine, credentials }),
  });
  if (!response.ok) throw new Error("Setup failed");
  return response.json();
}

export function normalizeCandidateFromBackend(r) {
  return {
    id: r.candidate_id ?? String(r.rank),
    name: r.name ?? "Unknown",
    headline: r.headline ?? "",
    currentRole: r.current_role ?? "",
    currentCompany: r.current_company ?? "",
    location: r.location ?? "",
    experienceYears: r.years_of_experience ?? null,
    skills: Array.isArray(r.skills) ? r.skills : [],
    skillsStr: Array.isArray(r.skills) ? r.skills.join(", ") : "",
    seniority: r.seniority_level ?? "",
    industries: Array.isArray(r.industries) ? r.industries : [],
    score: typeof r.final_score === "number" ? parseFloat((r.final_score * 10).toFixed(2)) : null,
    finalScore: r.final_score ?? null,
    relevanceScore: r.score_breakdown?.relevance_score ?? null,
    llmScore: r.score_breakdown?.llm_score ?? null,
    scoreDetail: r.score_breakdown
      ? `Relevance ${((r.score_breakdown.relevance_score ?? 0) * 100).toFixed(0)}% · LLM ${((r.score_breakdown.llm_score ?? 0) * 100).toFixed(0)}%`
      : "",
    bestChunkText: r.score_breakdown?.relevance_details?.best_chunk_text ?? "",
    reason: r.best_match_reason ?? "",
    verdict: r.llm_insights?.verdict ?? "",
    strengths: r.llm_insights?.strengths ?? [],
    concerns: r.llm_insights?.concerns ?? [],
    llmInsights: r.llm_insights ?? null,
    rank: r.rank,
  };
}
