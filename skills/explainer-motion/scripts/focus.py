#!/usr/bin/env python3
"""Measure the speaker's eye line from the person mask (segment.py), for "focus" in the timeline.
usage: python3 focus.py mask.mp4      -> prints [x, y] as fractions of the frame

It finds the top of the head (the first mask row in the middle third of the frame) on 12 frames spread through
the video, takes the median, and puts the eyes EYES_BELOW_CROWN of the frame height below it. That offset was
measured on a phone selfie at a desk, 1080x1920, where the framing was right (2026-12); a guessed focus had put
the whole head inside the pop-out card. Check one frame afterwards: the eyes should sit at the card's eye line.
"""
import json, subprocess, sys

import numpy as np

EYES_BELOW_CROWN = 0.123
path = sys.argv[1]
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration",
                                  "-of", "json", path], capture_output=True, text=True, check=True).stdout)
w, h = info["streams"][0]["width"], info["streams"][0]["height"]
dur = float(info["format"]["duration"])
tops, centres = [], []
for i in range(12):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{dur * (i + 0.5) / 12:.2f}", "-i", path, "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    m = np.frombuffer(raw, np.uint8)[: w * h].reshape(h, w) > 128
    rows = np.nonzero(m[:, w // 3: 2 * w // 3].sum(1) > w // 60)[0]
    if len(rows):
        top = rows[0]
        tops.append(top / h)
        band = np.nonzero(m[top: top + h // 10].any(0))[0]   # the head's left and right edges just below the crown
        if len(band):
            centres.append((band[0] + band[-1]) / 2 / w)
if not tops:
    sys.exit("no person found in the mask")
print(json.dumps([round(float(np.median(centres)), 3), round(float(np.median(tops)) + EYES_BELOW_CROWN, 3)]))
