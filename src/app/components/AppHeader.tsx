import { Sparkles } from "lucide-react";
import Link from "next/link";

export function AppHeader() {
  return (
    <header className="app-header">
      <Link href="/" className="brand-lockup" aria-label="MITRA AI home">
        <span className="brand-mark"><Sparkles size={18} /></span>
        <span className="brand-name">MITRA<span> AI</span><small>MITRA TECHNOLOGIES</small></span>
      </Link>
      <nav className="header-nav" aria-label="Main navigation">
        <Link href="/chat">Chat</Link>
        <Link href="/studio">Studio</Link>
        <Link href="/settings">Settings</Link>
      </nav>
    </header>
  );
}
