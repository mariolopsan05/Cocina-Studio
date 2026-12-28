#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
VERSION="$(python3 scripts/version.py)"
# Set these to an installed Android SDK build-tools and API 35 platform.
: "${BUILD_TOOLS:=${ANDROID_HOME:-/tmp/kitchen-sdk}/build-tools/35.0.0}"
: "${ANDROID_JAR:=${ANDROID_HOME:-/tmp/kitchen-sdk}/platforms/android-35/android.jar}"
: "${KEYSTORE:=$PWD/../studio2.keystore}"
: "${KEY_ALIAS:=cocinastudio}"; : "${KEY_PASS:=android}"
if [[ ! -x "$BUILD_TOOLS/aapt2" || ! -f "$ANDROID_JAR" ]]; then echo 'Configure BUILD_TOOLS and ANDROID_JAR.' >&2; exit 1; fi
if [[ ! -x node_modules/.bin/esbuild ]]; then npm ci --no-audit --no-fund; fi
./node_modules/.bin/esbuild web/main.js --loader:.jpg=dataurl --bundle --minify --outfile=web/app.js --target=chrome100
rm -rf build; mkdir -p build/classes build/dex build/assets
cp web/index.html web/styles.css web/app.js build/assets/
cp node_modules/three/LICENSE build/assets/THREE-LICENSE.txt
"$BUILD_TOOLS/aapt2" compile --dir android/res -o build/res.zip
"$BUILD_TOOLS/aapt2" link -o build/unsigned.apk -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A build/assets build/res.zip
if command -v javac >/dev/null; then
  javac --release 8 -encoding UTF-8 -classpath "$ANDROID_JAR" -d build/classes $(find android/src -name '*.java')
else
  : "${ECJ_JAR:?No javac found, set ECJ_JAR to an Eclipse compiler jar}"
  java -jar "$ECJ_JAR" -8 -proc:none -encoding UTF-8 -classpath "$ANDROID_JAR" -d build/classes $(find android/src -name '*.java')
fi
(cd build/classes && zip -qr ../classes.jar .)
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 --output build/dex build/classes.jar
(cd build/dex && zip -q -u ../unsigned.apk classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
if [[ "${GITHUB_ACTIONS:-}" == true && ! -s "$KEYSTORE" ]]; then echo "Missing signing key" >&2; exit 1; fi
if [[ ! -f "$KEYSTORE" ]]; then keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEY_PASS" -keypass "$KEY_PASS" -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Cocina Studio Development, O=Development, C=ES' >/dev/null 2>&1; fi
export KEY_PASS
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KEY_PASS --key-pass env:KEY_PASS --out build/Cocina-Studio-$VERSION.apk build/aligned.apk
"$BUILD_TOOLS/apksigner" verify --verbose build/Cocina-Studio-$VERSION.apk
