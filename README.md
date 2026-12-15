# MITRA AI

MITRA AI is a responsive AI companion by MITRA Technologies. Yaara provides AI chat and spoken responses, while Creative Studio includes AI image generation, local photo/video editing, and AI storyboard planning.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

## Environment variables

Copy the example environment file and add project-specific values as integrations are added:

```bash
cp -n .env.example .env.local
```

The dashboard lives in `src/app/page.tsx`; chat, studio, settings, and privacy are available at `/chat`, `/studio`, `/settings`, and `/privacy`.

Set `GEMINI_API_KEY` in `.env.local` or your hosting provider's server-side environment. `GEMINI_MODEL` defaults to `gemini-2.5-flash`. Optional overrides are `GEMINI_IMAGE_MODEL` (defaults to `imagen-4.0-generate-001`) and `GEMINI_VIDEO_MODEL` (overrides the model selected in Studio). Never commit real API keys. Your Gemini API project must have access to the selected models and image-generation endpoint.

## Features and data

- Chat messages and preferences are saved in browser local storage. The chat API sends submitted conversation context to Google Gemini.
- Voice uses browser SpeechSynthesis and SpeechRecognition APIs; browser support and speech-provider privacy terms vary.
- AI image generation and storyboard planning require a configured Gemini API key. Prompts are processed by Google's Gemini or image-generation service. Image/photo/video editing uses your browser; photo and video editor uploads are not sent to MITRA AI.
- A web app manifest, SVG icon, offline page, and service worker provide a basic installable PWA experience. Offline use is limited to the cached app shell and static assets; AI features require a connection.
- `/privacy` describes the app's current data handling. Update it if deployed providers or data practices change.

## Android Trusted Web Activity

`public/.well-known/assetlinks.json` is intentionally a placeholder. Before Play Store release, replace the package name and SHA-256 fingerprint with the actual Android application ID and Play App Signing certificate fingerprint. Until then, Android asset-link verification will not succeed.

## Checks

```bash
npm install
npm run lint
npm run build
```

## Deploy on Vercel

Import `darshu-2011/mitar-ai` in Vercel and use the default Next.js project settings:

- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `.next`

Add any required runtime variables in the Vercel project settings. Do not commit real secrets.
