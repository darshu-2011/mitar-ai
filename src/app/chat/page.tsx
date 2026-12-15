"use client";

import { ArrowLeft, AudioLines, LoaderCircle, Mic, Plus, Send, Sparkles, Trash2, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { AppHeader } from "../components/AppHeader";
import { createRecognition, readSettings, speak, type AppSettings } from "../lib/settings";

type Message = { role: "user" | "model"; text: string };
type Conversation = { id: string; title: string; updatedAt: number; messages: Message[] };
const STORAGE_KEY = "mitra-chat-history";

function newConversation(): Conversation {
  return { id: crypto.randomUUID(), title: "New conversation", updatedAt: Date.now(), messages: [] };
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [settings, setSettings] = useState<AppSettings>({ voiceEnabled: true, language: "en-IN", theme: "dark" });
  const [speaking, setSpeaking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedSettings = readSettings();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) as Conversation[] : [];
      const initial = parsed.length ? parsed : [newConversation()];
      queueMicrotask(() => {
        setSettings(savedSettings);
        setSpeaking(savedSettings.voiceEnabled);
        setConversations(initial);
        setActiveId(initial[0].id);
      });
    } catch {
      const initial = [newConversation()];
      queueMicrotask(() => {
        setSettings(savedSettings);
        setSpeaking(savedSettings.voiceEnabled);
        setConversations(initial);
        setActiveId(initial[0].id);
      });
    }
  }, []);

  useEffect(() => {
    const savedConversations = conversations.filter((conversation) => conversation.messages.length);
    if (savedConversations.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(savedConversations));
    else localStorage.removeItem(STORAGE_KEY);
  }, [conversations]);

  const active = conversations.find((conversation) => conversation.id === activeId);
  const messages = active?.messages ?? [];

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), [messages.length, loading]);

  function updateMessages(nextMessages: Message[]) {
    setConversations((items) => items.map((item) => item.id === activeId
      ? {
          ...item,
          messages: nextMessages,
          updatedAt: Date.now(),
          title: item.messages.length ? item.title : nextMessages[0]?.text.slice(0, 34) || "New conversation",
        }
      : item));
  }

  function startNew() {
    const conversation = newConversation();
    setConversations((items) => [conversation, ...items]);
    setActiveId(conversation.id);
    setError("");
    setInput("");
  }

  function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
    const conversation = newConversation();
    setConversations([conversation]);
    setActiveId(conversation.id);
    setError("");
  }

  async function sendMessage(event?: FormEvent, retry = false) {
    event?.preventDefault();
    const text = retry ? messages.filter((message) => message.role === "user").at(-1)?.text : input.trim();
    if (!text || loading || !active) return;
    const requestMessages = retry ? messages : [...messages, { role: "user" as const, text }];
    updateMessages(requestMessages);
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
      updateMessages(completed);
      if (speaking) speak(data.text ?? "", settings.language);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The response could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  function startVoiceInput() {
    const recognition = createRecognition(settings.language);
    if (!recognition) {
      setError("Voice input is not supported by this browser. Try a current version of Chrome.");
      return;
    }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) setInput((value) => `${value}${value ? " " : ""}${transcript}`);
    };
    recognition.onerror = () => setError("Could not recognize speech. Please check microphone permission and try again.");
    recognition.onend = () => setListening(false);
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setError("Voice input could not start. Check microphone permission and try again.");
    }
  }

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
            {error && <div className="chat-error" role="alert"><span>{error}</span><button onClick={() => void sendMessage(undefined, true)}>Retry</button></div>}
            <div ref={bottomRef} />
          </div>
          <form className="chat-composer" onSubmit={(event) => void sendMessage(event)}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="Message Yaara…" rows={1} aria-label="Message Yaara" />
            <button type="button" className={`icon-button ${listening ? "is-listening" : ""}`} onClick={startVoiceInput} aria-label="Speak your message" title="Voice input"><Mic size={17} /></button>
            <button type="button" className="icon-button" onClick={() => { setSpeaking(!speaking); window.speechSynthesis?.cancel(); }} aria-label={speaking ? "Mute spoken responses" : "Enable spoken responses"} title="Spoken responses">{speaking ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
            <button type="submit" className="send-button" disabled={!input.trim() || loading} aria-label="Send message"><Send size={17} /></button>
          </form>
          <p className="chat-disclaimer">{listening ? "Listening… speak now" : "AI can make mistakes. Check important information."}</p>
        </div>
      </section>
    </main>
  );
}
