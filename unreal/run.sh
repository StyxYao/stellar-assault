#!/usr/bin/env bash
# Run as the editor owner, inside an unpacked clean trial project.
set -euo pipefail
cd "$(dirname "$0")"
: "${UE_EDITOR:?Set UE_EDITOR to the absolute UnrealEditor path}"
test -x "$UE_EDITOR"
test ! -e Content/Trial17 || { echo 'Use a clean copy of the trial project'; exit 2; }
mkdir -p Saved
"$UE_EDITOR" "$PWD/StationTrial.uproject" -unattended -nosound -RenderOffscreen -stdout -FullStdOutLogOutput "-ExecutePythonScript=$PWD/Content/Python/stage17.py" 2>&1 | tee Saved/stage17.log
grep -F 'STATION17_READY /Game/Trial17/OrbitalApproach meshes=15' Saved/stage17.log
test -s Content/Trial17/OrbitalApproach.umap
