#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${UE_EDITOR:=/opt/UE59/Engine/Binaries/Linux/UnrealEditor}"
test -x "$UE_EDITOR"
test "$(id -u)" != 0
mkdir -p Saved
case "${1:-stage18}" in
  stage18|shoot18|probe18|cinema18|salvo20|reef21|lantern23|kiln24|arrival25|ark26|iris27|corona29|strata30|pulse31|optical32) mission=${1:-stage18} ;;
  *) exit 2 ;;
esac
options=(-unattended -nosound -NoSplash -NoP4 -NoLiveCoding -stdout -FullStdOutLogOutput -ResX=1920 -ResY=1080 -windowed "-ExecutePythonScript=$PWD/Content/Python/$mission.py")
if [[ "$mission" == lantern23 || "$mission" == kiln24 || "$mission" == arrival25 || "$mission" == ark26 || "$mission" == iris27 || "$mission" == corona29 || "$mission" == strata30 ]]; then
  export SA_TAKE="${SA_TAKE:-take-$(date -u +%Y%m%d-%H%M%S)-$$}"
  [[ "$SA_TAKE" =~ ^[A-Za-z0-9_-]+$ ]] || exit 2
  [[ "${SA_SAMPLES:-1}" =~ ^(1|3)$ ]] || exit 2
  if [[ "$mission" == strata30 ]]; then
    echo "STRATA30 ${SA_WORK:-Saved/Strata30}/$SA_TAKE"
  elif [[ "$mission" == iris27 ]]; then
    echo "IRIS27 ${SA_WORK:-Saved/Iris27}/$SA_TAKE"
  elif [[ "$mission" == ark26 ]]; then
    echo "ARK26 ${SA_WORK:-Saved/Ark26}/$SA_TAKE"
  else
    echo "LANTERN23 Saved/Lantern23/$SA_TAKE"
  fi
  # Keep the existing shots on their original settings. Avoid the cost of
  # distance-field rebuilds during proof runs and on other missions.
  options+=("-ini:Engine:[SystemSettings]:r.SSR.Quality=4,[SystemSettings]:r.Tonemapper.Sharpen=0.22,[SystemSettings]:r.MaxAnisotropy=16,[SystemSettings]:r.BloomQuality=5,[SystemSettings]:r.TSR.History.ScreenPercentage=100")
fi
if test -x /opt/ue-probe/run-ue; then
  exec /opt/ue-probe/run-ue offscreen "$UE_EDITOR" "$PWD/StationTrial.uproject" "${options[@]}"
fi
exec "$UE_EDITOR" "$PWD/StationTrial.uproject" -RenderOffscreen -vulkan "${options[@]}"
