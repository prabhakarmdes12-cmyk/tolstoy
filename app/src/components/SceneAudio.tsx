import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  announceSceneAudioStart,
  DEVICE_SPEECH_START_EVENT,
  INTRO_MUSIC_START_EVENT,
} from "../lib/audioEvents";
import { useIntroMusic } from "../lib/introMusicContext";
import { hasKeyboardModifier, isInteractiveTarget } from "../lib/keyboard";
import { splitNarrationText } from "../lib/narrationText";
import type { NarrationChunk } from "../lib/narrationText";
import { estimateFollowAlong } from "../lib/followAlong";
import type { FollowAlongPosition } from "../lib/followAlong";

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function FollowAlongText({ chunks, position, language }: { chunks: NarrationChunk[]; position: FollowAlongPosition; language: string }) {
  return (
    <div className="follow-along-text" lang={language} aria-live="off" data-testid="scene-follow-along-text">
      {chunks.map((chunk, chunkIndex) => {
        const parts = chunk.text.split(/(\s+)/);
        const activeChunk = chunkIndex === position.chunkIndex;
        return (
          <Fragment key={`${chunkIndex}-${chunk.text.slice(0, 12)}`}>
            {chunk.paragraphStart && chunkIndex > 0 && <br />}
            <span
              className={`follow-along-chunk${activeChunk ? " active" : ""}`}
              aria-current={activeChunk ? "true" : undefined}
              data-testid={`follow-along-chunk-${chunkIndex}`}
            >
              {parts.map((part, partIndex) => {
                if (!part.trim()) return part;
                const wordIndex = parts.slice(0, partIndex).filter((previous) => previous.trim()).length;
                const activeWord = activeChunk && wordIndex === position.wordIndex;
                return <span key={`${partIndex}-${part}`} className={`follow-along-word${activeWord ? " active" : ""}`} data-testid={activeWord ? "follow-along-active-word" : undefined}>{part}</span>;
              })}
            </span>{" "}
          </Fragment>
        );
      })}
    </div>
  );
}

type Props = {
  src: string;
  transcript: string;
  sceneLabel: string;
  language: string;
  narratorLabel: string;
  narratorNote: string;
  /** Recorded clips use a labeled estimate; device speech uses real boundaries. */
  followAlong?: boolean;
};

export function SceneAudio(props: Props) {
  return <SceneAudioPlayer key={props.src} {...props} />;
}

