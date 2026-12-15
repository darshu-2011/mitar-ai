"use client";

import { ArrowLeft, AudioLines, LoaderCircle, Mic, Plus, Send, Sparkles, Trash2, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { AppHeader } from "../components/AppHeader";
import { createRecognition, readSettings, speak, speechErrorMessage, type AppSettings, type SpeechRecognitionResult } from "../lib/settings";

type Message = { role: "user" | "model"; text: string };
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] };
const STORAGE_KEY = "mitra-chat-history";

function newConversation(): Conversation {
  const id = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return { id, title: "New conversation", updatedAt: Date.now(), messages: [] };
}

function isConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== "object") return false;
  const conversation = value as Partial<Conversation>;
  return typeof conversation.id === "string" &&
    typeof conversation.title === "string" &&
    typeof conversation.updatedAt === "number" &&
    Array.isArray(conversation.messages) &&
    conversation.messages.every((message) =>
      !!message &&
      (message.role === "user" || message.role === "model") &&
      typeof message.text === "string",
    );
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({ voiceEnabled: true, language: "en-IN", theme: "dark" });
  const [speaking, setSpeaking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionResult | null>(null);
  const voiceDraftRef = useRef("");
  const storageErrorReported = useRef(false);

  useEffect(() => {
    const savedSettings = readSettings();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const data: unknown = saved ? JSON.parse(saved) : [];
      const parsed = Array.isArray(data) ? data.filter(isConversation).slice(0, 30) : [];
      const initial = parsed.length ? parsed : [newConversation()];
      if (new URLSearchParams(window.location.search).get("voice") === "1") {
        voiceDraftRef.current = sessionStorage.getItem("mitra-voice-draft")?.trim() ?? "";
        sessionStorage.removeItem("mitra-voice-draft");
      }
      queueMicrotask(() => {
        setSettings(savedSettings);
        setSpeaking(savedSettings.voiceEnabled);
        setConversations(initial);
        setActiveId(initial[0].id);
        setHydrated(true);
      });
    } catch {
      const initial = [newConversation()];
      queueMicrotask(() => {
        setSettings(savedSettings);
        setSpeaking(savedSettings.voiceEnabled);
        setConversations(initial);
        setActiveId(initial[0].id);
        setHydrated(true);
      });
    }
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const savedConversations = conversations.filter((conversation) => conversation.messages.length);
    try {
      if (savedConversations.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedConversations.slice(0, 30)));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      if (!storageErrorReported.current) {
        storageErrorReported.current = true;
        console.error("MITRA AI could not save chat history to browser storage.");
        window.setTimeout(() => setError("Chat history could not be saved. Check available browser storage."), 0);
      }
    }
  }, [conversations, hydrated]);

  const active = conversations.find((conversation) => conversation.id === activeId);
  const messages = active?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const updateMessages = useCallback((conversationId: string, nextMessages: Message[]) => {
    setConversations((items) => items.map((item) => item.id === conversationId
      ? {
          ...item,
          messages: nextMessages.slice(-100),
          updatedAt: Date.now(),
          title: item.messages.length ? item.title : nextMessages[0]?.text.slice(0, 34) || "New conversation",
        }
      : item));
  }, []);

  function startNew() {
    const conversation = newConversation();
    setConversations((items) => [conversation, ...items]);
    setActiveId(conversation.id);
    setError("");
    setInput("");
  }

  function clearHistory() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      setError("Chat history could not be cleared. Check browser storage permissions.");
      return;
    }
    const conversation = newConversation();
    setConversations([conversation]);
    setActiveId(conversation.id);
    setError("");
  }

  const sendMessage = useCallback(async (event?: FormEvent, retry = false, spokenText?: string) => {
    event?.preventDefault();
    const conversation = conversations.find((item) => item.id === activeId);
    const currentMessages = conversation?.messages ?? [];
    const text = retry
      ? currentMessages.filter((message) => message.role === "user").at(-1)?.text
      : (spokenText ?? input).trim();
    if (!text || loading || !conversation) return;
    const conversationId = conversation.id;
    const requestMessages = retry ? currentMessages : [...currentMessages, { role: "user" as const, text }];
    updateMessages(conversationId, requestMessages);
    setInput("");
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: requestMessages.slice(-40) }),
      });
      const data = await response.json() as { text?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      const completed = [...requestMessages, { role: "model" as const, text: data.text ?? "" }];
      updateMessages(conversationId, completed);
      if (speaking) speak(data.text ?? "", settings.language);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The response could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeId, conversations, input, loading, settings.language, speaking, updateMessages]);

  const startVoiceInput = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = createRecognition(settings.language);
    if (!recognition) {
      setError("Voice input is not supported by this browser. Try a current version of Chrome.");
      return;
    }
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (!transcript) return;
      setInput(transcript);
      void sendMessage(undefined, false, transcript);
    };
    recognition.onerror = (event) => {
      setError(speechErrorMessage(event.error));
      setListening(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setError("Voice input could not start. Check microphone permission and try again.");
    }
  }, [listening, sendMessage, settings.language]);

  useEffect(() => {
    if (!hydrated || !activeId || !voiceDraftRef.current) return;
    const timer = window.setTimeout(() => {
      const transcript = voiceDraftRef.current;
      voiceDraftRef.current = "";
      void sendMessage(undefined, false, transcript);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeId, hydrated, sendMessage]);

  return (
    <main className="app-shell">
      <AppHeader />
      <div className="workspace-heading"><Link href="/" className="back-link"><ArrowLeft size={16} /> Home</Link><span className="eyebrow">YAARA · AI CHAT</span><div className="workspace-actions"><button className="icon-button" onClick={startNew} title="New chat" aria-label="New chat"><Plus size={18} /></button><button className="icon-button" onClick={clearHistory} title="Clear chat history" aria-label="Clear chat history"><Trash2 size={17} /></button></div></div>
      <section className="chat-layout">
        <aside className="chat-history">
          <div className="history-title"><span>RECENT CHATS</span><button className="icon-button small" onClick={startNew} aria-label="Start a new chat"><Plus size={16} /></button></div>
          {conversations.map((conversation) => (
            <button key={conversation.id} className={`history-item ${conversation.id === activeId ? "selected" : ""}`} onClick={() => { setActiveId(conversation.id); setError(""); }}>
              <span>{conversation.title}</span><small>{conversation.messages.length ? new Date(conversation.updatedAt).toLocaleDateString() : "New"}</small>
            </button>
          ))}
          <div className="history-local-note">Your conversations are saved only in this browser.</div>
        </aside>
        <div className="chat-panel">
          <div className="chat-topline"><span className="assistant-avatar"><Sparkles size={16} /></span><span><strong>Yaara</strong><small>MITRA AI assistant</small></span><span className="chat-model-tag">GEMINI</span></div>
          <div className="message-list">
            {!messages.length && <div className="chat-welcome"><div className="welcome-spark"><Sparkles size={24} /></div><h1>{settings.language === "hi-IN" ? "नमस्ते, मैं यारा हूँ।" : "Hello, I’m Yaara."}</h1><p>{settings.language === "hi-IN" ? "आज आप क्या करना चाहेंगे?" : "What would you like to work on today?"}</p><div className="suggestion-row">{["Help me brainstorm", "Explain something simply", "Write a quick plan"].map((item) => <button key={item} onClick={() => setInput(item)}>{item}</button>)}</div></div>}
            {messages.map((message, index) => <article key={`${activeId}-${index}`} className={`message ${message.role === "user" ? "user-message" : "assistant-message"}`}><div className="message-label">{message.role === "user" ? "YOU" : "YAARA"}</div><p>{message.text}</p>{message.role === "model" && <button className="speak-message" onClick={() => speak(message.text, settings.language)} aria-label="Read response aloud"><AudioLines size={14} /> Listen</button>}</article>)}
            {loading && <div className="typing-state"><span className="assistant-avatar"><Sparkles size={15} /></span><span>Yaara is thinking</span><LoaderCircle className="spin" size={16} /></div>}
            {error && <div className="chat-error" role="alert"><span>{error}</span>{messages.at(-1)?.role === "user" && <button onClick={() => void sendMessage(undefined, true)}>Retry</button>}</div>}
            <div ref={bottomRef} />
          </div>
          <form className="chat-composer" onSubmit={(event) => void sendMessage(event)}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="Message Yaara…" rows={1} aria-label="Message Yaara" />
            <button type="button" className={`icon-button ${listening ? "is-listening" : ""}`} onClick={startVoiceInput} disabled={loading} aria-label={listening ? "Stop voice input" : "Speak and send a message"} title={listening ? "Stop voice input" : "Speak and send"}><Mic size={17} /></button>
            <button type="button" className="icon-button" onClick={() => { setSpeaking(!speaking); window.speechSynthesis?.cancel(); }} aria-label={speaking ? "Mute spoken responses" : "Enable spoken responses"} title="Spoken responses">{speaking ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
            <button type="submit" className="send-button" disabled={!input.trim() || loading} aria-label="Send message"><Send size={17} /></button>
          </form>
          <p className="chat-disclaimer">{listening ? "Listening… your words will be sent to Yaara automatically" : "AI can make mistakes. Check important information."}</p>
        </div>
      </section>
    </main>
  );
}
