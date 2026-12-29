#!/bin/zsh
# Builds Moontide.app next to this script. Needs Xcode command line tools and Node.
# For a separate copy to test with: ./build.sh /some/folder/Moontide.app local.moontide.test
set -e
cd "${0:A:h}"
OUT="${1:-$PWD/Moontide.app}"; ID="${2:-local.moontide}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
node tools/make-font.mjs
node tools/make-icon.mjs "$T/Moontide.iconset"
A="$T/Moontide.app/Contents"; mkdir -p "$A/MacOS" "$A/Resources"
iconutil -c icns "$T/Moontide.iconset" -o "$A/Resources/Moontide.icns"
cp web/js/extract.js web/js/bottle.js web/fonts/moontide.ttf extension/
cp -R web "$A/Resources/web"
cat > "$A/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Moontide</string><key>CFBundleExecutable</key><string>Moontide</string><key>CFBundleIdentifier</key><string>local.moontide</string>
<key>CFBundleIconFile</key><string>Moontide</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>2.0</string><key>CFBundleVersion</key><string>2</string>
<key>LSMinimumSystemVersion</key><string>14.0</string><key>NSHighResolutionCapable</key><true/><key>LSApplicationCategoryType</key><string>public.app-category.productivity</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
<key>CFBundleURLTypes</key><array><dict><key>CFBundleURLName</key><string>Moontide</string><key>CFBundleURLSchemes</key><array><string>moontide</string></array></dict></array>
<key>NSServices</key><array>
<dict><key>NSMessage</key><string>saveSelection</string><key>NSPortName</key><string>Moontide</string><key>NSMenuItem</key><dict><key>default</key><string>Send to Moontide</string></dict><key>NSSendTypes</key><array><string>public.utf8-plain-text</string><string>NSStringPboardType</string></array><key>NSRequiredContext</key><dict/></dict>
<dict><key>NSMessage</key><string>useSelection</string><key>NSPortName</key><string>Moontide</string><key>NSMenuItem</key><dict><key>default</key><string>Use in a Moontide Prompt</string></dict><key>NSSendTypes</key><array><string>public.utf8-plain-text</string><string>NSStringPboardType</string></array><key>NSRequiredContext</key><dict/></dict>
</array>
</dict></plist>
P
sed -i "" "s/<string>local.moontide</<string>$ID</" "$A/Info.plist"
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos14.0" macos/*.swift -o "$A/MacOS/Moontide"
# The Share menu item: a small sandboxed extension inside the app.
X="$A/PlugIns/MoontideShare.appex/Contents"; mkdir -p "$X/MacOS"
cat > "$X/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Moontide</string><key>CFBundleDisplayName</key><string>Moontide</string><key>CFBundleExecutable</key><string>MoontideShare</string><key>CFBundleIdentifier</key><string>local.moontide.share</string>
<key>CFBundlePackageType</key><string>XPC!</string><key>CFBundleShortVersionString</key><string>2.0</string><key>CFBundleVersion</key><string>2</string><key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSExtension</key><dict><key>NSExtensionPointIdentifier</key><string>com.apple.share-services</string><key>NSExtensionPrincipalClass</key><string>Share</string>
<key>NSExtensionAttributes</key><dict><key>NSExtensionActivationRule</key><dict><key>NSExtensionActivationSupportsText</key><true/><key>NSExtensionActivationSupportsWebURLWithMaxCount</key><integer>1</integer></dict></dict></dict>
</dict></plist>
P
sed -i "" "s/<string>local.moontide.share</<string>$ID.share</" "$X/Info.plist"
cat > "$T/share.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>com.apple.security.app-sandbox</key><true/></dict></plist>
P
swiftc -O -swift-version 5 -parse-as-library -application-extension -module-name MoontideShare -target "$(uname -m)-apple-macos14.0" macos/share/share.swift -Xlinker -e -Xlinker _NSExtensionMain -o "$X/MacOS/MoontideShare"
codesign --force -s - --entitlements "$T/share.plist" "$T/Moontide.app/Contents/PlugIns/MoontideShare.appex"
codesign --force -s - "$T/Moontide.app"
rm -rf "$OUT"; mv "$T/Moontide.app" "$OUT"
echo "Built $OUT"
if [[ "$ID" == local.moontide ]]; then rm -f "Moontide Extension.zip"; (cd extension && zip -qr -X "../Moontide Extension.zip" . -x ".*"); echo "Packed Moontide Extension.zip"; fi
