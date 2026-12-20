import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoRetelling, StoryExperience } from "../lib/types";
import { getStory, hasDemoClearance, hasExperienceClearance } from "../lib/content";
import { SceneAudio } from "./SceneAudio";
import { ChevronLeftIcon, ChevronRightIcon } from "./ControlIcons";
import { ImaginationStudio, NoticeWonder, PictureSequence } from "./ExperienceExtras";
import { usePlaybackQueue } from "../lib/playbackQueueContext";

export function DemoExperience({ demo, experience, mode = "listen" }: { demo: DemoRetelling; experience?: StoryExperience; mode?: "listen" | "read" }) {
  const [localScene, setLocalScene] = useState(0);
  const queue = usePlaybackQueue();
  const queueOwnsScene = Boolean(queue && queue.status !== "idle" && queue.storyId === demo.storyId);
  const scene = queue && queueOwnsScene ? Math.min(queue.sceneIndex, demo.scenes.length - 1) : localScene;
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const previousMode = useRef(mode);
  const isRead = mode === "read";
  const progress = Math.round(((scene + 1) / demo.scenes.length) * 100);
  const sceneMedia = experience?.scenes.find((item) => item.demoSceneIndex === scene);
  const language = experience?.language || getStory(demo.storyId)?.language || "en";
  const demoCleared = hasDemoClearance(demo);
  const experienceCleared = hasExperienceClearance(experience);
  const queueSceneKey = queue && queueOwnsScene ? `${demo.storyId}:${scene}` : "";
  const [previousQueueSceneKey, setPreviousQueueSceneKey] = useState("");
  if (previousQueueSceneKey !== queueSceneKey) {
    setPreviousQueueSceneKey(queueSceneKey);
    if (queueSceneKey) setLocalScene(scene);
  }

  const scrollToScene = useCallback((index: number) => {
    const element = pageRefs.current[index];
    if (!element || typeof element.scrollIntoView !== "function") return;
    const reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, []);

  const scheduleScroll = useCallback((index: number) => {
    if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => scrollToScene(index));
    else scrollToScene(index);
  }, [scrollToScene]);

  const goToScene = useCallback((index: number, scroll = false) => {
    const next = Math.max(0, Math.min(index, demo.scenes.length - 1));
    setLocalScene(next);
    if (queueOwnsScene && queue) queue.selectScene(demo.storyId, next);
    if (scroll && isRead) scheduleScroll(next);
  }, [demo.scenes.length, demo.storyId, isRead, queue, queueOwnsScene, scheduleScroll]);

  // Mode changes are presentation-only. In particular, do not reset scene or
  // remount SceneAudio: its currentTime and playback rate are story position.
  useEffect(() => {
    if (previousMode.current !== mode && isRead) scheduleScroll(scene);
    previousMode.current = mode;
  }, [mode, isRead, scene, scheduleScroll]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, select, textarea, button, a, summary, [contenteditable='true']")) return;
      if (event.key === "PageDown" || event.key === "]") {
        event.preventDefault();
        goToScene(scene + 1, isRead);
      } else if (event.key === "PageUp" || event.key === "[") {
        event.preventDefault();
        goToScene(scene - 1, isRead);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scene, isRead, goToScene]);

  const sceneFigure = (index: number, eager = false) => {
    const media = experience?.scenes.find((item) => item.demoSceneIndex === index);
    if (!experience || !media) return null;
    return (
      <figure className="illustrated-scene">
        <img src={media.image.src} alt={media.image.alt} loading={eager ? "eager" : "lazy"} decoding="async" />
        <figcaption><span>Scene {index + 1}</span><span>{experienceCleared ? "Experience art" : "Draft art"}</span></figcaption>
      </figure>
    );
  };

  const sceneText = (index: number) => (
    <div className={`scene-card ${experience ? "illustrated-scene-text" : ""}`} aria-live={isRead ? undefined : "polite"}>
      <div className="scene-num">Scene {index + 1}</div>
      <p className="scene-text" lang={language}>{demo.scenes[index]}</p>
    </div>
  );

  return (
    <div className={`demo ${mode}-mode`} data-mode={mode} data-scene={scene + 1}>
      {experience && (
        <div className="scene-backdrops" aria-hidden="true">
          {experience.scenes.map((media, index) => (
            <div
              key={media.image.src}
              className={`scene-backdrop${index === scene ? " active" : ""}`}
              style={{ backgroundImage: `url("${media.image.src}")` }}
            />
          ))}
        </div>
      )}
      <div className="demo-content">
        <div className={`demo-status ${demoCleared ? "is-cleared" : "is-draft"}`}>
          <strong>{demoCleared ? "Adaptation preview" : "Draft adaptation"}</strong>
          {experience && !experienceCleared && <span>Draft art · synthetic narration</span>}
        </div>

        <div className="progress-bar" role="progressbar" aria-label="Scene progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
        <p className="small scene-count">Scene {scene + 1} of {demo.scenes.length}</p>

        {experience && (
          <div className="scene-dots" role="group" aria-label="Choose a scene">
            {demo.scenes.map((_, index) => (
              <button
                type="button"
                key={index}
                className={index === scene ? "active" : ""}
                onClick={() => goToScene(index, isRead)}
                aria-label={`Go to scene ${index + 1}`}
                aria-current={index === scene ? "step" : undefined}
              >{index + 1}</button>
            ))}
          </div>
        )}

        {isRead ? (
          <div className="book-pages" aria-label="Illustrated story pages">
            {demo.scenes.map((_, index) => (
              <article
                key={index}
                ref={(element) => { pageRefs.current[index] = element; }}
                className={`book-page${index === scene ? " active" : ""}`}
                aria-label={`Scene ${index + 1} page`}
                aria-current={index === scene ? "step" : undefined}
                data-testid={`book-page-${index}`}
              >
                <div className="book-page-number">Page {index + 1} · Scene {index + 1}</div>
                {sceneFigure(index)}
                {sceneText(index)}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => goToScene(index, true)} aria-label={`Listen from scene ${index + 1}`}>
                  {index === scene ? "Current listening scene" : `Listen from scene ${index + 1}`}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="listen-scene" key="listen-scene">
            {sceneFigure(scene, true)}
            {sceneText(scene)}
          </div>
        )}

        {experience && sceneMedia && (
          <SceneAudio
            key={scene}
            src={sceneMedia.audio.src}
            transcript={sceneMedia.audio.transcript}
            sceneLabel={`Scene ${scene + 1} narration`}
            language={language}
            narratorLabel={experience.narrator.label}
            narratorNote={experience.narrator.note}
            followAlong={mode === "listen"}
            storyId={demo.storyId}
            sceneIndex={scene}
          />
        )}
        <div className="scene-nav" role="group" aria-label="Scene navigation">
          <button type="button" className="btn btn-secondary" onClick={() => goToScene(scene - 1, isRead)} disabled={scene === 0}><ChevronLeftIcon />Back</button>
          <button type="button" className="btn" onClick={() => goToScene(scene + 1, isRead)} disabled={scene === demo.scenes.length - 1}>Next scene<ChevronRightIcon /></button>
          <span className="counter">{scene + 1} / {demo.scenes.length}</span>
        </div>
        <details className="small scene-keyboard-help">
          <summary>Keyboard shortcuts</summary>
          <p><kbd>Space</kbd> / <kbd>K</kbd> play or pause · <kbd>R</kbd> replay · <kbd>PageUp</kbd> / <kbd>PageDown</kbd> or <kbd>[</kbd> / <kbd>]</kbd> to step scenes · <kbd>M</kbd> switch mode.</p>
        </details>

        <div className="demo-extras">
          <div className="card demo-question">
            <h3>Check your understanding</h3>
            <p className="question-text" lang={language}>{demo.question}</p>
            <div className="choice-list" role="radiogroup" aria-label="Answer choices">
              {demo.choices.map((choice, index) => {
                let className = "choice";
                if (selected === index) className += " selected";
                if (answered && index === demo.correct) className += " correct";
                if (answered && selected === index && index !== demo.correct) className += " incorrect";
                return (
                  <label key={index} className={className}>
                    <input type="radio" name={`question-${demo.storyId}`} checked={selected === index} onChange={() => { setSelected(index); setAnswered(false); }} />
                    <span lang={language}>{choice}</span>
                  </label>
                );
              })}
            </div>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => setAnswered(true)} disabled={selected === null}>Check answer</button>
              {answered && <button type="button" className="btn btn-secondary" onClick={() => { setSelected(null); setAnswered(false); }}>Try again</button>}
            </div>
            {answered && selected === demo.correct && <div className="feedback good" role="status">That’s right. <span lang={language}>{demo.lesson}</span></div>}
            {answered && selected !== null && selected !== demo.correct && <div className="feedback try" role="status">Not yet. Look at the scene again and try another answer.</div>}
          </div>

          <div className="card demo-activity">
            <h3>Try it</h3>
            <Activity demo={demo} language={language} />
          </div>

          {experience && (
            <>
              <div className="card experience-sequence-card">
                <PictureSequence experience={experience} />
              </div>
              <div className="experience-extras-grid">
                <NoticeWonder experience={experience} />
                <ImaginationStudio experience={experience} />
              </div>
            </>
          )}

          <details className="notice prototype-credit">
            <summary>Credits &amp; details</summary>
            {!demoCleared && <p>This adaptation is an editorial draft, not a verified translation or an approved children’s edition.</p>}
            {experience && !experienceCleared && <p>Artwork and synthetic narration are unreviewed drafts.</p>}
            {experience && <p>{experience.artCredit}</p>}
            {experience && <p>Narration: {experience.narrator.note}</p>}
            <p>Adaptation review: {demo.reviewedBy || "none recorded"} · Clearance: {demoCleared ? "recorded" : "not recorded"}.</p>
            {experience && <p>Experience review: {experience.reviewedBy || "none recorded"} · Clearance: {experienceCleared ? "recorded" : "not recorded"}.</p>}
          </details>

          <div className="notice demo-lesson"><strong>Story idea:</strong> <span lang={language}>{demo.lesson}</span></div>
        </div>
      </div>
    </div>
  );
}

function Activity({ demo, language }: { demo: DemoRetelling; language: string }) {
  if (demo.activity === "drop_pebbles") return <PebbleActivity language={language} />;
  if (demo.activity === "free_the_lion") return <FreeLionActivity language={language} />;
  if (demo.activity === "sequence_the_race") return <SequenceRaceActivity language={language} />;
  return <p className="small">Activity type “{demo.activity}” is not implemented yet.</p>;
}

function PebbleActivity({ language }: { language: string }) {
  const [pebbles, setPebbles] = useState(0);
  const needed = 7;
  const level = Math.min(100, Math.round((pebbles / needed) * 100));
  const done = pebbles >= needed;
  const hindi = language === "hi";
  return (
    <div>
      <p>{hindi ? "घड़े में एक-एक कंकड़ डालो और देखो पानी कैसे ऊपर आता है।" : "Drop pebbles into the pot and watch the water rise."}</p>
      <div className="pebble-activity" style={{ maxWidth: 260, margin: "16px 0" }}>
        <div className="pebble-pot" style={{ border: "2px solid #8B7355", borderRadius: "0 0 24px 24px", height: 180, position: "relative", background: "#F7F1E6", overflow: "hidden" }}>
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${20 + level * 0.7}%`, background: "linear-gradient(180deg,#8FC5D8,#5A9DB5)", transition: "height .3s ease" }} aria-hidden="true" />
          <div style={{ position: "absolute", bottom: 8, left: 0, right: 0, display: "flex", flexWrap: "wrap", gap: 4, justifyContent: "center", padding: "0 10px" }} aria-hidden="true">
            {Array.from({ length: pebbles }).map((_, index) => <span key={index} style={{ width: 14, height: 12, background: "#8A7A68", borderRadius: "50%" }} />)}
          </div>
          {done && <div style={{ position: "absolute", top: 12, left: 0, right: 0, textAlign: "center", fontWeight: 700, color: "#2F5D50" }}>{hindi ? "कौवा अब पानी पी सकता है!" : "The crow can drink!"}</div>}
        </div>
      </div>
      <p className="small" aria-live="polite">{hindi ? `कंकड़: ${pebbles} / ${needed} · पानी: ${level}%` : `Pebbles: ${pebbles} / ${needed} · Water: ${level}%`}</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => setPebbles((current) => Math.min(needed, current + 1))} disabled={done}>{hindi ? "कंकड़ डालो" : "Drop a pebble"}</button>
        <button type="button" className="btn btn-secondary" onClick={() => setPebbles(0)}>{hindi ? "फिर से शुरू" : "Start over"}</button>
      </div>
      {done && <div className="feedback good" role="status">{hindi ? "हर छोटे प्रयास से पानी ऊपर आया।" : "Each small step raised the water."}</div>}
    </div>
  );
}

function FreeLionActivity({ language }: { language: string }) {
  const hindi = language === "hi";
  const steps = hindi ? [
    { id: "find", label: "शेर जाल में फँस गया।" },
    { id: "gnaw", label: "चूहा रस्सियाँ कुतरता है।" },
    { id: "free", label: "शेर आज़ाद हो गया।" },
  ] : [
    { id: "find", label: "The lion is caught in the net." },
    { id: "gnaw", label: "The mouse gnaws the ropes." },
    { id: "free", label: "The lion is free." },
  ];
  const [order, setOrder] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "good" | "bad">("idle");
  const done = status === "good";
  function pick(id: string) {
    if (done || order.includes(id)) return;
    const next = [...order, id];
    setOrder(next);
    if (next.length === steps.length) setStatus(next.every((value, index) => value === steps[index].id) ? "good" : "bad");
  }
  return (
    <div>
      <p>{hindi ? "घटनाओं को सही क्रम में लगाओ।" : "Put the events in story order."}</p>
      <div className="choice-list">
        {steps.map((step) => {
          const position = order.indexOf(step.id);
          return (
            <button type="button" key={step.id} className={`choice${position > -1 ? " selected" : ""}`} onClick={() => pick(step.id)} disabled={done}>
              <span style={{ minWidth: 28, fontWeight: 700, color: "var(--forest)" }}>{position > -1 ? position + 1 : "•"}</span>
              <span lang={language}>{step.label}</span>
            </button>
          );
        })}
      </div>
      <div className="btn-row"><button type="button" className="btn btn-secondary" onClick={() => { setOrder([]); setStatus("idle"); }}>{hindi ? "फिर से शुरू" : "Reset"}</button></div>
      {status === "good" && <div className="feedback good" role="status">{hindi ? "सही क्रम! छोटे चूहे ने बड़ी मदद की।" : "That’s the order. A small friend helped in a big way."}</div>}
      {status === "bad" && <div className="feedback try" role="status">{hindi ? "क्रम गड़बड़ है। फिर से शुरू करके कोशिश करो।" : "That order is mixed up. Reset and try again."}</div>}
    </div>
  );
}

function SequenceRaceActivity({ language }: { language: string }) {
  const hindi = language === "hi";
  const steps = hindi ? [
    { id: "start", label: "खरगोश तेज दौड़ता है और आराम करने रुकता है।" },
    { id: "steady", label: "कछुआ धीरे-धीरे चलता रहता है।" },
    { id: "finish", label: "कछुआ मंज़िल तक पहुँच जाता है।" },
  ] : [
    { id: "start", label: "The hare runs ahead and stops to rest." },
    { id: "steady", label: "The tortoise keeps walking." },
    { id: "finish", label: "The tortoise reaches the finish." },
  ];
  const [order, setOrder] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "good" | "bad">("idle");
  const done = status === "good";
  function pick(id: string) {
    if (done || order.includes(id)) return;
    const next = [...order, id];
    setOrder(next);
    if (next.length === steps.length) setStatus(next.every((value, index) => value === steps[index].id) ? "good" : "bad");
  }
  return (
    <div>
      <p>{hindi ? "दौड़ की घटनाओं को पहले, फिर, और अंत के क्रम में लगाओ।" : "Put the race in order: first, next, and last."}</p>
      <div className="choice-list">
        {steps.map((step) => {
          const position = order.indexOf(step.id);
          return (
            <button type="button" key={step.id} className={`choice${position > -1 ? " selected" : ""}`} onClick={() => pick(step.id)} disabled={done}>
              <span style={{ minWidth: 28, fontWeight: 700, color: "var(--forest)" }}>{position > -1 ? position + 1 : "•"}</span>
              <span lang={language}>{step.label}</span>
            </button>
          );
        })}
      </div>
      <div className="btn-row"><button type="button" className="btn btn-secondary" onClick={() => { setOrder([]); setStatus("idle"); }}>{hindi ? "फिर से शुरू" : "Reset"}</button></div>
      {status === "good" && <div className="feedback good" role="status">{hindi ? "सही क्रम! लगातार चलना रंग लाया।" : "That’s the order. Steady progress won the race."}</div>}
      {status === "bad" && <div className="feedback try" role="status">{hindi ? "अभी नहीं। क्रम बदलकर फिर कोशिश करो।" : "Not yet. Try a different order."}</div>}
    </div>
  );
}
