#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK" ]; then
  echo "ERROR: Please set ANDROID_HOME pointing to your Android SDK."
  exit 1
fi

if [ ! -f "assets/www/index.html" ]; then
  echo "ERROR: assets/www/index.html is missing!"
  exit 1
fi

BUILD_TOOLS="$(ls -1 "$SDK/build-tools" | sort -V | tail -n1)"
PLATFORM="$(ls -1 "$SDK/platforms" | sort -V | tail -n1)"
BT="$SDK/build-tools/$BUILD_TOOLS"
AJ="$SDK/platforms/$PLATFORM/android.jar"

OUT="build"
rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex"

echo "1) Compiling Android resources with aapt2..."
"$BT/aapt2" compile --dir res -o "$OUT/compiled/res.zip"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$AJ" \
  --manifest AndroidManifest.xml \
  --java "$OUT/gen" \
  --auto-add-overlay \
  "$OUT/compiled/res.zip" \
  -A assets

echo "2) Compiling Java sources (MainActivity + LockMonitorService + BootReceiver + 4 AppWidgetProviders)..."
find src "$OUT/gen" -name "*.java" > "$OUT/sources.txt"
javac -source 1.8 -target 1.8 -cp "$AJ" -d "$OUT/classes" @"$OUT/sources.txt"

echo "3) Converting bytecode to DEX with d8..."
find "$OUT/classes" -name "*.class" > "$OUT/classes.txt"
"$BT/d8" --lib "$AJ" --output "$OUT/dex" @"$OUT/classes.txt"

echo "4) Adding classes.dex to APK..."
(cd "$OUT/dex" && zip -q -u ../base.apk classes.dex)

echo "5) Zipaligning APK..."
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"

KEYSTORE="qurani.keystore"
KS_PASS="${QURANI_KS_PASS:-qurani1234}"
KEY_ALIAS="${QURANI_KEY_ALIAS:-qurani}"
KEY_PASS="${QURANI_KEY_PASS:-$KS_PASS}"

if [ ! -f "$KEYSTORE" ]; then
  echo "INFO: $KEYSTORE not found — generating a new PKCS12 keystore..."
  keytool -genkeypair -v -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storetype PKCS12 \
    -storepass "$KS_PASS" -keypass "$KEY_PASS" \
    -dname "CN=Qurani App, OU=Mobile, O=Ademgames29, C=DZ"
fi

echo "6) Verifying keystore access (alias: $KEY_ALIAS)..."
keytool -list -keystore "$KEYSTORE" -storepass "$KS_PASS" -alias "$KEY_ALIAS" >/dev/null

APK_OUT="qurani-android.apk"
SHA_OUT="qurani-android.apk.sha256"

echo "7) Signing APK (v1 + v2 + v3) -> $APK_OUT ..."
"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KS_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "$APK_OUT" \
  "$OUT/aligned.apk"

"$BT/apksigner" verify --verbose "$APK_OUT"
sha256sum "$APK_OUT" > "$SHA_OUT"

echo "SUCCESS! Signed APK ready: $(pwd)/$APK_OUT"
echo "SHA-256: $(cat "$SHA_OUT")"
