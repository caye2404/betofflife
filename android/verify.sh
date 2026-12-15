#!/bin/sh
# Run from android/ after an isolated debug build. Never reads a signing key.
set -eu
tools="${ANDROID_HOME:?}/build-tools/35.0.0"
apk=build/outputs/apk/debug/BetOffLife-debug.apk
bundle=build/outputs/bundle/debug/BetOffLife-debug.aab
"$tools/apksigner" verify --verbose "$apk"
"$tools/aapt" dump badging "$apk" | grep -F "package: name='com.cayelab.betofflife.preview'"
"$tools/aapt" dump badging "$apk" | grep -F "targetSdkVersion:'36'"
"$tools/aapt" dump badging "$apk" | grep -F "launchable-activity: name='com.cayelab.betofflife.preview.StartActivity'"
permissions=$("$tools/aapt" dump permissions "$apk" | grep '^uses-permission')
test "$permissions" = "uses-permission: name='com.cayelab.betofflife.preview.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'"
java -jar "${BUNDLETOOL:?}" validate --bundle="$bundle"
sha256sum "$apk" "$bundle"
