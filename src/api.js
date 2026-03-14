const BASE_URL =
  import.meta.env.VITE_API_URL ||
  "https://cxsearch-backend-c4d5cdbqhygrb4f2.centralindia-01.azurewebsites.net";

const API_BASE = BASE_URL.replace(/\/$/, "");

// ─── Intent builder (client-side, no backend call needed) ────────────────────
// Mirrors your friend's working approach — correct field names for /api/search/execute
export function buildIntentFromQuery(messageText) {
  const text = String(messageText || "").trim();
  let roleTitle = text;
  let location = "";
  let minExperience = "";
  let maxExperience = "";
  let skills = "";

  // Location
  const locationMatch =
    text.match(/\b(?:in|at|from|based in|located in)\s+([^,.\d]+?)(?:\s+with|\s+having|\s+\d|\s*$|,|\.)/i) ||
    text.match(/\b(remote|hybrid|onsite)\b/i) ||
    text.match(/\b(bangalore|mumbai|delhi|chennai|hyderabad|pune|kolkata|noida|gurgaon|india)\b/i);
  if (locationMatch) {
    location = (locationMatch[1] || locationMatch[0] || "").trim();
    roleTitle = roleTitle
      .replace(/\s*(?:in|at|from|based in|located in)\s+[^,.\d]+/gi, " ")
      .replace(/\s*(remote|hybrid|onsite)\b/gi, " ")
      .trim();
  }

  // Experience
  const expRange = text.match(/(\d+)\s*[-–to]\s*(\d+)\s*(?:years?|yoe)?/i);
  const expMin = text.match(/(?:min(?:imum)?\s*)?(\d+)\s*[+]?\s*(?:years?|yoe|yrs)/i);
  const expSingle = text.match(/\b(\d+)\s*[+]?\s*(?:years?|yoe|yrs)\s*(?:experience)?/i);
  if (expRange) {
    minExperience = String(expRange[1]);
    maxExperience = String(expRange[2]);
  } else if (expMin) {
    minExperience = String(expMin[1]);
  } else if (expSingle) {
    minExperience = String(expSingle[1]);
  }
  if (minExperience || maxExperience) {
    roleTitle = roleTitle
      .replace(/\d+\s*[-–to]?\s*\d*\s*(?:years?|yoe|yrs)?/gi, " ")
      .replace(/\bmin(?:imum)?\s*\d+/gi, " ")
      .trim();
  }

  // Skills
  const skillsLabel = text.match(/(?:skills?|tech)\s*[:\-]\s*([^.]+)/i);
  const skillsKeywords = text.match(
    /\b(react|node\.?js|python|java|javascript|angular|vue|aws|docker|sql|typescript|redux|express|django|flask|fastapi|kubernetes|git|mongodb|postgres|redis|tensorflow|pytorch)\b/gi
  );
  if (skillsLabel) {
    skills = skillsLabel[1].trim();
  } else if (skillsKeywords) {
    skills = [...new Set(skillsKeywords.map((s) => s.toLowerCase()))].join(", ");
  }

  roleTitle = roleTitle.replace(/\s+,?\s*$/g, "").replace(/\s{2,}/g, " ").trim() || text;

  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    originalQuery: messageText,
    roleTitle: roleTitle || messageText,
    location,
    minExperience,
    maxExperience,
    skills,
    preferredSkills: "",
    industries: "",
    seniority: "",
  };
}

// ─── Convert UI intent → backend payload (correct field names) ───────────────
function intentToPayload(uiIntent, { top_k = 10, db_engine = "azure_search" } = {}) {
  const originalQuery = String(uiIntent.originalQuery ?? "").trim();
  const roleTitle = String(uiIntent.roleTitle ?? "").trim();
  const query = originalQuery || roleTitle || " ";

  const intent = {
    query,
    role_title: roleTitle || originalQuery,
    original_query: originalQuery,
    location: String(uiIntent.location ?? "").trim() || null,
    min_experience: String(uiIntent.minExperience ?? "").trim() || null,
    max_experience: String(uiIntent.maxExperience ?? "").trim() || null,
    skills: uiIntent.skills
      ? uiIntent.skills.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
    preferred_skills: uiIntent.preferredSkills
      ? uiIntent.preferredSkills.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
    industries: uiIntent.industries
      ? uiIntent.industries.split(",").map((s) => s.trim()).filter(Boolean)
      : [],
    seniority: String(uiIntent.seniority ?? "").trim() || null,
  };

  const body = { query, intent, top_k, db_engine };
  console.log("[executeSearch] request payload:", JSON.stringify(body, null, 2));
  return body;
}

