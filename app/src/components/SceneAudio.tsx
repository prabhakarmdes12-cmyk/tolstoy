import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  announceSceneAudioStart,
  DEVICE_SPEECH_START_EVENT,
  INTRO_MUSIC_START_EVENT,
} from "../lib/audioEvents";
import { useIntroMusic } from "../lib/introMusicContext";
import { hasKeyboardModifier, isInteractiveTarget } from "../lib/keyboard";
import { splitNarrationText } from "../lib/narrationText";
import { speakStoryTitle } from "../lib/storyTitle";
import { ReplayIcon } from "./ControlIcons";
import type { NarrationChunk } from "../lib/narrationText";
import { estimateFollowAlong } from "../lib/followAlong";
import type { FollowAlongPosition } from "../lib/followAlong";
import { usePlaybackQueue } from "../lib/playbackQueueContext";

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
  storyId?: string;
  sceneIndex?: number;
};

export function SceneAudio(props: Props) {
  return <SceneAudioPlayer key={props.src} {...props} />;
}

function SceneAudioPlayer({ src, transcript, sceneLabel, language, narratorLabel, narratorNote, followAlong = false, storyId, sceneIndex }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const requestPlaybackRef = useRef<(restart?: boolean) => void>(() => {});
  const startAudioRef = useRef<(restart?: boolean) => Promise<void>>(async () => {});
  const autoRequestedRef = useRef<string | null>(null);
  const endingRef = useRef(false);
  // Scene one opens with the title/author card in audio; these tokens cancel
  // it on pause, stop, scene change, or unmount so it never overlaps the clip.
  const titleTokenRef = useRef(0);
  const titleActiveRef = useRef(false);
  const titleDoneRef = useRef(false);

  function cancelTitle() {
    titleTokenRef.current += 1;
    if (!titleActiveRef.current) return;
    titleActiveRef.current = false;
    try { window.speechSynthesis?.cancel(); } catch { /* speech unsupported */ }
  }
  const intro = useIntroMusic();
  const introRef = useRef(intro);
  const queue = usePlaybackQueue();
  const queueRef = useRef(queue);
  const registerScene = queue?.registerScene;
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
  useEffect(() => { queueRef.current = queue; });
  useEffect(() => {
    const audio = audioRef.current;
    const pauseForDeviceSpeech = () => audio?.pause();
    const pauseForIntro = () => audio?.pause();
    window.addEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
    window.addEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
    return () => {
      window.removeEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
      window.removeEventListener(INTRO_MUSIC_START_EVENT, pauseForIntro);
      cancelTitle();
      audio?.pause();
      // A scene change invalidates the old handoff callback. A mere Listen/Read
      // prop change keeps the same src and therefore does not run this cleanup.
      if (introRef.current?.isPlaying && introRef.current.transitionStoryId === storyId) introRef.current.cancelIntro();
    };
  }, [src, storyId]);
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, [rate]);

  async function startAudio(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    endingRef.current = false;
    if (restart || ended) {
      audio.currentTime = 0;
      setEnded(false);
    }
    // Scene one of every story opens with its title and writer in audio.
    // Replay restarts the card; pause/resume and blocked-play retries do not.
    if (storyId !== undefined && sceneIndex === 0 && (restart || !titleDoneRef.current)) {
      if (titleActiveRef.current) cancelTitle();
      const token = ++titleTokenRef.current;
      titleActiveRef.current = true;
      const spoken = await speakStoryTitle(storyId, {
        lang: language,
        isActive: () => titleTokenRef.current === token,
      });
      titleActiveRef.current = false;
      if (titleTokenRef.current !== token) return;
      if (spoken) titleDoneRef.current = true;
    }
    const playable = audioRef.current;
    if (!playable) return;
    try {
      setError("");
      await playable.play();
    } catch {
      const currentQueue = queueRef.current;
      const queued = currentQueue && currentQueue.status !== "idle" && currentQueue.storyId === storyId && currentQueue.sceneIndex === sceneIndex;
      const note = queued
        ? "Narration could not start. Tap Resume to try again, or read the scene and transcript."
        : "Narration could not start. You can still read the scene and transcript.";
      setError(note);
      if (storyId !== undefined && sceneIndex !== undefined) currentQueue?.syncScene("error", storyId, sceneIndex, note);
    }
  }

  useEffect(() => { startAudioRef.current = startAudio; });

  useEffect(() => {
    if (!registerScene || storyId === undefined || sceneIndex === undefined) return;
    const controller = {
      storyId,
      sceneIndex,
      play: (restart = false) => {
        autoRequestedRef.current = src;
        void startAudioRef.current(restart);
      },
      pause: () => {
        cancelTitle();
        audioRef.current?.pause();
      },
    };
    return registerScene(controller);
  }, [registerScene, sceneIndex, src, storyId]);

  useEffect(() => {
    if (!queue || queue.status !== "playing" || queue.storyId !== storyId || queue.sceneIndex !== sceneIndex) return;
    if (playing || ended || autoRequestedRef.current === src) return;
    autoRequestedRef.current = src;
    void startAudioRef.current(true);
  }, [ended, playing, queue, sceneIndex, src, storyId]);

  function requestPlayback(restart = false) {
    const audio = audioRef.current;
    if (!audio) return;
    const currentQueue = queueRef.current;
    if (currentQueue?.status === "idle" && storyId !== undefined && sceneIndex !== undefined) {
      currentQueue.start(storyId, sceneIndex);
      return;
    }
    const queued = currentQueue && currentQueue.status !== "idle" && currentQueue.storyId === storyId && currentQueue.sceneIndex === sceneIndex;
    if (currentQueue && queued) {
      if (restart) currentQueue.restart();
      else if (storyId !== undefined && sceneIndex !== undefined) currentQueue.toggle(storyId, sceneIndex);
      return;
    }
    if (currentQueue && currentQueue.status !== "idle") currentQueue.stop();
    if (playing && !restart) {
      audio.pause();
      return;
    }
    if (intro?.isPlaying) {
      intro.cancelIntro();
      return;
    }
    // Manual playback starts from a click or keyboard activation. Only an
    // already-opted-in queue may request the next clip from an effect.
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

  const queueAvailable = Boolean(queue && storyId !== undefined && sceneIndex !== undefined);
  const isQueued = Boolean(queue && queue.status !== "idle" && queue.storyId === storyId && queue.sceneIndex === sceneIndex);
  const transportPlaying = isQueued ? queue?.status === "playing" || queue?.status === "transitioning" : playing;
  const playText = intro?.isPlaying && !isQueued ? "Cancel intro" : transportPlaying ? "Pause" : isQueued && queue?.status === "paused" ? "Resume" : queueAvailable ? "Play all" : "Play";
  const playLabel = intro?.isPlaying && !isQueued
    ? `Cancel intro before ${sceneLabel}`
    : isQueued && (queue?.status === "playing" || queue?.status === "transitioning")
      ? `Pause ${sceneLabel}`
      : isQueued && queue?.status === "paused"
        ? `Resume ${sceneLabel}`
        : queueAvailable
          ? `Play all from ${sceneLabel}`
          : transportPlaying
            ? `Pause ${sceneLabel}`
            : `Play ${sceneLabel}`;

  return (
    <div className={`scene-audio${isQueued ? " queue-active" : ""}`} role="region" aria-label={sceneLabel} data-testid="scene-audio-player">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => {
          endingRef.current = false;
          announceSceneAudioStart();
          if (storyId) introRef.current?.startBackground(storyId);
          setPlaying(true);
          setHasStarted(true);
          setEnded(false);
          setError("");
          if (storyId !== undefined && sceneIndex !== undefined) queueRef.current?.syncScene("playing", storyId, sceneIndex);
        }}
        onPause={() => {
          introRef.current?.pauseBackground();
          setPlaying(false);
          if (!endingRef.current && storyId !== undefined && sceneIndex !== undefined) queueRef.current?.syncScene("paused", storyId, sceneIndex);
        }}
        onEnded={() => {
          endingRef.current = true;
          introRef.current?.pauseBackground();
          setPlaying(false);
          setHasStarted(true);
          setEnded(true);
          setCurrentTime(duration);
          if (storyId !== undefined && sceneIndex !== undefined) queueRef.current?.syncScene("ended", storyId, sceneIndex);
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const audio = event.currentTarget;
          audio.playbackRate = rate;
          setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
        }}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onError={() => {
          introRef.current?.pauseBackground();
          const note = "Narration could not load. You can still read the scene and transcript.";
          setError(note);
          if (storyId !== undefined && sceneIndex !== undefined) queueRef.current?.syncScene("error", storyId, sceneIndex, note);
        }}
      />
      <div className="scene-audio-head">
        <span className="audio-kicker">{sceneLabel}</span>
        <span className="audio-badge">Synthetic · draft</span>
      </div>
      {followAlong && (
        <section className="scene-follow-along" aria-label="Estimated narration follow-along">
          <p className="follow-along-note">Estimated follow-along · not word-aligned.</p>
          {hasStarted ? (
            <FollowAlongText chunks={followChunks} position={followPosition} language={language} />
          ) : (
            <p className="follow-along-idle">Press Play for estimated sentence and word emphasis.</p>
          )}
        </section>
      )}
      <div className="scene-audio-controls" role="group" aria-label={`${sceneLabel} controls`}>
        <button
          className="audio-play"
          type="button"
          onClick={() => requestPlayback(false)}
          aria-keyshortcuts="Space K"
          aria-label={playLabel}
        >
          {transportPlaying ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          )}
          <span className="audio-play-label">{playText}</span>
        </button>
        <button className="audio-replay" type="button" onClick={() => requestPlayback(true)} aria-label="Replay" aria-keyshortcuts="R" title={`Replay ${sceneLabel}`}><ReplayIcon />Replay</button>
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
        {isQueued ? (queue?.message || error) : intro?.isPlaying ? "Intro playing…" : error || (ended ? "Narration finished. Continue when you’re ready; manual playback does not advance." : "Listen, pause, replay, or read together.")}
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
        <p className="small">{narratorLabel} · {narratorNote}</p>
      </div>
    </div>
  );
}
