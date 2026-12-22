#!/usr/bin/env bash
# Bygger Pixelcity (iOS) hemma utan Mac – hela kedjan från spelkoden till ett VALID bygge i TestFlight.
# Körs i WSL Ubuntu, från repot:
#   bash ios-linux/bygg.sh pixelcity [version] [--utan-uppladdning] [--bygge <nr>] [--hoppa-over-windows]
#   t.ex.  bash ios-linux/bygg.sh pixelcity 1.8                     Pixelcity 1.8, nästa lediga byggnummer, laddas upp
#          bash ios-linux/bygg.sh pixelcity 1.8 --utan-uppladdning  stannar vid den signerade ipa:n
#   Utan version: app/package.json appVersion. --bygge tvingar byggnumret,
#   --hoppa-over-windows återanvänder app/ios/App/App från förra körningen.
# Från Windows (PowerShell):  wsl.exe -d Ubuntu -- bash /mnt/c/GamesProjects/snabbfilen/ios-linux/bygg.sh pixelcity 1.8
#   (från Git Bash: sätt MSYS_NO_PATHCONV=1 först, annars blir /mnt/c/… en Windows-sökväg)
# Ersätter Codemagic (codemagic.yaml, app/tools/codemagic.mjs), som inte används längre (Carl 2026-12-13).
#
# Steg (stannar med «STOPP: …» och felkod vid första fel):
#   1. Windows (cmd.exe → Windows-node):  cd app && npm ci && node build.mjs && npx cap sync ios
#      (cap sync skriver om app/ios/App/CapApp-SPM/Package.swift med alla plugins – committa inte det i onödan)
#   2. nästa lediga byggnummer:  node.exe ios-linux/asc-xtool.mjs nasta
#   3. bash ios-linux/forbered.sh <version> <bygge>         → ~/xt/Pixelcity (SwiftPM-projekt ur ios-linux/mall/)
#   4. cd ~/xt/Pixelcity && xtool dev build --configuration release
#      → ~/xt/Pixelcity/xtool/Pixelcity.app (osignerad för App Store; paketera.sh signerar)
#   5. node.exe ios-linux/asc-xtool.mjs signering <~/xt/sign/pixelcity>   (cert.der + profil.mobileprovision)
#   6. bash ios-linux/paketera.sh ~/xt/sign/pixelcity <privat nyckel>  → ~/xt/ut-Pixelcity/Pixelcity.ipa
#      Nyckeln: %USERPROFILE%\.secrets\apple-dist-8bitcat.key (/mnt/c/Users/<du>/.secrets/…), läses bara av rcodesign.
#   7. node.exe ios-linux/asc-xtool.mjs ladda-upp <ipa> <version> <bygge>   (hoppas över med --utan-uppladdning)
#   8. node.exe ios-linux/asc-xtool.mjs bygge <version> <bygge> --vanta   tills VALID (max 45 min)
#
# Verktygen i WSL (env.sh lägger ~/bin först i PATH):
#   xtool ~/bin/xtool · accord ~/bin/accord · rcodesign ~/bin/rcodesign · swift via swiftly
#   iOS-SDK ~/.swiftpm/swift-sdks/darwin.artifactbundle · python3, rsync, zip, strings i Ubuntu;
#   Node finns bara på Windows (node.exe/npm via WSL-interop).
# asc-xtool.mjs körs med Windows-node eftersom ASC-nyckeln och .secrets ligger på Windows. Skriver aldrig ut nycklar.
set -euo pipefail

HAR=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HAR/.." && pwd)
anv() { sed -n '3,9p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }

VARIANT='' VERSION='' UPPLADDNING=1 NR='' WINDOWS=1
while [ $# -gt 0 ]; do
  case "$1" in
    --utan-uppladdning) UPPLADDNING=0 ;;
    --bygge) NR=${2:?--bygge kräver ett nummer}; shift ;;
    --hoppa-over-windows) WINDOWS=0 ;;
    -h|--help) anv ;;
    -*) echo "okänd flagga $1"; anv ;;
    *) if [ -z "$VARIANT" ] && ! [[ "$1" =~ ^[0-9] ]]; then VARIANT=$1; elif [ -z "$VERSION" ]; then VERSION=$1; else echo "för många argument: $1"; anv; fi ;;
  esac
  shift
