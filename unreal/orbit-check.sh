#!/usr/bin/env bash
# Run as the project owner. Does not acquire or shut down cloud resources.
set -euo pipefail
cd "$(dirname "$0")"
test "$(id -u)" != 0
: "${UE_EDITOR:=/opt/UE59/Engine/Binaries/Linux/UnrealEditor}"
test -x "$UE_EDITOR"
test -s Content/Orbital18/Approach.umap
test -s DockAssets/catalog.json
if pgrep -u "$(id -u)" -x UnrealEditor >/dev/null; then
  echo "Close the existing editor before testing." >&2
  exit 2
fi
mkdir -p Saved
log="$(mktemp Saved/check18.XXXXXXXX)"
echo "$log"
started=$(date +%s)
if ! SA_PROOF=1 bash flight.sh cinema18 > "$log" 2>&1; then
  tail -40 "$log"; exit 1
fi
grep -F 'DOCK18 CINEMA_OK 10' "$log"
python3 - "$started" <<'PY'
import sys,struct
from pathlib import Path
files=[Path('Saved','Flyby18','proof%04d.png'%i) for i in [0,45,112,148,197,217,220,228,233,240]]
for f in files:
    assert f.stat().st_mtime>=int(sys.argv[1])
    b=f.read_bytes()
    assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(1920,1080) and b[-8:]==b'IEND\xaeB`\x82', f
print("PASS 10 frames, 1920x1080")
PY
