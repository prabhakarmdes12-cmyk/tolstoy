import { useState } from "react";
import type { DemoRetelling, StoryExperience } from "../lib/types";
import { getStory, hasDemoClearance, hasExperienceClearance } from "../lib/content";
import { SceneAudio } from "./SceneAudio";
import { ImaginationStudio, NoticeWonder, PictureSequence } from "./ExperienceExtras";

export function DemoExperience({ demo, experience }: { demo: DemoRetelling; experience?: StoryExperience }) {
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const progress = Math.round(((scene + 1) / demo.scenes.length) * 100);
  const sceneMedia = experience?.scenes.find((item) => item.demoSceneIndex === scene);
  const language = experience?.language || getStory(demo.storyId)?.language || "en";
  const demoCleared = hasDemoClearance(demo);
  const experienceCleared = hasExperienceClearance(experience);

  return (
    <div className="demo">
      <div className={`notice ${demoCleared ? "notice-info" : "notice-warn"} demo-status`}>
        <strong>{demoCleared ? "Adaptation clearance recorded." : "Editorial draft · not publication-cleared."}</strong>{" "}
        {demoCleared ? "Check the story’s current release status and credits." : "This is not a verified translation or an approved children’s edition."}{" "}
        {experience && (experienceCleared ? "Experience clearance is recorded; story release gates still apply." : "AI artwork and synthetic narration are unreviewed drafts.")}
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
              onClick={() => setScene(index)}
              aria-label={`Go to scene ${index + 1}`}
              aria-current={index === scene ? "step" : undefined}
            >{index + 1}</button>
          ))}
        </div>
      )}

      {experience && sceneMedia && (
        <figure className="illustrated-scene">
          <img src={sceneMedia.image.src} alt={sceneMedia.image.alt} loading="eager" decoding="async" />
          <figcaption><span>Scene {scene + 1}</span><span>{experienceCleared ? "Experience art" : "AI-generated draft art"}</span></figcaption>
        </figure>
      )}

      <div className={`scene-card ${experience ? "illustrated-scene-text" : ""}`} aria-live="polite">
        <div className="scene-num">Scene {scene + 1}</div>
        <p className="scene-text" lang={language}>{demo.scenes[scene]}</p>
      </div>

      {experience && sceneMedia && (
        <SceneAudio
          key={scene}
          src={sceneMedia.audio.src}
          transcript={sceneMedia.audio.transcript}
          sceneLabel={`Scene ${scene + 1} narration`}
          language={language}
          narratorLabel={experience.narrator.label}
          narratorNote={experience.narrator.note}
        />
      )}
      <div className="scene-nav">
        <button type="button" className="btn btn-secondary" onClick={() => setScene((current) => Math.max(0, current - 1))} disabled={scene === 0}>Back</button>
        <button type="button" className="btn" onClick={() => setScene((current) => Math.min(demo.scenes.length - 1, current + 1))} disabled={scene === demo.scenes.length - 1}>Next scene</button>
        <span className="counter">{scene + 1} / {demo.scenes.length}</span>
      </div>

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
        <summary>{experienceCleared ? "Experience credits & clearance" : "Draft credits & review status"}</summary>
        {experience && <p>{experience.artCredit}</p>}
        {experience && <p>Narration: {experience.narrator.note}</p>}
        <p>Adaptation review: {demo.reviewedBy || "none recorded"} · Clearance: {demoCleared ? "recorded" : "not recorded"}.</p>
        {experience && <p>Experience review: {experience.reviewedBy || "none recorded"} · Clearance: {experienceCleared ? "recorded" : "not recorded"}.</p>}
      </details>

      <div className="notice demo-lesson"><strong>Story idea:</strong> <span lang={language}>{demo.lesson}</span></div>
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
