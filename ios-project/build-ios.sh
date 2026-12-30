#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
BUILD_DIR="$(pwd)/build"
ARCHIVE_DIR="$BUILD_DIR/DerivedData"
PAYLOAD_DIR="$BUILD_DIR/Payload"

rm -rf "$BUILD_DIR"
mkdir -p "$PAYLOAD_DIR"

echo "Building QuraniApp + QuraniWidgetsExtension (iOS 17+)..."
xcodebuild   -project QuraniApp.xcodeproj   -scheme QuraniApp   -configuration Release   -sdk iphoneos   -derivedDataPath "$ARCHIVE_DIR"   CODE_SIGNING_ALLOWED=NO   CODE_SIGNING_REQUIRED=NO   CODE_SIGN_IDENTITY=""   build

cp -R "$ARCHIVE_DIR/Build/Products/Release-iphoneos/QuraniApp.app" "$PAYLOAD_DIR/"
(cd "$BUILD_DIR" && zip -r -y ../Qurani-unsigned.ipa Payload)

echo "SUCCESS! Output: $(pwd)/Qurani-unsigned.ipa"
echo "Includes real WidgetKit extension (KhatmaProgressWidget, DailyVerseWidget, TasbihWidget)."
