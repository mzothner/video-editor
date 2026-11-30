#!/usr/bin/env python3
"""Cut the speaker out of every frame: writes a greyscale mask video (white = person) the same length and
frame rate as the input, at half size. compose.py uses it for "pop", where the head and hands break out of
the speaker's card.

usage: python3 segment.py <cut.mp4> <mask.mp4> [fps=30]

Needs mediapipe 0.10.x, which bundles the selfie segmentation model (Apache-2.0), on Python 3.12 or older:
  uv venv -p 3.12 .venv-seg && uv pip install -p .venv-seg/bin/python "mediapipe==0.10.14" numpy
The mask is smoothed over time (so the edge doesn't shimmer) and slightly softened at the edge.
"""
import json, subprocess, sys

import mediapipe as mp
import numpy as np

src, out = sys.argv[1], sys.argv[2]
fps = sys.argv[3] if len(sys.argv) > 3 else "30"
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                  "-of", "json", src], capture_output=True, text=True, check=True).stdout)["streams"][0]
W, H = info["width"] // 2 // 2 * 2, info["height"] // 2 // 2 * 2
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"fps={fps},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                       stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}", "-r", fps, "-i", "-",
                        "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)  # 0: the portrait model, for people close to camera
prev, n = None, 0
while True:
    b = dec.stdout.read(W * H * 3)
    if len(b) < W * H * 3:
        break
    m = seg.process(np.frombuffer(b, np.uint8).reshape(H, W, 3)).segmentation_mask.astype(np.float32)
    prev = m if prev is None else 0.55 * m + 0.45 * prev            # temporal smoothing
    hard = np.clip((prev - 0.35) / 0.3, 0, 1)                        # a firm edge with a short soft ramp
    enc.stdin.write((hard * 255).astype(np.uint8).tobytes())
    n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print(f"{n} frames -> {out}")
