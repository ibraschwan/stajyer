"""Persistent MLX Whisper worker for Stajyer.

Loads the model once, then reads JSON requests from stdin, one per line:
  {"id": 1, "path": "/tmp/chunk.f32", "language": "tr" | null}
The file holds raw little-endian float32 mono PCM at 16 kHz.
Writes one JSON line per request: {"id": 1, "text": "...", "language": "tr"} or {"id": 1, "error": "..."}.
"""
import json
import os
import sys

os.environ.setdefault("HF_HUB_OFFLINE", "1")

import numpy as np  # noqa: E402
import mlx_whisper  # noqa: E402

MODEL = sys.argv[1]


def run(audio, language, prompt=None):
    return mlx_whisper.transcribe(
        audio,
        path_or_hf_repo=MODEL,
        language=language or None,
        initial_prompt=prompt or None,
        condition_on_previous_text=False,
        no_speech_threshold=0.6,
        verbose=None,
    )


# Warm up: load weights and compile kernels before the first real chunk.
try:
    run(np.zeros(16000, dtype=np.float32), "en")
    print(json.dumps({"ready": True, "model": MODEL}), flush=True)
except Exception as e:  # pragma: no cover
    print(json.dumps({"ready": False, "error": str(e)}), flush=True)
    sys.exit(1)

for line in sys.stdin:
    line = line.strip()
    if not line:
        continue
    req = json.loads(line)
    try:
        audio = np.fromfile(req["path"], dtype="<f4")
        r = run(audio, req.get("language"), req.get("prompt"))
        # Drop segments Whisper likely invented: highly repetitive text ("the the the…")
        # or low-confidence text over near-silence.
        segs = [
            s for s in r.get("segments", [])
            if s.get("compression_ratio", 0) <= 2.4
            and not (s.get("no_speech_prob", 0) > 0.5 and s.get("avg_logprob", 0) < -0.8)
            and s.get("avg_logprob", 0) > -1.2
        ]
        text = " ".join(s["text"].strip() for s in segs).strip() if segs else ""
        print(json.dumps({"id": req["id"], "text": text, "language": r.get("language")}), flush=True)
    except Exception as e:
        print(json.dumps({"id": req["id"], "error": str(e)}), flush=True)
