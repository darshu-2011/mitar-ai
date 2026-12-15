"use client";

import { motion } from "framer-motion";
import {
  ArrowUpRight,
  AudioLines,
  Image as ImageIcon,
  Languages,
  Mic,
  MessageCircle,
  Settings2,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { createRecognition, DEFAULT_SETTINGS, readSettings, saveSettings, speak, speechErrorMessage, type AppSettings } from "./lib/settings";

const actions = [
  {
    href: "/chat",
    label: "AI Chat",
    description: "Think it through with Yaara",
    icon: MessageCircle,
    tone: "violet",
  },
  {
    href: "/studio",
    label: "Image Studio",
    description: "Create, refine, and edit",
    icon: ImageIcon,
    tone: "rose",
  },
  {
    href: "/studio#video",
    label: "Video Studio",
    description: "Shape your next story",
    icon: Video,
    tone: "cyan",
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Make MITRA yours",
    icon: Settings2,
    tone: "amber",
  },
];

export default function Home() {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const greeted = useRef(false);
  const greetingTimeout = useRef<number | null>(null);

  const sayWelcome = useCallback((language: AppSettings["language"], userInitiated = false) => {
    if (!("speechSynthesis" in window) || greeted.current) return;
    if (userInitiated && greetingTimeout.current !== null) {
      window.clearTimeout(greetingTimeout.current);
      greetingTimeout.current = null;
    }
    if (greetingTimeout.current !== null) return;
    const text =
      language === "hi-IN"
        ? "यारा! आज मैं आपकी कैसे मदद कर सकती हूँ?"
        : "Yaara! How can I help you today?";
    const started = speak(text, language, {
      rate: 0.96,
      onStart: () => {
        greeted.current = true;
        if (greetingTimeout.current !== null) window.clearTimeout(greetingTimeout.current);
        greetingTimeout.current = null;
      },
      onError: () => {
        greeted.current = false;
        if (greetingTimeout.current !== null) window.clearTimeout(greetingTimeout.current);
        greetingTimeout.current = null;
      },
    });
    if (!started) return;
    greetingTimeout.current = window.setTimeout(() => { greetingTimeout.current = null; }, 1500);
  }, []);

  function startVoiceChat() {
    setVoiceError("");
    const recognition = createRecognition(settings.language);
    if (!recognition) {
      setVoiceError("Voice input isn't supported in this browser. Try the latest Chrome or use the chat keyboard.");
      return;
    }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (!transcript) {
        setVoiceError("I didn't catch that. Tap the microphone and try again.");
        return;
      }
      try {
        sessionStorage.setItem("mitra-voice-draft", transcript);
        router.push("/chat?voice=1");
      } catch {
        setVoiceError("Could not start voice chat. Check that browser storage is enabled.");
      }
    };
    recognition.onerror = (event) => setVoiceError(speechErrorMessage(event.error));
    recognition.onend = () => setListening(false);
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setVoiceError("Voice input could not start. Check microphone permission and try again.");
    }
  }

  useEffect(() => {
    const saved = readSettings();
    const settingsTimer = window.setTimeout(() => setSettings(saved), 0);
    const greetingTimer = saved.voiceEnabled
      ? window.setTimeout(() => sayWelcome(saved.language), 350)
      : undefined;
    return () => {
      window.clearTimeout(settingsTimer);
      if (greetingTimer) window.clearTimeout(greetingTimer);
    };
  }, [sayWelcome]);

  const toggleLanguage = () => {
    const next: AppSettings = { ...settings, language: settings.language === "en-IN" ? "hi-IN" : "en-IN" };
    try {
      saveSettings(next);
      setSettings(next);
    } catch {
      setVoiceError("Language preference could not be saved. Check browser storage permissions.");
    }
  };

  return (
    <main className="app-shell">
      <AppHeader />
      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> YOUR EVERYDAY AI COMPANION</div>
          <h1>A little more <span>possible.</span></h1>
          <p>Meet Yaara — here to make ideas clearer, creative work easier, and everyday tasks lighter.</p>
          <Link className="button button-primary hero-cta" href="/chat">
            <MessageCircle size={18} /> Start a conversation <ArrowUpRight size={17} />
          </Link>
          <div className="voice-actions">
            <button className={`button button-secondary voice-start ${listening ? "is-listening" : ""}`} onClick={startVoiceChat} disabled={listening}>
              <Mic size={17} /> {listening ? "Listening… speak now" : "Talk to Yaara"}
            </button>
            <button className="greeting-button" onClick={() => sayWelcome(settings.language, true)}><AudioLines size={15} /> Hear Yaara</button>
          </div>
          {voiceError && <p className="voice-error" role="alert">{voiceError}</p>}
        </div>
        <div className="orb-stage" aria-label="Animated Yaara AI orb">
          <motion.div
            className="orb-halo"
            animate={{ rotate: 360, scale: [1, 1.045, 1] }}
            transition={{ rotate: { duration: 32, repeat: Infinity, ease: "linear" }, scale: { duration: 5, repeat: Infinity, ease: "easeInOut" } }}
          />
          <motion.div
            className="yaara-orb"
            animate={{ y: [0, -11, 0], scale: [1, 1.025, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="orb-glow" />
            <span className="orb-face"><span /><span /></span>
          </motion.div>
          <div className="orb-caption"><AudioLines size={15} /> YAARA IS HERE</div>
        </div>
        <button className="language-toggle" onClick={toggleLanguage} aria-label="Toggle English and Hindi">
          <Languages size={17} /> {settings.language === "en-IN" ? "English · EN" : "हिन्दी · HI"}
        </button>
      </section>

      <section className="action-section">
        <div className="section-heading">
          <div><span className="eyebrow">YOUR CREATIVE SPACE</span><h2>What would you like to do?</h2></div>
          <span className="section-note">A good place to begin</span>
        </div>
        <div className="action-grid">
          {actions.map(({ href, label, description, icon: Icon, tone }, index) => (
            <motion.div key={label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}>
              <Link href={href} className="action-card">
                <span className={`action-icon ${tone}`}><Icon size={21} /></span>
                <span className="action-copy"><strong>{label}</strong><small>{description}</small></span>
                <ArrowUpRight className="action-arrow" size={18} />
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="dashboard-footer"><span>MITRA AI <span className="footer-separator">/</span> by MITRA Technologies</span><Link href="/privacy">Privacy</Link></footer>
    </main>
  );
}
