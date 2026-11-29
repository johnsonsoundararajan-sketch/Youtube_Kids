# Local Setup Guide for Bible Kids Video Creator

This guide explains how to run **Bible Kids Video Creator** locally with **Ollama** as the primary local AI provider and local TTS fallback.

---

## Prerequisites

1. **Node.js** (v18+ recommended)
2. **Ollama** installed locally ([ollama.com](https://ollama.com))
3. **FFmpeg & FFprobe** installed and available in your system PATH.

---

## 1. Start Ollama Local AI

Make sure Ollama is running and pull the default local model (`qwen2.5:3b`):

```powershell
# Start Ollama service (if not already running in background)
ollama serve

# In a separate PowerShell window, pull and run qwen2.5:3b
ollama run qwen2.5:3b
```

---

## 2. Environment Configuration

Copy or create `.env` in the root workspace directory:

```env
PORT=3000
NODE_ENV=development
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
# Optional Piper TTS: set both values when Piper is installed
# PIPER_PATH=C:\Tools\Piper\piper.exe
# PIPER_MODEL=C:\Tools\Piper\voices\en_US-lessac-medium.onnx
```

---

## 3. Running the Application Locally (Windows PowerShell)

Open PowerShell in the project directory and run:

```powershell
# Install dependencies
npm install

# Build and start development server (runs Express backend on port 3000 + Vite dev middleware)
npm run dev
```

Open your browser at **`http://localhost:3000`**.

### Google / YouTube sign-in

In Firebase Console, enable Google under **Authentication > Sign-in method** and make sure `localhost` is listed under **Authentication > Settings > Authorized domains**. Use `http://localhost:3000` for local development; `127.0.0.1` is a separate domain and may need to be added separately. For a deployed app, add its hostname to the authorized domains list (without the protocol or port).

---

## 4. Verification & Testing

- **Image Story Workflow**: Click **Generate Image Story**, upload a scene image, and click **Create Video from Uploaded Images**. The local synthesis and FFmpeg encoder will generate a fully synchronized H.264 + AAC-LC MP4 video complete with narration and background music.
- **AI Provider**: The application uses local Ollama (`qwen2.5:3b`) for story generation and animation planning. No cloud AI key or paid API is used.
- **Voice**: Piper is used when `PIPER_PATH` and `PIPER_MODEL` are configured. If Piper is unavailable, the app uses a safe local synthesized narration fallback.
- **Animation**: Phaser previews scenes in-browser. Rive's local canvas runtime is included for `.riv` character assets; characters use the existing layered/procedural fallback when no Rive file is assigned.
