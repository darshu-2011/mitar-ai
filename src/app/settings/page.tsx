"use client";

import { ArrowLeft, Languages, Moon, Sun, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppHeader } from "../components/AppHeader";
import { DEFAULT_SETTINGS, readSettings, saveSettings, type AppSettings } from "../lib/settings";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettings(readSettings()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update(patch: Partial<AppSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  function clearHistory() {
    localStorage.removeItem("mitra-chat-history");
    setCleared(true);
    window.setTimeout(() => setCleared(false), 3500);
  }

  return (
    <main className="app-shell">
      <AppHeader />
      <div className="workspace-heading"><Link href="/" className="back-link"><ArrowLeft size={16} /> Home</Link><span className="eyebrow">PERSONALIZE YOUR SPACE</span></div>
      <section className="settings-intro"><span className="eyebrow">SETTINGS</span><h1>A space that feels like yours.</h1><p>Your choices are saved on this device.</p></section>
      <section className="settings-panel">
        <div className="settings-group"><div className="settings-group-heading"><Volume2 size={18} /><span>Voice & language</span></div>
          <label className="setting-row"><span><strong>Spoken responses</strong><small>Yaara can greet you and read replies aloud.</small></span><input type="checkbox" className="toggle-control" checked={settings.voiceEnabled} onChange={(event) => update({ voiceEnabled: event.target.checked })} /></label>
          <label className="setting-row"><span><strong>Preferred language</strong><small>Used for voice and the assistant greeting.</small></span><span className="select-with-icon"><Languages size={16} /><select value={settings.language} onChange={(event) => update({ language: event.target.value as AppSettings["language"] })}><option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी (भारत)</option></select></span></label>
        </div>
        <div className="settings-group"><div className="settings-group-heading"><Moon size={18} /><span>Appearance</span></div>
          <div className="setting-row"><span><strong>Theme</strong><small>Choose the look that works for you.</small></span><div className="theme-choice"><button className={settings.theme === "dark" ? "selected" : ""} onClick={() => update({ theme: "dark" })}><Moon size={15} /> Dark</button><button className={settings.theme === "light" ? "selected" : ""} onClick={() => update({ theme: "light" })}><Sun size={15} /> Light</button></div></div>
        </div>
        <div className="settings-group"><div className="settings-group-heading"><Languages size={18} /><span>Your data</span></div>
          <div className="setting-row"><span><strong>Chat history</strong><small>Conversations are stored in this browser only.</small></span><button className="button button-danger" onClick={clearHistory}>Clear local history</button></div>
          {cleared && <p className="settings-confirmation" role="status">Your local chat history has been cleared.</p>}
        </div>
        <p className="settings-privacy">MITRA AI does not use this app to sell your personal data. When you send a prompt, it is processed by Google Gemini to provide the requested AI response. See our <Link href="/privacy">Privacy Policy</Link>.</p>
      </section>
      <footer className="dashboard-footer"><span>MITRA AI <span className="footer-separator">/</span> by MITRA Technologies</span><Link href="/privacy">Privacy</Link></footer>
    </main>
  );
}