// ─── POST /api/search/execute ─────────────────────────────────────────────────
export async function executeSearch({ query, intent, top_k = 10, db_engine = "azure_search" }) {
  // intent may be a UI intent object (from smart/manual mode) or already backend-shaped
  let body;
  if (intent && "originalQuery" in intent) {
    // UI shape — convert to correct backend field names
    body = intentToPayload(intent, { top_k, db_engine });
  } else if (intent && ("role_title" in intent || "query" in intent)) {
    // Already backend-shaped
    body = { query, intent, top_k, db_engine };
  } else {
    // Fallback — build from raw query string
    body = intentToPayload(buildIntentFromQuery(query ?? ""), { top_k, db_engine });
  }

  const res = await fetch(`${API_BASE}/api/search/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = `Search failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) {
        const parts = Array.isArray(err.detail)
          ? err.detail.map((d) => d.msg || JSON.stringify(d))
          : [err.detail];
        message += ": " + parts.join(", ");
      } else if (err?.message) {
        message += ": " + err.message;
      }
    } catch (_) {
      const text = await res.text().catch(() => "");
      if (text) message += ": " + text.slice(0, 200);
    }
    throw new Error(message);
  }

  const data = await res.json();
  console.log("[executeSearch] raw response:", JSON.stringify(data, null, 2));

  // Handle multiple response shapes across engines
  let rawList = [];
  if (Array.isArray(data)) {
    rawList = data;
  } else if (Array.isArray(data.results)) {
    rawList = data.results;
  } else if (Array.isArray(data.candidates)) {
    rawList = data.candidates;
  } else if (Array.isArray(data.data)) {
    rawList = data.data;
  } else if (Array.isArray(data.hits)) {
    rawList = data.hits;
  } else {
    const firstArrayKey = Object.keys(data).find((k) => Array.isArray(data[k]));
    if (firstArrayKey) {
      console.warn(`[executeSearch] falling back to key '${firstArrayKey}'`);
      rawList = data[firstArrayKey];
    }
  }

  return {
    candidates: rawList.map((r, idx) => normalizeCandidateFromBackend(r, idx)),
    total: data.total_candidates_evaluated ?? data.total ?? rawList.length,
    latency: data.latency_ms ?? data.latency ?? null,
    queryIntent: data.query_intent ?? null,
  };
}

// ─── Upload resume ────────────────────────────────────────────────────────────
export async function uploadResume({ file, mode = "advanced", db_engine = "azure_search", start_row = 1, end_row = 0, use_llm = true }) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", mode);
  formData.append("db_engine", db_engine);
  formData.append("start_row", String(start_row));
  formData.append("end_row", String(end_row));
  formData.append("use_llm", String(use_llm));
  const res = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: formData });
  if (!res.ok) throw new Error("Upload failed");
  return res.json();
}

// ─── Setup vector store ───────────────────────────────────────────────────────
export async function setupVectorStore({ db_engine, credentials = {} }) {
  const res = await fetch(`${API_BASE}/api/setup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ db_engine, credentials }),
  });
  if (!res.ok) throw new Error("Setup failed");
  return res.json();
}

// ─── Normalize backend candidate → UI shape ───────────────────────────────────
export function normalizeCandidateFromBackend(r, idx = 0) {
  const rank = r.rank ?? idx;
  return {
    id: r.candidate_id ?? r.id ?? String(rank),
    name: r.name ?? "Unknown",
    headline: r.headline ?? "",
    currentRole: r.current_role ?? r.currentRole ?? "",
    currentCompany: r.current_company ?? r.currentCompany ?? "",
    location: r.location ?? "",
    experienceYears: r.years_of_experience ?? r.experience_years ?? r.experienceYears ?? null,
    skills: Array.isArray(r.skills) ? r.skills : [],
    skillsStr: Array.isArray(r.skills) ? r.skills.join(", ") : (typeof r.skills === "string" ? r.skills : ""),
    seniority: r.seniority_level ?? r.seniority ?? "",
    industries: Array.isArray(r.industries) ? r.industries : [],
    score: typeof r.final_score === "number" ? parseFloat((r.final_score * 10).toFixed(2)) : null,
    finalScore: r.final_score ?? null,
    relevanceScore: r.score_breakdown?.relevance_score ?? r.relevance_score ?? null,
    llmScore: r.score_breakdown?.llm_score ?? r.llm_score ?? null,
    scoreDetail: r.score_breakdown
      ? `Relevance ${((r.score_breakdown.relevance_score ?? 0) * 100).toFixed(0)}% · LLM ${((r.score_breakdown.llm_score ?? 0) * 100).toFixed(0)}%`
      : "",
    bestChunkText: r.score_breakdown?.relevance_details?.best_chunk_text ?? r.best_chunk_text ?? "",
    reason: r.best_match_reason ?? r.reason ?? "",
    verdict: r.llm_insights?.verdict ?? r.verdict ?? "",
    strengths: r.llm_insights?.strengths ?? r.strengths ?? [],
    concerns: r.llm_insights?.concerns ?? r.concerns ?? [],
    llmInsights: r.llm_insights ?? null,
    rank,
  };
}