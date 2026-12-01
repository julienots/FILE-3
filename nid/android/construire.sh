#!/usr/bin/env bash
# Construit l'APK de Nid sans Gradle (aapt, javac, dx, zipalign, apksigner).
# Outils (Ubuntu/Debian) : apt-get install aapt apksigner dalvik-exchange zipalign default-jdk
# Plateforme Android 14 : ANDROID_ALL = jar « android-all » de Robolectric (classes + resources.arsc d'Android 14),
#   https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
WWW="$ICI/../www"
SORTIE="$ICI/build"
ANDROID_ALL="${ANDROID_ALL:-/opt/sdk34/all.jar}"
CLE="${CLE:-$ICI/cle/nid.keystore}"
MDP="${MDP_CLE:-nid-studio}"
VERSION="$(grep -o 'versionName="[^"]*"' "$ICI/AndroidManifest.xml" | cut -d'"' -f2)"
APK="$SORTIE/Nid-$VERSION.apk"

rm -rf "$SORTIE"
mkdir -p "$SORTIE/classes" "$SORTIE/assets/www" "$SORTIE/dex" "$SORTIE/gen" "$SORTIE/plateforme"

echo "1/7 Plateforme Android 14 (ressources du système)"
(cd "$SORTIE/plateforme" && unzip -q -o "$ANDROID_ALL" resources.arsc AndroidManifest.xml && zip -q framework-res.zip resources.arsc AndroidManifest.xml)
PLATEFORME="$SORTIE/plateforme/framework-res.zip"

echo "2/7 Copie de l'interface dans l'APK"
for f in index.html accueil.html confidentialite.html css js fonts assets; do
  [ -e "$WWW/$f" ] && cp -r "$WWW/$f" "$SORTIE/assets/www/"
done

echo "3/7 Ressources et R.java"
aapt package -f -m -J "$SORTIE/gen" -M "$ICI/AndroidManifest.xml" -S "$ICI/res" -I "$PLATEFORME"

echo "4/7 Compilation Java"
javac -nowarn -Xlint:-options --release 8 -cp "$ANDROID_ALL" -d "$SORTIE/classes" \
  $(find "$ICI/src" "$SORTIE/gen" -name '*.java')

echo "5/7 Conversion en bytecode Android (dex)"
dalvik-exchange --dex --min-sdk-version=24 --output="$SORTIE/dex/classes.dex" "$SORTIE/classes"

echo "6/7 Assemblage et alignement"
aapt package -f -M "$ICI/AndroidManifest.xml" -S "$ICI/res" -A "$SORTIE/assets" -I "$PLATEFORME" -F "$SORTIE/brut.apk"
(cd "$SORTIE/dex" && aapt add "$SORTIE/brut.apk" classes.dex > /dev/null)
zipalign -p -f 4 "$SORTIE/brut.apk" "$SORTIE/aligne.apk"

echo "7/7 Signature"
if [ ! -f "$CLE" ]; then
  mkdir -p "$(dirname "$CLE")"
  keytool -genkeypair -keystore "$CLE" -alias nid -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$MDP" -keypass "$MDP" -dname "CN=Super Essence Studio, O=Super Essence Studio" 2>/dev/null
fi
apksigner sign --ks "$CLE" --ks-key-alias nid --ks-pass "pass:$MDP" --key-pass "pass:$MDP" --out "$APK" "$SORTIE/aligne.apk"
apksigner verify "$APK"
rm -rf "$SORTIE/brut.apk" "$SORTIE/aligne.apk" "$APK.idsig" "$SORTIE/plateforme"
echo "APK prêt : $APK ($(du -h "$APK" | cut -f1))"
