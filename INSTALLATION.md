# KBT_CallRecorder: Multi-Platform Device Installation & Deployment Guide

This guide provides end-to-end instructions for deploying, packaging, and installing **KBT_CallRecorder** natively across Android, iOS, Windows, macOS, and Web/PWA platforms.

---

## 1. Android Native Installation (APK / AAB)

### Prerequisites
- Android Studio Ladybug (2024.2+) or higher
- Android SDK 34 (Android 14) / Min SDK 26 (Android 8.0 Oreo)
- Android NDK (version 26.1.10909125) and CMake 3.22.1
- Java Development Kit (JDK 21)

### Build Steps
1. **Clone & Open Project**:
   ```bash
   git clone https://github.com/kbt-foundation/kbt-callrecorder.git
   cd kbt-callrecorder/android
   ```
2. **Build Native C++/Rust Shared Libraries**:
   ```bash
   # Build Rust ring buffer library for Android ABIs (arm64-v8a, armeabi-v7a, x86_64)
   cargo ndk -t arm64-v8a -t x86_64 -o app/src/main/jniLibs build --release
   ```
3. **Assemble Release APK**:
   ```bash
   ./gradlew assembleRelease
   # Output binary located at: app/build/outputs/apk/release/kbt-callrecorder-v2.4-release.apk
   ```
4. **Assemble Google Play App Bundle (AAB)**:
   ```bash
   ./gradlew bundleRelease
   # Output: app/build/outputs/bundle/release/app-release.aab
   ```

### Device Onboarding & Permission Granting
To enable background VoIP recording (e.g. WhatsApp, Skype) and prevent Android from killing the recording engine:
1. **Accessibility Service**:
   - Navigate to `Settings` > `Accessibility` > `Installed Services` > Enable `KBT CallRecorder VoIP Connector`.
2. **Battery Optimization Whitelist**:
   - Navigate to `Settings` > `Apps` > `KBT CallRecorder` > `Battery` > Set to `Unrestricted`.
3. **Overlay Permission**:
   - Allow `Display over other apps` to enable the Cube ACR-style floating recording widget.
4. **Google Play Policy Notice**:
   - If distributing outside Google Play, users can sideload the APK directly. For Google Play distribution, the app utilizes the `VOICE_COMMUNICATION` audio matrix and prompts users for user-consented foreground recording notification banners.

---

## 2. iOS Installation & Deployment (App Store / Enterprise / PWA)

### Prerequisites
- macOS Sonoma 14+ with Xcode 16+
- Apple Developer Program account (for PushKit / CallKit entitlements)
- CocoaPods 1.15+ or Swift Package Manager

### Architecture Strategy on iOS
Because Apple sandboxes applications and strictly forbids third-party apps from recording audio from the cellular baseband or other apps directly:
1. **3-Way Conference Bridge (PSTN Merger)**:
   - When a cellular call is active, KBT_CallRecorder uses CallKit to dial a secure local KBT PSTN Access Number.
   - The user taps **"Merge Calls"**.
   - The carrier merges the calls into a 3-way conference. The KBT bridge server records both channels with crystal-clear digital clarity and synchronizes the audio back to the iOS app via encrypted WebSockets.
2. **VoIP Calls (WhatsApp / FaceTime)**:
   - Utilizes ReplayKit audio capture broadcast extension with user authorization.
3. **PWA (Progressive Web App) Offline Installation**:
   - Open the web application in Safari on iPhone / iPad.
   - Tap the **Share** button (box with upward arrow).
   - Scroll down and tap **"Add to Home Screen"**.
   - The app installs as a standalone, full-screen offline-capable application with local IndexedDB storage.

---

## 3. Windows Desktop Installation (.EXE / .MSI)

### Prerequisites
- Windows 10/11 (64-bit)
- .NET 10 Runtime / SDK
- Visual Studio 2022 or Rust with Cargo (for Tauri build)

### Building the Native Windows MSI Installer
```powershell
# Navigate to desktop directory
cd kbt-callrecorder/desktop

# Build with Tauri (Rust + Web Frontend)
npm install
npm run tauri build -- --target x86_64-pc-windows-msvc

# Or build the C# .NET 10 Enterprise Client
dotnet publish -c Release -r win-x64 --self-contained true /p:PublishSingleFile=true
```

### Installation
- Double click `KBT_CallRecorder_Setup_x64.msi`.
- The installer installs the Windows Core Audio (WASAPI) loopback capture driver and registers the 1400Hz dual-party consent background service.

---

## 4. macOS Desktop Installation (.DMG)

### Prerequisites
- macOS Ventura 13.0 or higher (Apple Silicon M1/M2/M3/M4 or Intel)
- Xcode Command Line Tools (`xcode-select --install`)

### Building macOS DMG
```bash
cd kbt-callrecorder/desktop
npm run tauri build -- --target aarch64-apple-darwin

# Packaging DMG:
hdiutil create -volname "KBT CallRecorder" -srcfolder dist/mac/ -ov -format UDZO KBT_CallRecorder_v2.4_arm64.dmg
```

### Audio Device Loopback Driver
On macOS, recording system audio and VoIP applications requires an audio routing driver:
- KBT_CallRecorder bundles the open-source **BlackHole 2ch** CoreAudio virtual loopback driver.
- The installer automatically creates an Aggregate Audio Device combining the built-in microphone with the system audio output.

---

## 5. Direct Download Links Matrix

| Platform | Package Format | Architecture | Direct Download File |
| :--- | :--- | :--- | :--- |
| **Android** | APK / AAB | arm64-v8a, armeabi-v7a | `kbt_callrecorder_v2.4.apk` |
| **iOS / iPadOS** | IPA / PWA | Universal / WebKit | `KBT CallRecorder PWA` / TestFlight |
| **Windows** | MSI / EXE | x64 / ARM64 | `KBT_CallRecorder_Setup_x64.msi` |
| **macOS** | DMG | Apple Silicon & Intel | `KBT_CallRecorder_v2.4_Universal.dmg` |
| **Linux Gateway** | Tarball / DEB | x86_64 / aarch64 | `kbt-recorder-daemon_amd64.deb` |

---

## 6. Verifying Checksums (SHA-256)

```bash
# Verify downloaded package integrity
sha256sum kbt_callrecorder_v2.4.apk
# Expected: a18f993d0c24e73b22e1189d20c54bb97e5d9c22b11e2f750b329ea711d9a5b3
```