done
VARIANT=${VARIANT:-pixelcity}
if [ -z "$VERSION" ]; then
  VERSION=$(python3 -c "import json,sys; p=json.load(open(sys.argv[1],encoding='utf-8')); print((p.get('appVersions') or {}).get(sys.argv[2]) or p['appVersion'])" \
    "$REPO/app/package.json" "$VARIANT") || { echo "STOPP: ingen version given och ingen i app/package.json"; exit 1; }
  echo "version ur app/package.json: $VERSION"
fi
[[ "$VERSION" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]] || { echo "STOPP: versionen «$VERSION» ska se ut som 1.1 eller 1.1.0"; exit 1; }
[ -z "$NR" ] || [[ "$NR" =~ ^[0-9]+$ ]] || { echo "STOPP: --bygge ska vara ett heltal"; exit 1; }

. "$HAR/variant.sh" "$VARIANT"
. "$HAR/env.sh"

STEG='start'
steg() { STEG=$1; echo; echo "==> $STEG"; }
stopp() { echo; echo "STOPP i steget «$STEG»: $*" >&2; exit 1; }
trap 'rc=$?; [ $rc -eq 0 ] || [ "$STEG" = start ] || echo "STOPP: steget «$STEG» misslyckades (felkod $rc)" >&2; exit $rc' EXIT

for v in xtool accord rcodesign swift python3 rsync zip strings wslpath cmd.exe node.exe; do
  command -v "$v" >/dev/null || stopp "saknar $v i PATH (kör i WSL Ubuntu; env.sh lägger till ~/bin och swiftly)"
done

# Windows-sökvägar: cmd.exe kan inte stå i en Linux-katalog, så kör från /mnt/c och pushd (klarar även \\wsl.localhost\…)
WINHOME=$(cd /mnt/c && cmd.exe /c 'echo %USERPROFILE%' 2>/dev/null | tr -d '\r')
NYCKEL=${NYCKEL:-$(wslpath -u "$WINHOME")/.secrets/apple-dist-8bitcat.key}
[ -r "$NYCKEL" ] || stopp "hittar inte den privata nyckeln (%USERPROFILE%\\.secrets\\apple-dist-8bitcat.key)"
ASC=$(wslpath -w "$HAR/asc-xtool.mjs")
asc() { (cd /mnt/c && node.exe "$ASC" "$@" --variant "$VARIANT") | tr -d '\r'; }
PROJ="$HOME/xt/$APPNAMN"
SIGN="$HOME/xt/sign/$VARIANT"
IPA="$HOME/xt/ut-$APPNAMN/$APPNAMN.ipa"

echo "Bygger $NAMN ($BUNDLE, app $APPID) version $VERSION$([ $UPPLADDNING = 1 ] || echo ', utan uppladdning')"

if [ $WINDOWS = 1 ]; then
  steg "1/8 Windows: npm ci, build.mjs, cap sync ios"
  APPW=$(wslpath -w "$REPO/app")
  (cd /mnt/c && cmd.exe /c "pushd $APPW && npm ci && node build.mjs && npx cap sync ios") \
    || stopp "Windows-stegen misslyckades (se utskriften ovan)"
else
  steg "1/8 Windows-stegen hoppas över (--hoppa-over-windows)"
fi
grep -q "\"$BUNDLE\"" "$REPO/app/ios/App/App/capacitor.config.json" || stopp "app/ios/App/App/capacitor.config.json är inte $BUNDLE"

steg "2/8 byggnummer"
if [ -z "$NR" ]; then
  NR=$(asc nasta | tail -1) || stopp "kunde inte läsa byggnumren i App Store Connect"
  [[ "$NR" =~ ^[0-9]+$ ]] || stopp "konstigt byggnummer från ASC: «$NR»"
  echo "nästa lediga byggnummer: $NR"
else
  echo "byggnummer givet: $NR"
fi

steg "3/8 forbered.sh $VERSION $NR $VARIANT"
bash "$HAR/forbered.sh" "$VERSION" "$NR" "$VARIANT"