function SceneAudioPlayer({ src, transcript, sceneLabel, language, narratorLabel, narratorNote, followAlong = false }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const requestPlaybackRef = useRef<(restart?: boolean) => void>(() => {});
  const intro = useIntroMusic();
  const introRef = useRef(intro);
  const transcriptId = useId();
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [error, setError] = useState("");
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const followChunks = useMemo(() => splitNarrationText(transcript), [transcript]);
  const followPosition = estimateFollowAlong(followChunks, currentTime, duration);

  useEffect(() => { introRef.current = intro; });
  useEffect(() => {
    const audio = audioRef.current;
    const pauseForDeviceSpeech = () => audio?.pause();
    const pauseForIntro = () => audio?.pause();
    window.addEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
    window.addEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
    return () => {
      window.removeEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
      window.removeEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
      audio?.pause();
      // A scene change invalidates the old handoff callback. A mere Listen/Read
      // prop change keeps the same src and therefore does not run this cleanup.
      if (introRef.current?.isPlaying) introRef.current.cancelIntro();
    };
  }, [src]);
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, [rate]);

  async function startAudio(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    if (restart || ended) audio.currentTime = 0;
    try {
      setError("");
      await audio.play();
    } catch {
      setError("Narration could not start. You can still read the scene and transcript.");
    }
  }

  function requestPlayback(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing && !restart) {
      audio.pause();
      return;
    }
    if (intro?.isPlaying) {
      intro.cancelIntro();
      return;
    }
    // This function is called only from a click or keyboard activation. Do not
    // move it into an effect: browsers require a user gesture for audio.
    if (intro && !intro.hasPlayed) {
      intro.playIntro(() => { void startAudio(restart); });
      return;
    }
    void startAudio(restart);
  }

  useEffect(() => { requestPlaybackRef.current = requestPlayback; });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || hasKeyboardModifier(event) || isInteractiveTarget(event.target)) return;
      const key = event.key.toLowerCase();
      if (event.code === "Space" || event.key === " " || key === "k") {
        event.preventDefault();
        requestPlaybackRef.current(false);
      } else if (key === "r") {
        event.preventDefault();
        requestPlaybackRef.current(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="scene-audio" role="region" aria-label={sceneLabel} data-testid="scene-audio-player">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => { announceSceneAudioStart(); setPlaying(true); setHasStarted(true); setEnded(false); setError(""); }}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setHasStarted(true); setEnded(true); setCurrentTime(duration); }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const audio = event.currentTarget;
          audio.playbackRate = rate;
          setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
        }}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onError={() => setError("Narration could not load. You can still read the scene and transcript.")}
      />
      <div className="scene-audio-head">
        <div>
          <span className="audio-kicker">{sceneLabel}</span>
          <p>{narratorLabel}</p>
        </div>
        <span className="audio-badge">Synthetic scene narration · draft</span>
      </div>
      {followAlong && (
        <section className="scene-follow-along" aria-label="Estimated narration follow-along">
          <p className="follow-along-note">Draft estimated follow-along from clip progress · synthetic narration · not word-aligned.</p>
          {hasStarted ? (
            <FollowAlongText chunks={followChunks} position={followPosition} language={language} />
          ) : (
            <p className="follow-along-idle">Press Play for sentence, phrase, and word emphasis. Recorded clips have no word-boundary metadata.</p>
          )}
        </section>
      )}
      <div className="scene-audio-controls" role="group" aria-label={`${sceneLabel} controls`}>
        <button
          className="audio-play"
          type="button"
          onClick={() => requestPlayback(false)}
          aria-keyshortcuts="Space K"
          aria-label={intro?.isPlaying ? `Cancel intro before ${sceneLabel}` : playing ? `Pause ${sceneLabel}` : `Play ${sceneLabel}`}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          )}
        </button>
        <button className="audio-replay" type="button" onClick={() => requestPlayback(true)} aria-label="Replay" aria-keyshortcuts="R" title={`Replay ${sceneLabel}`}>Replay</button>
        <div className="audio-timeline">
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={Math.min(currentTime, duration || 0)}
            disabled={!duration}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (audioRef.current) audioRef.current.currentTime = next;
              setCurrentTime(next);
              setEnded(false);
            }}
            aria-label={`${sceneLabel} position`}
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
          />
          <div className="audio-time"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div>
        </div>
        <label className="audio-rate">
          <span>Speed</span>
          <select value={rate} onChange={(event) => setRate(Number(event.target.value))}>
            <option value={0.75}>0.75×</option>
            <option value={0.9}>0.9×</option>
            <option value={0.95}>0.95×</option>
            <option value={1}>1×</option>
            <option value={1.1}>1.1×</option>
          </select>
        </label>
      </div>
      <div className="audio-status" role="status">
        {intro?.isPlaying ? "Dramatic intro playing. Narration will hand off when it ends." : error || (ended ? "Narration finished. Continue when you’re ready; nothing advances automatically." : "Listen, pause, replay, or read together at your own pace.")}
      </div>
      <button
        type="button"
        className="audio-transcript-toggle"
        aria-expanded={transcriptOpen}
        aria-controls={transcriptId}
        onClick={() => setTranscriptOpen((open) => !open)}
      >
        {transcriptOpen ? "Hide transcript & narration note" : "Transcript & narration note"}
      </button>
      <div id={transcriptId} className="audio-transcript" hidden={!transcriptOpen}>
        <p lang={language}>{transcript}</p>
        <p className="small">{narratorNote}</p>
      </div>
    </div>
  );
}
