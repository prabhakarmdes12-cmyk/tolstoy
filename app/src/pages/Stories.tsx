import { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { stories, stats, THEMES, COLLECTIONS, LANGUAGES, getDemo, getDisplayText, languageLabel } from "../lib/content";
import { StoryCard } from "../components/StoryCard";

export function Stories() {
  const current = stats();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [lang, setLang] = useState(params.get("lang") || "all");
  const [collection, setCollection] = useState(params.get("collection") || "all");
  const [theme, setTheme] = useState(params.get("theme") || "all");
  const [demoOnly, setDemoOnly] = useState(params.get("demo") === "1");

  useEffect(() => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (lang !== "all") next.set("lang", lang);
    if (collection !== "all") next.set("collection", collection);
    if (theme !== "all") next.set("theme", theme);
    if (demoOnly) next.set("demo", "1");
    setParams(next, { replace: true });
  }, [q, lang, collection, theme, demoOnly, setParams]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return stories.filter(s => {
      if (demoOnly && !getDemo(s.id)) return false;
      if (lang !== "all" && s.language !== lang) return false;
      if (collection !== "all" && s.collection !== collection) return false;
      if (theme !== "all" && s.theme !== theme) return false;
      if (n) {
        const hay = `${s.id} ${s.title.display} ${s.theme} ${s.author} ${s.collection} ${s.region || ""} ${s.tradition || ""} ${getDisplayText(s)}`.toLowerCase();
        if (!hay.includes(n)) return false;
      }
      return true;
    });
  }, [q, lang, collection, theme, demoOnly]);

  return (
    <section className="section">
      <div className="shell">
        <div className="section-head">
          <div>
            <span className="eyebrow">The collection</span>
            <h1 className="story-title">Stories</h1>
            <p>Explore {stories.length} records from the Tolstoy, Averenkov, world-fable, and provisional world-story collections. Search titles, themes, regions, or preserved text; each record keeps its source and review status attached. New global candidates are not editorially finalized or publication-ready.</p>
            <p className="small">{current.approved} editorially approved · {current.rightsCleared} rights-cleared · {current.published} published</p>
          </div>
        </div>

        <div className="toolbar" role="search" aria-label="Filter stories">
          <div className="field" style={{flex:2}}>
            <label htmlFor="q">Search</label>
            <input id="q" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search title, theme, or words…" />
          </div>
          <div className="field">
            <label htmlFor="collection">Collection</label>
            <select id="collection" value={collection} onChange={e=>setCollection(e.target.value)}>
              <option value="all">All collections</option>
              {COLLECTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="lang">Language</label>
            <select id="lang" value={lang} onChange={e=>setLang(e.target.value)}>
              <option value="all">All languages</option>
              {LANGUAGES.map(language => <option key={language} value={language}>{languageLabel(language)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="theme">Theme</label>
            <select id="theme" value={theme} onChange={e=>setTheme(e.target.value)}>
              <option value="all">All themes</option>
              {THEMES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field" style={{minWidth:160, flex:"0 0 auto"}}>
            <label htmlFor="demo">Show</label>
            <select id="demo" value={demoOnly?"demo":"all"} onChange={e=>setDemoOnly(e.target.value==="demo")}>
              <option value="all">All stories</option>
              <option value="demo">Demo adaptations</option>
            </select>
          </div>
        </div>

        <div className="results-count" aria-live="polite">{filtered.length} {filtered.length===1?"story":"stories"}</div>

        {filtered.length === 0 ? (
          <div className="empty">No stories match these filters. Try clearing the search or choosing a different theme.</div>
        ) : (
          <div className="story-list">
            {filtered.map(s => <StoryCard key={s.id} story={s} />)}
          </div>
        )}
      </div>
    </section>
  );
}
