export type AppSettings = {
  voiceEnabled: boolean;
  language: "en-IN" | "hi-IN";
  theme: "dark" | "light";
};

export const DEFAULT_SETTINGS: AppSettings = {
  voiceEnabled: true,
  language: "en-IN",
  theme: "dark",
};

export function readSettings(): AppSettings {
  try {
    const raw = localStorage.getItem("mitra-settings");
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: Partial<AppSettings> = JSON.parse(raw);
    return {
      voiceEnabled: typeof parsed.voiceEnabled === "boolean" ? parsed.voiceEnabled : DEFAULT_SETTINGS.voiceEnabled,
      language: parsed.language === "hi-IN" ? "hi-IN" : "en-IN",
      theme: parsed.theme === "light" ? "light" : "dark",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem("mitra-settings", JSON.stringify(settings));
  document.documentElement.dataset.theme = settings.theme;
}

export function speak(
  text: string,
  language: AppSettings["language"],
  callbacks: { rate?: number; onStart?: () => void; onError?: () => void } = {},
) {
  if (!("speechSynthesis" in window)) return false;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = callbacks.rate ?? 0.98;
  utterance.onstart = callbacks.onStart ?? null;
  utterance.onerror = callbacks.onError ? () => callbacks.onError?.() : null;

  const selectVoice = () => {
    const voices = synthesis.getVoices();
    utterance.voice =
      voices.find((voice) => voice.lang.toLowerCase() === language.toLowerCase()) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith(language.slice(0, 2).toLowerCase())) ??
      null;
  };
  const start = () => {
    selectVoice();
    try {
      synthesis.speak(utterance);
    } catch {
      callbacks.onError?.();
    }
  };

  if (synthesis.getVoices().length) {
    start();
  } else {
    const onVoicesChanged = () => {
      window.clearTimeout(timer);
      synthesis.removeEventListener("voiceschanged", onVoicesChanged);
      start();
    };
    synthesis.addEventListener("voiceschanged", onVoicesChanged);
    const timer = window.setTimeout(() => {
      synthesis.removeEventListener("voiceschanged", onVoicesChanged);
      start();
    }, 1000);
  }
  return true;
}

export type SpeechRecognitionResult = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
  onresult: ((event: SpeechRecognitionResult) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
};

export type SpeechRecognitionConstructor = new () => SpeechRecognitionResult;

export function createRecognition(language: AppSettings["language"]) {
  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.interimResults = false;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  return recognition;
}

export function speechErrorMessage(error: string) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow microphone permission in your browser settings, then try again.";
    case "no-speech":
      return "I didn't hear anything. Tap the microphone and try speaking again.";
    case "audio-capture":
      return "No microphone was found. Connect a microphone and try again.";
    case "network":
      return "Speech recognition needs an internet connection in this browser.";
    case "language-not-supported":
      return "Speech recognition for this language is not available in this browser.";
    default:
      return "Voice input stopped unexpectedly. Check microphone permission and try again.";
  }
}
