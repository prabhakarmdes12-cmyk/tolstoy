import { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { stories, THEMES, COLLECTIONS, LANGUAGES, getDemo, getDisplayText, languageLabel, storyLength, SHORT_STORY_MAX_MINUTES } from "../lib/content";
import { StoryCard } from "../components/StoryCard";

export function Stories() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [lang, setLang] = useState(params.get("lang") || "all");
  const [collection, setCollection] = useState(params.get("collection") || "all");
  const [theme, setTheme] = useState(params.get("theme") || "all");
  const [demoOnly, setDemoOnly] = useState(params.get("demo") === "1");
  const [len, setLen] = useState(params.get("len") || "all");

  useEffect(() => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (lang !== "all") next.set("lang", lang);
    if (collection !== "all") next.set("collection", collection);
    if (theme !== "all") next.set("theme", theme);
    if (demoOnly) next.set("demo", "1");
    if (len !== "all") next.set("len", len);
    setParams(next, { replace: true });
  }, [q, lang, collection, theme, demoOnly, len, setParams]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return stories.filter(s => {
      if (demoOnly && !getDemo(s.id)) return false;
      if (lang !== "all" && s.language !== lang) return false;
      if (collection !== "all" && s.collection !== collection) return false;
      if (theme !== "all" && s.theme !== theme) return false;
      if (len !== "all" && storyLength(s) !== len) return false;
      if (n) {
        const hay = `${s.id} ${s.title.display} ${s.theme} ${s.author} ${s.collection} ${s.region || ""} ${s.tradition || ""} ${getDisplayText(s)}`.toLowerCase();
        if (!hay.includes(n)) return false;
      }
      return true;
    });
  }, [q, lang, collection, theme, demoOnly, len]);

  return (
    <section className="section catalog-page">
      <div className="shell">
        <header className="catalog-hero">
          <span className="eyebrow">The collection</span>
          <h1>Find your next story.</h1>
          <p>Read, listen, and follow your curiosity.</p>
        </header>

        <div className="catalog-search" role="search" aria-label="Filter stories">
          <div className="field search-field">
            <label htmlFor="q">Search stories</label>
            <input id="q" value={q} onChange={e => setQ(e.target.value)} placeholder="Title, theme, or a few words…" />
          </div>
          <details className="catalog-filters">
            <summary>Filters</summary>
            <div className="toolbar">
              <div className="field">
                <label htmlFor="collection">Collection</label>
                <select id="collection" value={collection} onChange={e => setCollection(e.target.value)}>
                  <option value="all">All collections</option>
                  {COLLECTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="lang">Language</label>
                <select id="lang" value={lang} onChange={e => setLang(e.target.value)}>
                  <option value="all">All languages</option>
                  {LANGUAGES.map(language => <option key={language} value={language}>{languageLabel(language)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="theme">Theme</label>
                <select id="theme" value={theme} onChange={e => setTheme(e.target.value)}>
                  <option value="all">All themes</option>
                  {THEMES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="demo">Show</label>
                <select id="demo" value={demoOnly ? "demo" : "all"} onChange={e => setDemoOnly(e.target.value === "demo")}>
                  <option value="all">All stories</option>
                  <option value="demo">Illustrated only</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="len">Length</label>
                <select id="len" value={len} onChange={e => setLen(e.target.value)}>
                  <option value="all">Any length</option>
                  <option value="short">Short · up to {SHORT_STORY_MAX_MINUTES} min</option>
                  <option value="long">Long · {SHORT_STORY_MAX_MINUTES + 1}+ min</option>
                </select>
              </div>
            </div>
          </details>
        </div>

        <div className="results-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "story" : "stories"}</div>

        {filtered.length === 0 ? (
          <div className="empty">No stories match these filters. Try another search or clear a filter.</div>
        ) : (
          <div className="story-list">
            {filtered.map(s => <StoryCard key={s.id} story={s} />)}
          </div>
        )}
      </div>
    </section>
  );
}