steg "4/8 xtool dev build --configuration release"
rm -rf "$PROJ/xtool/$APPNAMN.app"
(cd "$PROJ" && xtool dev build --configuration release) || stopp "xtool-bygget misslyckades"
# (xtool sätter inte x-biten på binären i WSL – det gör inget, iOS bryr sig inte om den i ipa:n)
[ -s "$PROJ/xtool/$APPNAMN.app/$APPNAMN" ] || stopp "xtool gav ingen $PROJ/xtool/$APPNAMN.app/$APPNAMN"

steg "5/8 signeringsfiler från App Store Connect"
mkdir -p "$SIGN"
rm -f "$SIGN/cert.der" "$SIGN/profil.mobileprovision"
asc signering "$(wslpath -w "$SIGN")" || stopp "asc-xtool.mjs signering misslyckades"
[ -s "$SIGN/cert.der" ] && [ -s "$SIGN/profil.mobileprovision" ] || stopp "cert.der/profil.mobileprovision saknas i $SIGN"

steg "6/8 paketera.sh (asset-katalog, Info.plist, SDK-version, signering, ipa)"
PLOG="$HOME/xt/paketera-$VARIANT.log"
if ! bash "$HAR/paketera.sh" "$SIGN" "$NYCKEL" "$VARIANT" > "$PLOG" 2>&1; then
  tail -30 "$PLOG"; stopp "paketera.sh misslyckades (hela loggen: $PLOG)"
fi
grep -vE 'Assets\.car|AppIcon[0-9]' "$PLOG" || true
[ -s "$IPA" ] || stopp "ingen ipa i $IPA"

# kontroller på den färdiga appen: id, version, signatur och att pluginklasserna finns kvar (dead_strip)
APPD="$HOME/xt/ut-$APPNAMN/Payload/$APPNAMN.app"
python3 - "$APPD/Info.plist" "$BUNDLE" "$VERSION" "$NR" <<'PY' || stopp "Info.plist i appen stämmer inte"
import plistlib, sys
i = plistlib.load(open(sys.argv[1], 'rb'))
fel = [f'{k}={i.get(k)!r} (väntat {v!r})' for k, v in
       [('CFBundleIdentifier', sys.argv[2]), ('CFBundleShortVersionString', sys.argv[3]), ('CFBundleVersion', sys.argv[4])] if i.get(k) != v]
if fel: sys.exit('fel i Info.plist: ' + ', '.join(fel))
print('Info.plist ok:', i['CFBundleIdentifier'], i['CFBundleShortVersionString'], f"({i['CFBundleVersion']})", i.get('CFBundleDisplayName'))
PY
[ -d "$APPD/_CodeSignature" ] && [ -f "$APPD/embedded.mobileprovision" ] || stopp "appen är inte signerad"
for c in $(grep -oE '[A-Za-z]+Plugin\.self' "$HAR/mall/XtoolPluginer.swift" | sed 's/\.self//'); do
  n=$(strings -a "$APPD/$APPNAMN" | grep -c "$c" || true)
  [ "$n" -gt 0 ] || stopp "pluginen $c saknas i binären (dead_strip?)"
done
echo "pluginerna finns kvar i binären"
# Apples alla kända fel (D:\GamesProjects\APPLE-FEL.md): stoppar före uppladdning i stället för ett felmejl efteråt
python3 "$HAR/inskickskoll.py" "$APPD" || stopp "inskickskoll.py hittade fel som Apple avvisar (se ovan och APPLE-FEL.md)"
ls -la "$IPA"

if [ $UPPLADDNING = 0 ]; then
  steg "7/8 och 8/8 hoppas över (--utan-uppladdning)"
  echo "KLART: signerad ipa $IPA  ($(wslpath -w "$IPA"))"
  echo "Ladda upp senare:  node ios-linux/asc-xtool.mjs ladda-upp '$(wslpath -w "$IPA")' $VERSION $NR --variant $VARIANT"
  exit 0
fi

steg "7/8 laddar upp $VERSION ($NR) till App Store Connect"
asc ladda-upp "$(wslpath -w "$IPA")" "$VERSION" "$NR" || stopp "uppladdningen misslyckades"

steg "8/8 väntar på att bygget blir VALID"
asc bygge "$VERSION" "$NR" --vanta || stopp "bygget blev inte VALID"
echo
echo "KLART: $NAMN $VERSION ($NR) är VALID i TestFlight."
