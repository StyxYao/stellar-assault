#!/bin/bash
# Stand-alone proof only. Never replace a game cutscene with the test render.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p docs/qa30
test -s build/strata-proof-c/frame95.png
ffmpeg -y -hide_banner -loglevel error -framerate 24 -start_number 0 -i 'build/strata-proof-c/frame%02d.png' -filter_complex '[0:v]format=gbrp,split[a][b];[b]lutrgb=r=max(0\,val-166):g=max(0\,val-166):b=max(0\,val-166),gblur=sigma=6[glow];[a][glow]blend=all_mode=screen:all_opacity=0.72,vignette=PI/5,format=yuv420p[v]' -map '[v]' -frames:v 96 -c:v libx264 -preset medium -crf 15 -an -movflags +faststart docs/qa30/Strata-Blender-Previs.mp4
frames=$(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 docs/qa30/Strata-Blender-Previs.mp4)
test "$frames" -eq 96
