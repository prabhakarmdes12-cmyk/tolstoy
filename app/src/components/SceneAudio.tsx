import { useEffect, useRef, useState } from "react";
import { announceSceneAudioStart, DEVICE_SPEECH_START_EVENT } from "../lib/audioEvents";

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

type Props = {
  src: string;
  transcript: string;
  sceneLabel: string;
  language: string;
  narratorLabel: string;
  narratorNote: string;
};

export function SceneAudio(props: Props) {
  return <SceneAudioPlayer key={props.src} {...props} />;
}

function SceneAudioPlayer({ src, transcript, sceneLabel, language, narratorLabel, narratorNote }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [error, setError] = useState("");

  useEffect(() => {
    const audio = audioRef.current;
    const pauseForDeviceSpeech = () => audio?.pause();
    window.addEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
    return () => {
      window.removeEventListener(DEVICE_SPEECH_START_EVENT, pauseForDeviceSpeech);
      audio?.pause();
    };
  }, [src]);
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, [rate]);
  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    if (ended) audio.currentTime = 0;
    try {
      setError("");
      await audio.play();
    } catch {
      setError("Narration could not start. You can still read the scene and transcript.");
    }
  }

  async function replay() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    setEnded(false);
    try {
      await audio.play();
    } catch {
      setError("Narration could not restart. You can still read the scene and transcript.");
    }
  }

  return (
    <div className="scene-audio" role="region" aria-label={sceneLabel}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => { announceSceneAudioStart(); setPlaying(true); setEnded(false); setError(""); }}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setEnded(true); }}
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
        <span className="audio-badge">Scene narration</span>
      </div>
      <div className="scene-audio-controls" role="group" aria-label={`${sceneLabel} controls`}>
        <button className="audio-play" type="button" onClick={togglePlayback} aria-label={playing ? `Pause ${sceneLabel}` : `Play ${sceneLabel}`}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          )}
        </button>
        <button className="audio-replay" type="button" onClick={replay}>Replay</button>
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
        {error || (ended ? "Narration finished. Continue when you’re ready; nothing advances automatically." : "Listen, pause, replay, or read together at your own pace.")}
      </div>
      <details className="audio-transcript">
        <summary>Transcript & narration note</summary>
        <p lang={language}>{transcript}</p>
        <p className="small">{narratorNote}</p>
      </details>
    </div>
  );
}
