import asyncio
import base64
import json
import sys
import tempfile
from pathlib import Path

import edge_tts

if hasattr(sys.stdin, "reconfigure"):
    sys.stdin.reconfigure(encoding="utf-8")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

SUPPORTED = {
    "ta-IN-ValluvarNeural",
    "ta-IN-PallaviNeural",
    "en-US-AndrewNeural",
    "en-US-BrianNeural",
    "en-US-GuyNeural",
    "en-IN-PrabhatNeural",
    "en-GB-RyanNeural",
    "en-US-AvaNeural",
    "en-US-EmmaNeural",
    "en-IN-NeerjaNeural",
    "en-GB-SoniaNeural",
}


async def available_voices():
    voices = await edge_tts.list_voices()
    return [
        {
            "id": voice["ShortName"],
            "locale": voice["Locale"],
            "gender": voice["Gender"],
            "name": voice["FriendlyName"],
        }
        for voice in voices
        if voice["ShortName"] in SUPPORTED
    ]


def prosody(value, suffix):
    sign = "+" if value >= 0 else ""
    return f"{sign}{value}{suffix}"


async def synthesize(request):
    voice = request.get("voice")
    text = request.get("text")
    if voice not in SUPPORTED:
        raise ValueError("Unsupported voice ID.")
    if not isinstance(text, str) or not text.strip() or len(text) > 4000:
        raise ValueError("Enter narration text between 1 and 4000 characters.")

    rate = request.get("rate", -5)
    pitch = request.get("pitch", 0)
    volume = request.get("volume", 0)
    for label, value, low, high in (
        ("rate", rate, -50, 50),
        ("pitch", pitch, -50, 50),
        ("volume", volume, -50, 50),
    ):
        if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
            raise ValueError(f"{label} must be an integer from {low} to {high}.")

    current = {item["id"] for item in await available_voices()}
    if voice not in current:
        raise ValueError("That voice is not currently available from the provider. Refresh voices and retry.")

    with tempfile.TemporaryDirectory(prefix="triple-circuit-tts-") as directory:
        output = Path(directory) / "preview.mp3"
        await edge_tts.Communicate(
            text,
            voice,
            rate=prosody(rate, "%"),
            pitch=prosody(pitch, "Hz"),
            volume=prosody(volume, "%"),
        ).save(str(output))
        audio = output.read_bytes()
        if len(audio) < 100 or not (
            audio[:3] == b"ID3"
            or audio[0] == 0xFF and audio[1] & 0xE0 == 0xE0
        ):
            raise RuntimeError("The provider returned an invalid MP3 file.")
        return {"audio": base64.b64encode(audio).decode("ascii")}


async def main():
    request = json.load(sys.stdin)
    if request.get("action") == "voices":
        return {"voices": await available_voices()}
    if request.get("action") == "synthesize":
        return await synthesize(request)
    raise ValueError("Unknown Edge TTS bridge action.")


try:
    print(json.dumps(asyncio.run(main()), ensure_ascii=False))
except Exception as error:
    print(json.dumps({"error": str(error)}, ensure_ascii=False))
    sys.exit(1)
