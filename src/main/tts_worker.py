"""Persistent Piper TTS worker for Stajyer (local, offline voice).

stdin, one JSON per line:  {"id": 1, "model": "/path/voice.onnx", "text": "...", "out": "/tmp/x.wav", "rate": 1.0}
stdout, one JSON per line: {"id": 1, "ok": true} or {"id": 1, "error": "..."}; first line {"ready": true}
"""
import json
import sys
import wave

try:
    from piper_tts import PiperVoice, SynthesisConfig  # piper >= 2
except ImportError:  # piper 1.x
    from piper import PiperVoice, SynthesisConfig

voices = {}


def voice(path):
    if path not in voices:
        voices[path] = PiperVoice.load(path)
    return voices[path]


print(json.dumps({"ready": True}), flush=True)
for line in sys.stdin:
    line = line.strip()
    if not line:
        continue
    req = json.loads(line)
    try:
        cfg = SynthesisConfig(length_scale=1.0 / float(req.get("rate") or 1.0), noise_scale=0.6, noise_w_scale=0.8)
        with wave.open(req["out"], "wb") as w:
            voice(req["model"]).synthesize_wav(req["text"], w, syn_config=cfg)
        print(json.dumps({"id": req["id"], "ok": True}), flush=True)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"id": req["id"], "error": str(e)}), flush=True)
