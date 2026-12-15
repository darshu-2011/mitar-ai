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

export function speak(text: string, language: AppSettings["language"]) {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 0.98;
  window.speechSynthesis.speak(utterance);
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
  return recognition;
}
