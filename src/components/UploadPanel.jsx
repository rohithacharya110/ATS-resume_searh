import React, { useState, useRef } from "react";
import { uploadResume } from "../api.js";

const BASE_URL = import.meta.env.VITE_API_URL ?? "https://cxsearch-backend-c4d5cdbqhygrb4f2.centralindia-01.azurewebsites.net";

export function UploadPanel({ dbEngine, onClose }) {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("advanced");
  const [useLlm, setUseLlm] = useState(true);
  const [startRow, setStartRow] = useState(1);
  const [endRow, setEndRow] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState(null); // null | "uploading" | "streaming" | "done" | "error"
  const [statusText, setStatusText] = useState("");
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef();

  function handleFile(f) {
    setFile(f);
    setStatus(null);
    setStatusText("");
    setProgress(0);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  async function handleUpload() {
    if (!file) return;
    setStatus("uploading");
    setStatusText("Uploading file…");
    setProgress(5);

    try {
      await uploadResume({ file, mode, db_engine: dbEngine, start_row: startRow, end_row: endRow, use_llm: useLlm });
      setStatus("streaming");
      setStatusText("Processing… listening for progress");
      listenSSE();
    } catch (e) {
      setStatus("error");
      setStatusText("Upload failed: " + e.message);
    }
  }

  function listenSSE() {
    const source = new EventSource(`${BASE_URL}/api/upload/status`);
    source.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.total > 0) setProgress(Math.max(10, Math.min(99, Math.round((d.current / d.total) * 100))));
      if (d.status) setStatusText(d.status);
      if (d.error) {
        source.close();
        setStatus("error");
        setStatusText("Error: " + d.error);
      } else if (d.done) {
        source.close();
        setStatus("done");
        setProgress(100);
        setStatusText("✅ Ingestion complete!");
      }
    };
    source.onerror = () => {
      source.close();
      setStatus("error");
      setStatusText("Lost connection to progress stream.");
    };
  }

  const isCsv = file?.name?.toLowerCase().endsWith(".csv");

  return (
    <div className="upload-panel">
      <div className="upload-panel-header">
        <span className="upload-panel-title">📄 Upload CSV / Excel</span>
        <button type="button" className="ghost-button" style={{ padding: "4px 10px", fontSize: 12 }} onClick={onClose}>✕ Close</button>
      </div>

      <div className="upload-panel-body">
        {/* Drop zone */}
        <div
          className={`upload-drop-zone ${dragOver ? "upload-drop-zone-over" : ""} ${file ? "upload-drop-zone-filled" : ""}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          {/* Previous accept for PDFs as well:
              <input type="file" ref={fileInputRef} accept=".pdf,.csv" ... />
           */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".csv,.xlsx"
            style={{ display: "none" }}
            onChange={(e) => { if (e.target.files[0]) handleFile(e.target.files[0]); }}
          />
          {file ? (
            <span style={{ color: "#c2b7ff" }}>📎 {file.name} <span style={{ color: "#7b6cae", fontSize: 11 }}>(click to change)</span></span>
          ) : (
            <span style={{ color: "#7b6cae" }}>Drop CSV or Excel here, or click to browse</span>
          )}
        </div>

        {/* Options row */}
        <div className="upload-options-row">
          <div className="upload-option-group">
            <span className="settings-label">Mode</span>
            <div className="settings-toggle-row">
              {["simple", "advanced"].map((m) => (
                <button key={m} type="button"
                  className={`settings-chip ${mode === m ? "settings-chip-active" : ""}`}
                  onClick={() => setMode(m)}>{m}</button>
              ))}
            </div>
          </div>
          <div className="upload-option-group">
            <span className="settings-label">Use LLM</span>
            <div className="settings-toggle-row">
              <button type="button" className={`settings-chip ${useLlm ? "settings-chip-active" : ""}`} onClick={() => setUseLlm(true)}>Yes</button>
              <button type="button" className={`settings-chip ${!useLlm ? "settings-chip-active" : ""}`} onClick={() => setUseLlm(false)}>No</button>
            </div>
          </div>
          {isCsv && (
            <div className="upload-option-group">
              <span className="settings-label">Rows</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input className="upload-row-input" type="number" min="1" value={startRow}
                  onChange={(e) => setStartRow(Number(e.target.value))} placeholder="From" />
                <span style={{ color: "#7b6cae", fontSize: 11 }}>–</span>
                <input className="upload-row-input" type="number" min="0" value={endRow}
                  onChange={(e) => setEndRow(Number(e.target.value))} placeholder="To (0=all)" />
              </div>
            </div>
          )}
          <button
            type="button"
            className="primary-button"
            style={{ marginLeft: "auto", alignSelf: "flex-end", padding: "8px 20px", fontSize: 13 }}
            disabled={!file || status === "uploading" || status === "streaming"}
            onClick={handleUpload}
          >
            {status === "uploading" || status === "streaming" ? "Processing…" : "Upload & Ingest"}
          </button>
        </div>

        {/* Progress */}
        {status && (
          <div className="upload-progress-area">
            <div className="upload-progress-track">
              <div
                className="upload-progress-fill"
                style={{
                  width: `${progress}%`,
                  background: status === "error" ? "rgba(255,69,96,0.8)" : undefined,
                }}
              />
            </div>
            <div className={`upload-status-text ${status === "error" ? "upload-status-error" : status === "done" ? "upload-status-done" : ""}`}>
              {statusText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
