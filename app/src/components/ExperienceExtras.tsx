import { useState } from "react";
import type { StoryExperience } from "../lib/types";

export function PictureSequence({ experience }: { experience: StoryExperience }) {
  const [order, setOrder] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "good" | "bad">("idle");
  const pictures = experience.scenes.map((_, index) => (index + 1) % experience.scenes.length);
  const letterForScene = new Map(pictures.map((sceneIndex, position) => [sceneIndex, String.fromCharCode(65 + position)]));
  const complete = order.length === experience.scenes.length;

  function pick(sceneIndex: number) {
    setOrder((current) => current.includes(sceneIndex)
      ? current.filter((item) => item !== sceneIndex)
      : [...current, sceneIndex]);
    setStatus("idle");
  }

  function check() {
    if (!complete) return;
    setStatus(order.every((sceneIndex, position) => sceneIndex === position) ? "good" : "bad");
  }

  function reset() {
    setOrder([]);
    setStatus("idle");
  }

  return (
    <section className="experience-activity" aria-labelledby={`${experience.storyId}-sequence-title`}>
      <span className="eyebrow">Picture detective</span>
      <h3 id={`${experience.storyId}-sequence-title`}>Put the story in order</h3>
      <p>Choose the pictures in story order. Choose a selected picture again to remove it.</p>
      <div className="picture-sequence-grid">
        {pictures.map((sceneIndex, position) => {
          const scene = experience.scenes[sceneIndex];
          const orderPosition = order.indexOf(sceneIndex);
          return (
            <button
              type="button"
              className={`picture-choice ${orderPosition >= 0 ? "selected" : ""}`}
              key={sceneIndex}
              onClick={() => pick(sceneIndex)}
              aria-pressed={orderPosition >= 0}
              aria-label={`Picture ${String.fromCharCode(65 + position)}${orderPosition >= 0 ? `, selected position ${orderPosition + 1}. Activate to remove` : ""}`}
            >
              <img src={scene.image.src} alt={scene.image.alt} loading="lazy" />
              <span className="picture-choice-label">Picture {String.fromCharCode(65 + position)}</span>
              {orderPosition >= 0 && <span className="picture-order" aria-label={`Position ${orderPosition + 1}`}>{orderPosition + 1}</span>}
            </button>
          );
        })}
      </div>
      {order.length > 0 && (
        <p className="small sequence-order" aria-live="polite">
          Your order: {order.map((sceneIndex) => `Picture ${letterForScene.get(sceneIndex)}`).join(" → ")}
        </p>
      )}
      <div className="btn-row">
        <button className="btn" type="button" onClick={check} disabled={!complete}>Check my order</button>
        <button className="btn btn-secondary" type="button" onClick={reset} disabled={!order.length}>Start over</button>
      </div>
      {status === "good" && <div className="feedback good" role="status">That’s the story’s order. Try retelling it in your own words.</div>}
      {status === "bad" && <div className="feedback try" role="status">Not yet. Compare the pictures and try a new order.</div>}
    </section>
  );
}

export function NoticeWonder({ experience }: { experience: StoryExperience }) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [note, setNote] = useState("");
  const prompt = experience.noticePrompts[promptIndex % experience.noticePrompts.length];

  return (
    <section className="card experience-card notice-wonder">
      <span className="eyebrow">Talk about it</span>
      <h3>What do you notice?</h3>
      <blockquote lang={experience.language}>{prompt}</blockquote>
      <button className="btn btn-secondary" type="button" onClick={() => setPromptIndex((current) => (current + 1) % experience.noticePrompts.length)}>
        Next question
      </button>
      <label className="reflection-note">
        <span>Write down an idea (optional)</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="My idea…" />
      </label>
      <p className="small">This note stays in the open page. It is not saved or sent.</p>
    </section>
  );
}

export function ImaginationStudio({ experience }: { experience: StoryExperience }) {
  const [selected, setSelected] = useState<number | null>(null);
  const imagination = experience.imagination;

  return (
    <section className="card experience-card imagination-studio">
      <span className="eyebrow">Imagine another ending</span>
      <h3>What if…?</h3>
      <p className="imagination-prompt" lang={experience.language}>{imagination.prompt}</p>
      <div className="choice-list" role="radiogroup" aria-label="Imagined possibilities">
        {imagination.choices.map((choice, index) => (
          <label className={`choice ${selected === index ? "selected" : ""}`} key={choice.label}>
            <input
              type="radio"
              name={`imagination-${experience.storyId}`}
              checked={selected === index}
              onChange={() => setSelected(index)}
            />
            <span lang={experience.language}>{choice.label}</span>
          </label>
        ))}
      </div>
      {selected !== null && (
        <div className="imagined-result" role="status">
          <strong>Your imagined ending</strong>
          <p lang={experience.language}>{imagination.choices[selected].result}</p>
          <p className="small" lang={experience.language}>{imagination.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
