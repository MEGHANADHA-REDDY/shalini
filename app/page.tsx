"use client";

import { FormEvent, useState } from "react";
import { FactCheckResponse } from "@/lib/schema";

const languages = [
  { value: "auto", label: "Auto detect" },
  { value: "hi", label: "Hindi" },
  { value: "bn", label: "Bengali" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "mr", label: "Marathi" },
  { value: "en", label: "English" },
];

export default function Home() {
  const [claim, setClaim] = useState("");
  const [language, setLanguage] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<FactCheckResponse | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch("/api/fact-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim, language }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Request failed.");
      }

      setResult(data as FactCheckResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        width: "min(820px, 100%)",
        margin: "0 auto",
        padding: "2rem 1rem 3rem",
      }}
    >
      <h1 style={{ fontSize: "1.8rem", marginBottom: "0.5rem" }}>
        Vernacular Fact-Checker MVP
      </h1>
      <p style={{ opacity: 0.8, marginBottom: "1.2rem" }}>
        Enter a claim in your language and get a quick evidence-backed verdict.
      </p>

      <form
        onSubmit={onSubmit}
        style={{
          display: "grid",
          gap: "0.8rem",
          border: "1px solid #303030",
          borderRadius: "10px",
          padding: "1rem",
        }}
      >
        <textarea
          value={claim}
          onChange={(e) => setClaim(e.target.value)}
          placeholder="Type claim here..."
          rows={5}
          required
          style={{
            width: "100%",
            padding: "0.75rem",
            borderRadius: "8px",
            border: "1px solid #444",
            font: "inherit",
          }}
        />
        <label>
          Language:{" "}
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{ marginLeft: "0.3rem", padding: "0.4rem" }}
          >
            {languages.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading || !claim.trim()}
          style={{
            padding: "0.7rem 1rem",
            borderRadius: "8px",
            border: "1px solid #666",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          {loading ? "Checking..." : "Check Fact"}
        </button>
      </form>

      {error ? (
        <p style={{ color: "#ff7272", marginTop: "1rem" }}>{error}</p>
      ) : null}

      {result ? (
        <section
          style={{
            marginTop: "1.2rem",
            border: "1px solid #2f2f2f",
            borderRadius: "10px",
            padding: "1rem",
            display: "grid",
            gap: "0.6rem",
          }}
        >
          <h2 style={{ fontSize: "1.2rem" }}>{result.verdict}</h2>
          <p>
            <strong>Confidence:</strong> {(result.confidence * 100).toFixed(0)}%
          </p>
          <p>
            <strong>Reason:</strong> {result.shortReason}
          </p>
          <p>
            <strong>Localized summary:</strong> {result.translatedSummary}
          </p>
          <details>
            <summary>Normalized English claim</summary>
            <p style={{ marginTop: "0.5rem" }}>{result.normalizedClaimEnglish}</p>
          </details>
          <div>
            <strong>Evidence links:</strong>
            <ul style={{ marginTop: "0.4rem", paddingLeft: "1.1rem" }}>
              {result.sources.map((source) => (
                <li key={source.url} style={{ marginBottom: "0.5rem" }}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title}
                  </a>
                  <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>
                    {source.snippet}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </main>
  );
}
