import React, { useState } from "react";

export function CandidateCard({ candidate, onOpenDetails }) {
  const [isShortlisted, setIsShortlisted] = useState(false);
  const { name, avatarUrl, skillsStr, experienceYears, location, score, scoreDetail, reason, currentRole, currentCompany, seniority } = candidate;

  const initials = name && typeof name === "string"
    ? name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")
    : "?";

  return (
    <article className={`candidate-card${isShortlisted ? " candidate-card-shortlisted" : ""}`}>
      <div className="candidate-main">
        <div className="candidate-avatar-wrapper">
          {avatarUrl
            ? <img src={avatarUrl} alt={name} className="candidate-avatar-image" />
            : <div className="candidate-avatar-fallback">{initials}</div>}
        </div>
        <div className="candidate-info">
          <h3 className="candidate-name">
            {name}
            {isShortlisted && <span className="candidate-shortlist-badge">Shortlisted</span>}
          </h3>
          {(currentRole || currentCompany) && (
            <div className="candidate-skills">{currentRole}{currentRole && currentCompany ? " @ " : ""}{currentCompany}</div>
          )}
          {skillsStr && <div className="candidate-skills" style={{ color: "#b8b0ff" }}>{skillsStr}</div>}
          <div className="candidate-meta">
            {typeof experienceYears === "number" && <span>⏱ {experienceYears} yrs</span>}
            {location && <span>📍 {location}</span>}
            {seniority && <span>🎯 {seniority}</span>}
          </div>
          {scoreDetail && (
            <div style={{ fontSize: 11, color: "#7b6cae", marginTop: 2 }}>{scoreDetail}</div>
          )}
          {reason && (
            <div className="candidate-reason">
              <span className="reason-label">Match: </span>
              {reason.length > 110 ? reason.slice(0, 110) + "…" : reason}
            </div>
          )}
        </div>
      </div>
      <div className="candidate-card-actions">
        <button type="button" className="ghost-button candidate-view-details-btn"
          onClick={(e) => { e.stopPropagation(); onOpenDetails?.(); }}>
          View
        </button>
        {typeof score === "number" && (
          <div className="candidate-score-pill">{score.toFixed(1).replace(/\.0$/, "")}</div>
        )}
      </div>
    </article>
  );
}
