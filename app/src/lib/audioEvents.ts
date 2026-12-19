export const DEVICE_SPEECH_START_EVENT = "storygarden:device-speech-start";
export const DEVICE_SPEECH_PAUSE_EVENT = "storygarden:device-speech-pause";
export const SCENE_AUDIO_START_EVENT = "storygarden:scene-audio-start";
export const INTRO_MUSIC_START_EVENT = "storygarden:intro-music-start";
export const INTRO_MUSIC_END_EVENT = "storygarden:intro-music-end";

function announce(eventName: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(eventName));
}

export function announceDeviceSpeechStart() {
  announce(DEVICE_SPEECH_START_EVENT);
}

export function announceDeviceSpeechPause(message: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(DEVICE_SPEECH_PAUSE_EVENT, { detail: message }));
}

export function announceSceneAudioStart() {
  announce(SCENE_AUDIO_START_EVENT);
}

export function announceIntroMusicStart() {
  announce(INTRO_MUSIC_START_EVENT);
}

export function announceIntroMusicEnd() {
  announce(INTRO_MUSIC_END_EVENT);
}
