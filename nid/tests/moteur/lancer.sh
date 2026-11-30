#!/usr/bin/env bash
# Teste le moteur Java de Nid sur un ordinateur (faux stockage temporaire).
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
ALL="${ANDROID_ALL:-/opt/sdk34/all.jar}"
OUT="$(mktemp -d)"
javac -nowarn -Xlint:none -d "$OUT" -cp "$ALL" $(find "$ICI/stubs" -name '*.java') "$ICI/TestMoteur.java" \
  "$ICI/../../android/src/studio/superessence/nid/"{Rangeur,Memoire}.java 2>&1 | grep -v "^Note\|Picked up" || true
java -Dstdout.encoding=UTF-8 -cp "$OUT:$ALL" studio.superessence.nid.TestMoteur 2>&1 | grep -v "Picked up"
