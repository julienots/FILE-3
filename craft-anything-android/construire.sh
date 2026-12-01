#!/usr/bin/env bash
# Construit l'APK Craft Anything (version web officielle dans une WebView), sans Gradle.
# Outils (Ubuntu/Debian) : apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
# Version web : rustup target add wasm32-unknown-unknown && cargo install trunk --locked
# Usage : ./construire.sh /chemin/vers/craft-anything   (le dépôt storytold/craft-anything)
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
SRC="${1:?donne le chemin du dépôt craft-anything}"
SORTIE="$ICI/build"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
CLE="${CLE:-$ICI/cle/craftanything.keystore}"
MDP="${MDP_CLE:-craftanything-test}"
VERSION="$(grep -o 'versionName="[^"]*"' "$ICI/AndroidManifest.xml" | cut -d'"' -f2)"
APK="$SORTIE/CraftAnything-$VERSION.apk"

echo "1/7 Compilation de la version web (WebAssembly)"
if [ "${SAUTER_WEB:-0}" != 1 ]; then
  (cd "$SRC/apps/craft-anything-web" && trunk build --release)
fi
[ -f "$SRC/dist/web/index.html" ] || { echo "dist/web/index.html manquant" >&2; exit 1; }

rm -rf "$SORTIE"
mkdir -p "$SORTIE/classes" "$SORTIE/assets/www" "$SORTIE/dex"

echo "2/7 Copie de l'appli web et des licences dans l'APK"
cp -R "$SRC/dist/web/." "$SORTIE/assets/www/"
rm -f "$SORTIE/assets/www/.trunk-lock"
cp "$SRC/LICENSE-MIT" "$SRC/LICENSE-APACHE" "$SRC/NOTICE" "$SORTIE/assets/www/"

echo "3/7 Compilation Java"
javac -nowarn --release 8 -cp "$ANDROID_JAR" -d "$SORTIE/classes" $(find "$ICI/src" -name '*.java') 2>&1 | grep -v "^warning\|^Note\|bootstrap\|^Picked up" || true
[ -n "$(find "$SORTIE/classes" -name '*.class')" ] || { echo "Échec de la compilation Java" >&2; exit 1; }

echo "4/7 Conversion en bytecode Android (dex)"
dalvik-exchange --dex --min-sdk-version=24 --output="$SORTIE/dex/classes.dex" "$SORTIE/classes"

echo "5/7 Assemblage des ressources"
aapt package -f -0 wasm -M "$ICI/AndroidManifest.xml" -S "$ICI/res" -A "$SORTIE/assets" -I "$ANDROID_JAR" -F "$SORTIE/brut.apk"
(cd "$SORTIE/dex" && aapt add "$SORTIE/brut.apk" classes.dex > /dev/null)

echo "6/7 Alignement"
zipalign -p -f 4 "$SORTIE/brut.apk" "$SORTIE/aligne.apk"

echo "7/7 Signature"
if [ ! -f "$CLE" ]; then
  mkdir -p "$(dirname "$CLE")"
  keytool -genkeypair -keystore "$CLE" -alias craftanything -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$MDP" -keypass "$MDP" -dname "CN=Craft Anything Android, O=Super Essence Studio" 2>/dev/null
fi
apksigner sign --ks "$CLE" --ks-key-alias craftanything --ks-pass "pass:$MDP" --key-pass "pass:$MDP" --out "$APK" "$SORTIE/aligne.apk"
apksigner verify "$APK"
rm -f "$SORTIE/brut.apk" "$SORTIE/aligne.apk" "$APK.idsig"
echo "APK prêt : $APK ($(du -h "$APK" | cut -f1))"
