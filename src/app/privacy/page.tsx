import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AppHeader } from "../components/AppHeader";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <main className="app-shell">
      <AppHeader />
      <div className="workspace-heading"><Link href="/" className="back-link"><ArrowLeft size={16} /> Home</Link><span className="eyebrow">YOUR PRIVACY MATTERS</span></div>
      <article className="privacy-document">
        <span className="eyebrow">MITRA AI · MITRA TECHNOLOGIES</span>
        <h1>Privacy Policy</h1>
        <p className="privacy-updated">Last updated: December 15, 2026</p>
        <p>This policy explains how MITRA AI, provided by MITRA Technologies (“we”, “our”, or “us”), handles information when you use the MITRA AI application and its related features.</p>
        <h2>Information you provide</h2>
        <p>Chat messages and creative prompts you choose to submit are sent to Google’s Gemini API or Google image-generation service so it can generate the response, storyboard, or image you requested. These requests are transmitted from our server using our configured API credentials. Do not include passwords, payment details, or other sensitive personal information in a prompt.</p>
        <h2>Information stored on your device</h2>
        <p>Your chat history and preferences (such as language and theme) are saved in your browser’s local storage on your device. Photos and videos selected in the Photo Editor and Video Editor are processed locally in your browser and are not uploaded by those editing tools. You can clear saved chat history from Settings or clear this app’s browser storage.</p>
        <h2>Microphone and speech</h2>
        <p>Voice input uses your browser’s speech-recognition feature after you choose to use the microphone. Yaara’s greeting and spoken responses use your browser’s speech synthesis. Browser speech services may process audio or speech data according to your browser provider’s policies. Microphone access is not used in the background by MITRA AI.</p>
        <h2>Service providers</h2>
        <p>Google Gemini processes the prompts you submit to AI features. Google may handle those requests under its own terms and privacy policies. We do not control the provider’s independent data practices; review Google’s current policies before sharing information with AI features.</p>
        <h2>Data retention and control</h2>
        <p>MITRA AI stores chat history and settings in local browser storage until you clear them or remove the app’s site data. We do not provide an account-based cloud chat history in this version. Gemini processing and any provider-side retention are governed by the provider’s applicable terms and settings.</p>
        <h2>Children</h2>
        <p>MITRA AI is not designed to knowingly collect personal information from children. If you believe a child has provided personal information through the service, contact MITRA Technologies so we can review the concern.</p>
        <h2>Security and changes</h2>
        <p>We use server-side API credentials and do not intentionally expose them to the browser. No internet transmission or storage method can be guaranteed completely secure. We may update this policy as the app changes; the date above identifies the most recent revision.</p>
        <h2>Contact</h2>
        <p>For privacy questions or requests, contact MITRA Technologies through the support contact published with the MITRA AI app listing. The app publisher should provide and maintain a monitored contact before public release.</p>
        <p className="policy-owner">MITRA AI · MITRA Technologies</p>
      </article>
      <footer className="dashboard-footer"><span>MITRA AI <span className="footer-separator">/</span> by MITRA Technologies</span><Link href="/">Home</Link></footer>
    </main>
  );
}
