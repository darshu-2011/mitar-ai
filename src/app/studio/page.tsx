"use client";

import { Download, ImagePlus, LoaderCircle, RotateCcw, Sparkles, Upload, Video, WandSparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { AppHeader } from "../components/AppHeader";

type StudioTab = "image" | "photo" | "video" | "storyboard";

export default function StudioPage() {
  const [tab, setTab] = useState<StudioTab>("image");
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [model, setModel] = useState("gemini-2.5-flash");
  const [result, setResult] = useState("");
  const [generatedImage, setGeneratedImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("mitra-edit.png");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [crop, setCrop] = useState(false);
  const [video, setVideo] = useState("");
  const [videoName, setVideoName] = useState("");
  const [videoDuration, setVideoDuration] = useState(1);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [caption, setCaption] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const requestedTab = window.location.hash === "#video" ? "video" : null;
    const timer = requestedTab ? window.setTimeout(() => setTab(requestedTab), 0) : undefined;
    return () => { if (timer) window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!video) return;
    return () => URL.revokeObjectURL(video);
  }, [video]);

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo);
  }, [photo]);

  async function generate() {
    setBusy(true);
    setError("");
    setResult("");
    setGeneratedImage("");
    try {
      const response = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: tab === "image" ? "image" : "storyboard",
          prompt,
          aspectRatio,
          model,
        }),
      });
      const data = await response.json() as { image?: string; text?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "The studio request failed. Please try again.");
      if (data.image) setGeneratedImage(data.image);
      if (data.text) setResult(data.text);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The studio request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function loadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file to edit.");
      return;
    }
    setError("");
    setPhotoName(file.name.replace(/\.[^.]+$/, "") + "-mitra.png");
    setPhoto(URL.createObjectURL(file));
  }

  function downloadEditedPhoto() {
    if (!photo) return;
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) {
        setError("Your browser could not prepare the edited image for download.");
        return;
      }
      const width = crop ? Math.min(image.naturalWidth, image.naturalHeight) : image.naturalWidth;
      const height = crop ? width : image.naturalHeight;
      canvas.width = rotation % 180 ? height : width;
      canvas.height = rotation % 180 ? width : height;
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((rotation * Math.PI) / 180);
      context.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
      const sourceX = crop ? (image.naturalWidth - width) / 2 : 0;
      const sourceY = crop ? (image.naturalHeight - height) / 2 : 0;
      context.drawImage(image, sourceX, sourceY, width, height, -width / 2, -height / 2, width, height);
      const anchor = document.createElement("a");
      anchor.download = photoName;
      anchor.href = canvas.toDataURL("image/png");
      anchor.click();
    };
    image.onerror = () => setError("Could not load this image for editing.");
    image.src = photo;
  }

  function loadVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Choose a video file to preview.");
      return;
    }
    setError("");
    if (video) URL.revokeObjectURL(video);
    setVideo(URL.createObjectURL(file));
    setVideoName(file.name);
    setVideoDuration(1);
    setTrimStart(0);
    setTrimEnd(0);
  }

  function playTrimmedVideo() {
    const player = videoRef.current;
    if (!player) return;
    const end = trimEnd > trimStart ? trimEnd : player.duration;
    if (player.currentTime < trimStart || player.currentTime >= end) player.currentTime = trimStart;
    player.playbackRate = speed;
    void player.play();
  }

  const tabs: { id: StudioTab; label: string; icon: typeof ImagePlus }[] = [
    { id: "image", label: "AI Image", icon: ImagePlus },
    { id: "photo", label: "Photo editor", icon: WandSparkles },
    { id: "video", label: "Video editor", icon: Video },
    { id: "storyboard", label: "AI storyboard", icon: Sparkles },
  ];

  return (
    <main className="app-shell">
      <AppHeader />
      <div className="workspace-heading"><Link href="/" className="back-link">← Home</Link><span className="eyebrow">MITRA CREATIVE SPACE</span></div>
      <section className="studio-intro"><span className="eyebrow">IMAGINE · MAKE · REFINE</span><h1>Your ideas, in the making.</h1><p>Bring a spark of an idea. Shape it into something that feels like yours.</p></section>
      <div className="studio-tabs" role="tablist" aria-label="Creative studio tools">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => { setTab(id); setError(""); setResult(""); }}><Icon size={16} />{label}</button>)}
      </div>

      {tab === "image" && <section className="studio-workspace">
        <div className="studio-controls"><div className="field-heading"><span className="tool-icon"><ImagePlus size={19} /></span><div><h2>AI Image Generator</h2><p>Describe a scene. Get an original image.</p></div></div><label className="field-label" htmlFor="image-prompt">YOUR PROMPT</label><textarea id="image-prompt" className="studio-textarea" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="A quiet greenhouse at golden hour, sunlight through the leaves, soft film photography…" rows={5} maxLength={3000} /><div className="form-row"><label className="field-label" htmlFor="aspect-ratio">ASPECT RATIO</label><select id="aspect-ratio" value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value)}><option>1:1</option><option>3:2</option><option>2:3</option><option>16:9</option><option>9:16</option></select></div><button className="button button-primary full-button" disabled={!prompt.trim() || busy} onClick={() => void generate()}>{busy ? <><LoaderCircle className="spin" size={17} /> Creating…</> : <><Sparkles size={17} /> Generate image</>}</button><p className="privacy-hint">Your prompt is sent securely to the configured image service.</p></div>
        <div className="studio-preview image-preview">{generatedImage ? <><Image unoptimized width={1024} height={1024} src={generatedImage} alt={`AI-generated image: ${prompt}`} /><a className="button button-secondary download-image" href={generatedImage} download="mitra-ai-image.png"><Download size={16} /> Download image</a></> : <div className="empty-preview"><span className="preview-mark"><ImagePlus size={25} /></span><strong>Your next idea starts here</strong><span>Generated artwork will appear in this space.</span></div>}</div>
      </section>}

      {tab === "photo" && <section className="studio-workspace editor-workspace">
        <div className="studio-controls"><div className="field-heading"><span className="tool-icon"><WandSparkles size={19} /></span><div><h2>Photo Editor</h2><p>Private, in-browser adjustments.</p></div></div><label className="upload-button button button-secondary"><Upload size={16} /> Choose a photo<input type="file" accept="image/*" onChange={loadPhoto} /></label>{photo && <><label className="range-control"><span>Brightness <b>{brightness}%</b></span><input type="range" min="25" max="200" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} /></label><label className="range-control"><span>Contrast <b>{contrast}%</b></span><input type="range" min="25" max="200" value={contrast} onChange={(event) => setContrast(Number(event.target.value))} /></label><div className="photo-tools"><button className="button button-secondary" onClick={() => setRotation((value) => (value + 90) % 360)}><RotateCcw size={15} /> Rotate</button><button className={`button ${crop ? "button-primary" : "button-secondary"}`} onClick={() => setCrop(!crop)}>Crop square</button></div><button className="button button-primary full-button" onClick={downloadEditedPhoto}><Download size={16} /> Download edited photo</button></>}<p className="privacy-hint">Photo editing happens in your browser. The image is not uploaded.</p></div>
        <div className="studio-preview photo-preview">{photo ? <Image unoptimized width={1200} height={900} src={photo} alt="Photo editing preview" style={{ filter: `brightness(${brightness}%) contrast(${contrast}%)`, transform: `rotate(${rotation}deg)`, aspectRatio: crop ? "1 / 1" : undefined, objectFit: crop ? "cover" : "contain" }} /> : <div className="empty-preview"><span className="preview-mark"><Upload size={23} /></span><strong>Drop in a photo</strong><span>Choose an image to start editing.</span></div>}</div>
      </section>}

      {tab === "video" && <section className="studio-workspace editor-workspace">
        <div className="studio-controls"><div className="field-heading"><span className="tool-icon"><Video size={19} /></span><div><h2>Video Editor</h2><p>Preview a trim and caption treatment.</p></div></div><label className="upload-button button button-secondary"><Upload size={16} /> Choose a video<input type="file" accept="video/*" onChange={loadVideo} /></label>{video && <><div className="range-control"><span>Trim start <b>{trimStart.toFixed(1)}s</b></span><input type="range" min="0" max={Math.max(videoDuration, 1)} step="0.1" value={trimStart} onChange={(event) => setTrimStart(Number(event.target.value))} /></div><div className="range-control"><span>Trim end <b>{trimEnd ? `${trimEnd.toFixed(1)}s` : "end"}</b></span><input type="range" min={trimStart} max={Math.max(videoDuration, 1)} step="0.1" value={trimEnd || videoDuration} onChange={(event) => setTrimEnd(Number(event.target.value))} /></div><label className="field-label" htmlFor="video-speed">PLAYBACK SPEED</label><select id="video-speed" value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value={0.5}>0.5× slower</option><option value={0.75}>0.75×</option><option value={1}>1× normal</option><option value={1.25}>1.25×</option><option value={1.5}>1.5× faster</option><option value={2}>2× faster</option></select><label className="field-label" htmlFor="caption-text">CAPTION OVERLAY</label><input id="caption-text" className="text-input" value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="A moment worth keeping…" /><button className="button button-primary full-button" onClick={playTrimmedVideo} disabled={!video}>Preview edit</button></>}<p className="privacy-hint">Video controls are a local preview; the source file stays on your device.</p></div>
        <div className="studio-preview video-preview">{video ? <div className="video-frame"><video ref={videoRef} src={video} controls onLoadedMetadata={(event) => { setVideoDuration(event.currentTarget.duration); setTrimEnd(event.currentTarget.duration); }} onTimeUpdate={(event) => { if (trimEnd > trimStart && event.currentTarget.currentTime >= trimEnd) event.currentTarget.pause(); }} onError={() => setError("The selected video could not be played by this browser.")} />{caption && <div className="video-caption">{caption}</div>}</div> : <div className="empty-preview"><span className="preview-mark"><Video size={24} /></span><strong>Make every frame count</strong><span>Choose a clip for a private, local preview.</span></div>}</div>
      </section>}

      {tab === "storyboard" && <section className="studio-workspace">
        <div className="studio-controls"><div className="field-heading"><span className="tool-icon"><Sparkles size={19} /></span><div><h2>AI Video Storyboard</h2><p>Turn a concept into a scene-by-scene plan.</p></div></div><label className="field-label" htmlFor="story-prompt">YOUR VIDEO IDEA</label><textarea id="story-prompt" className="studio-textarea" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="A young botanist finds a tiny garden growing inside an abandoned train station…" rows={5} maxLength={3000} /><label className="field-label" htmlFor="story-model">STORYBOARD MODEL</label><select id="story-model" value={model} onChange={(event) => setModel(event.target.value)}><option value="gemini-2.5-flash">Gemini 2.5 Flash</option><option value="gemini-omni-1.2-flash">Gemini Omni 1.2 Flash</option></select><button className="button button-primary full-button" disabled={!prompt.trim() || busy} onClick={() => void generate()}>{busy ? <><LoaderCircle className="spin" size={17} /> Planning scenes…</> : <><Sparkles size={17} /> Build storyboard</>}</button><p className="privacy-hint">Requires API access to the selected Gemini model. Configure it on your server.</p></div>
        <div className={`studio-preview storyboard-preview ${result ? "has-result" : ""}`}>{result ? <pre>{result}</pre> : <div className="empty-preview"><span className="preview-mark"><Video size={24} /></span><strong>From a spark to a sequence</strong><span>Your scene plan and generation prompts will appear here.</span></div>}</div>
      </section>}

      {error && <div className="studio-error" role="alert">{error}</div>}
      {videoName && tab === "video" && <p className="file-name">Editing locally: {videoName}</p>}
      <footer className="dashboard-footer"><span>MITRA AI <span className="footer-separator">/</span> by MITRA Technologies</span><Link href="/privacy">Privacy</Link></footer>
    </main>
  );
}
