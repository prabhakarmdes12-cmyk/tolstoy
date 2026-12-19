export const DEVICE_SPEECH_START_EVENT = "storygarden:device-speech-start";
export const SCENE_AUDIO_START_EVENT = "storygarden:scene-audio-start";

function announce(eventName: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(eventName));
}

export function announceDeviceSpeechStart() {
  announce(DEVICE_SPEECH_START_EVENT);
}

export function announceSceneAudioStart() {
  announce(SCENE_AUDIO_START_EVENT);
}
