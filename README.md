# KBT_CallRecorder: Multi-Platform Production-Grade Capstone Suite

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Platforms](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Windows%20%7C%20macOS%20%7C%20Web-brightgreen.svg)]()
[![Languages](https://img.shields.io/badge/Languages-22%20Polyglot%20Stacks-orange.svg)]()
[![Compliance](https://img.shields.io/badge/Compliance-1400Hz%20Dual--Party%20Consent-purple.svg)]()
[![Web Audio](https://img.shields.io/badge/Web%20Audio-Dual--Channel%20Matrix%20%26%20DSP-emerald.svg)]()
[![Firebase](https://img.shields.io/badge/Backend-Firebase%20Auth%20%26%20Firestore-yellow.svg)]()

> **KBT_CallRecorder** is an advanced, production-grade multi-platform call recording research architecture and capstone project designed for international software engineering students. Inspired by market leaders including **Cube ACR, Talker ACR, ACR Phone, All Call Recorder, TapeACall Pro, Cube ACR (iOS), and Automatic Call Recorder (iOS)**.

---

## ⚡ Quick Start & Local Development

### 1. Prerequisites
- **Node.js**: `v18.0.0` or higher (Node 20+ recommended)
- **npm**: `v9.0.0` or higher
- **Modern Web Browser**: Chrome, Edge, Firefox, or Safari with Web Audio API support

### 2. Installation
Clone the repository and install all required frontend and backend dependencies:

```bash
# Clone the repository
git clone https://github.com/your-org/kbt-callrecorder.git
cd kbt-callrecorder

# Install all project dependencies from package.json
npm install
```

### 3. Environment Variables Configuration
Copy the template environment configuration file and provide your API keys:

```bash
# Create local environment file
cp .env.example .env
```

Ensure `.env` contains:
```env
# Server Configuration
PORT=3000

# Google Gemini API Key (Required for AI Diarization, Transcribe Studio & Summary Extraction)
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Running the Development Server
Start the unified full-stack development server powered by Express and Vite middlewares:

```bash
npm run dev
```

The application will start immediately at:
```
http://localhost:3000
```

### 5. Typechecking & Linting
Validate syntax, strict TypeScript typing, and framework constraints:

```bash
npm run lint
```
*(Executes `tsc --noEmit` across all client and server files).*

### 6. Production Build & Deployment
Compile and bundle the production assets with Vite and run the production server:

```bash
# Build the production client bundle into dist/
npm run build

# Start the production server
npm run start
```

---

## 🎛️ Key Capabilities & Core Architecture

### 1. Audio Comparison Matrix & Waveform Overlay
Select any two recordings from the vault to perform deep forensic acoustic comparison, side-by-side auditioning, and anomaly inspection:
- **Track A & Track B Selectors**: Quickly choose primary and secondary calls across different platforms (e.g. WhatsApp VoIP vs Cellular PSTN) with one-click **⇄ Swap** functionality.
- **Dual Playback Modes**:
  - **`Play Both (Sync)`**: Plays Track A and Track B simultaneously aligned to a synchronized vertical scanning playhead.
  - **`Solo Track A` & `Solo Track B`**: Instant blind auditioning switcher to hear differences in real time without losing temporal alignment.
  - **`A/B Crossfader Balance`**: Smooth slider control blending from 100% Track A to 50/50 Mix to 100% Track B to detect noise intrusion or channel bleeds.
  - **Speed Selector**: 0.75x, 1.0x, 1.25x, 1.5x comparative rates.
- **Dual Waveform Visualization Modes**:
  - **`Waveform Overlay Mode`**: Renders both Track A (Purple/Indigo) and Track B (Emerald/Teal) waveforms on the exact same coordinate plane with semi-transparent blending. Segments with high amplitude divergence (> 38% Δ) are automatically highlighted in Amber/Rose with animated warning beacons.
  - **`Side-by-Side (Stacked) Mode`**: Separate stacked waveform channels with a shared vertical scanning cursor.
  - **Interactive Tooltip Inspection**: Hover over any bar to view timestamp, Track A energy %, Track B energy %, delta %, and detected diagnostic notes.
- **Automated Anomaly & Audio Consistency Engine**:
  - **Acoustic Alignment Match Score (0–100%)**: Evaluates duration ratios, volume deviations, compliance consistency, and codec alignment.
  - **Duration Delta**: Computes exact millisecond discrepancies and session variance percentages.
  - **Compliance Integrity**: Flags legal mode mismatches (e.g., 1400Hz intermittent beeps vs verbal-only disclosure).
  - **Silence Gap & Carrier Dropout Detection**: Pinpoints dropped VoIP packets and carrier silence periods (> -42 dB).
  - **1400Hz Tone Phase Divergence**: Flags missing or desynchronized periodic legal disclosure pulses.
- **Forensic Comparison Audit Report (JSON)**: Export a cryptographically sealed comparative ledger containing all timestamp offsets, metric deltas, and anomaly flags.

---

### 2. Global Cloud Sync & Data Saver Mode
Manage cloud data consumption and mobile bandwidth usage through the System Settings menu:
- **Global Cloud Sync Toggle**:
  - **Enabled (`Active Real-Time`)**: Subscribes to live Firestore listeners (`onSnapshot(collection(db, 'users', userId, 'records'))`) to continuously synchronize call recordings, diarized transcripts, and legal audit certificates across all devices.
  - **Disabled (`Paused Data Saver`)**: Unsubscribes all background Firestore network listeners immediately, saving cellular data and preventing unmetered background transfer. Call recordings and tags are securely preserved in offline browser storage (`localStorage` / `IndexedDB`).
- **Selective Manual Push (`Sync Now`)**: Push pending local recordings to Cloud Firestore in a single on-demand batch without keeping continuous background listeners active.
- **Wi-Fi Only Sync Simulation**: Automatically halts synchronization when device detects a metered cellular connection.
- **Audio Payload Compression**: Transmits lightweight binary references (~18 KB) rather than raw uncompressed waveforms (~140 KB).
- **Live Status Badges**: Real-time status indicators in the navigation header, mobile phone status bar, and Web Audio Matrix toolbar.

---

### 3. Individual Call Recording Export (.WAV & .MP3)
Export any individual call recording directly from the Web Audio Matrix & Vault view:
- **Direct 1-Click Download Buttons**: Every recording tab item in the selector list includes dedicated `.WAV` and `.MP3` export buttons.
- **Active Review Deck Action Bar**:
  - **`Download .WAV`**: Generates a 16-bit linear PCM uncompressed audio file (studio/forensic grade, 44.1kHz stereo) reflecting active channel isolation (Stereo Mix, Left Local, or Right Remote) with estimated file size indicators.
  - **`Download .MP3`**: Encodes a compressed MPEG Layer-3 audio file complete with embedded ID3v2 metadata (caller name, app platform, timestamp, GPS coordinates, and tamper-proof SHA-256 seal).
  - **`Audit JSON`**: Downloads the cryptographic legal compliance passport.
- **Live Download Toast Notification**: Animated confirmation banner showing filename, format badge, and file size upon download.

---

### 4. Bulk Selection, Concurrent Deletion & JSZip Archiving
Manage multiple recordings simultaneously with dedicated selection checkboxes and unified cloud/local operations:
- **Bulk Selection Checkboxes**:
  - Every recorded item in both the **Vault Records Table View** and the compact **Chips Strip View** features an interactive selection checkbox.
  - Dedicated **`Select All` / `Deselect All`** toggle button dynamically reflecting the count of filtered items.
  - Dynamic selected counter badge: e.g. `3 Calls Selected`.
- **Concurrent 'Delete Selected' Action**:
  - Prominent **Delete Selected** danger button (`Trash2` icon) enabled whenever one or more recordings are checked.
  - **Concurrent Deletion Engine**: Purges documents concurrently from both:
    1. **Local React State & Cache**: Instantly filters `recordings` in memory and purges items from `localStorage` offline queues (`kbt_pending_offline_records`).
    2. **Cloud Firestore**: Dispatches parallel `deleteDoc(doc(db, 'users', userId, 'records', id))` requests concurrently via `Promise.allSettled` with zero-trust error logging (`handleFirestoreError`).
- **Dual Vault Layout Modes**:
  - **`Vault Table View`**: Comprehensive responsive data table displaying selection checkboxes, platform badges, caller details, timestamps, duration, codecs, encryption status, tags, and quick-action toolbars.
  - **`Chips Strip View`**: Space-efficient horizontal scrolling selector with mini tag badges, quick export triggers, and inline delete buttons.
- **Interactive Deletion Safeguard Modal**:
  - Modal preview displaying all selected calls queued for deletion (caller name, phone number, duration, codec).
  - Live display of Cloud Sync target (e.g. `Firestore (user@gmail.com)` vs `Local Offline Storage`).
  - Irreversible action warning and loading spinner during concurrent background deletion.
  - Real-time feedback toast upon completion confirming the number of recordings purged.
- **JSZip Bulk Archive Packaging**:
  - **WAV ZIP**: 16-bit uncompressed linear PCM audio files.
  - **MP3 ZIP**: MPEG Layer-3 audio with embedded ID3v2 metadata.
  - **Full Bundle**: Complete archive containing both audio formats, cryptographic compliance audit JSON certificates, and a master `BATCH_EXPORT_MANIFEST.json`.

---

### 5. Real-Time Search, Date & Tag Filtering
- **Real-Time Search Bar**: Instantly query recordings by:
  - Caller name or phone number / handle (e.g., `Elena`, `+1 (415)`)
  - Target ingestion route (WhatsApp, Cellular, Telegram, Skype, WeChat)
  - Recording category tags (e.g., `#Work`, `#Urgent`, `#Legal`, `#Finance`, `#Client`)
  - Geographic region or GPS coordinates (e.g., `San Francisco`, `London`, `Berlin`)
  - Transcription keywords and speaker diarization labels
- **Date Filter Strip**: Filter by `All Dates`, `Today`, `Yesterday`, or `Older / Archived`.
- **Multi-Select Tag Filter Strip**: Filter by multiple category tags concurrently with real-time counts.
- **Platform & Format Chips**: Filter by platform (Cellular, WhatsApp, Telegram, Skype, WeChat) and format (WAV, MP3, Opus).

---

### 6. Multi-Select Tagging & Categorization System
- **Extended CallRecordItem Interface**: Incorporates `tags?: string[]` across the recording lifecycle.
- **Pre-Call & Live Tagging**: Configure categories before dialing or toggle tags in the floating Cube ACR overlay widget during active calls.
- **Vault Categorization Deck**: Toggle preset tags (`Work`, `Personal`, `Urgent`, `Legal`, `Finance`, `Client`, `Follow-up`), create custom tags, or remove tags with instant reactivity.
- **Cloud Persistence**: Tags sync with Cloud Firestore (`users/{userId}/records/{recordId}`) when Cloud Sync is active.

---

### 7. Transcript Intelligence & Automatic Summary Extraction
- **Automatic NLP Parsing Engine**: Real-time extraction runs automatically whenever audio is transcribed, extracting action items, mentioned contacts, and dialable numbers.
- **Action Items Checklist**: Deliverables with priorities (`HIGH`, `MEDIUM`, `NORMAL`), categorization (`task`, `follow-up`, `delivery`, `legal`, `review`), and interactive completion checkboxes.
- **Identified Names & Participants**: Detects speakers and mentioned individuals cross-referenced with contact honorifics and roles.
- **Phone Numbers & VoIP Handles**: Extracts E.164, domestic PSTN, and VoIP bridge handles (`@handle`, `live:handle`, `wxid_`) with 1-click copy and simulated call trigger.
- **AI Deep Extraction with Gemini 3.8 Flash**: Optional button invoking `/api/gemini/extract-summary` for deeper semantic analysis and JSON export.

---

### 8. Audio Editor DSP (Spectral Subtraction & -3dB Automatic Volume Normalization)
- **Spectral Subtraction Pipeline**: Frequency-domain FFT spectral analysis that estimates noise floor power spectrums and subtracts steady-state line hiss, ambient HVAC rumble, and RF static.
- **Automatic Audio Normalization (-3dBFS Standard)**:
  - Standardizes volume levels of recorded calls to **-3.0 dBFS** peak ceiling for consistent cross-device playback and broadcast headroom.
  - Linear scaling gain calculator ($\Delta\text{Gain dB} = \text{TargetdB} - \text{PeakdB}$) with soft-knee transient limiter to eliminate inter-sample clipping.
  - Multi-target presets: `-3.0 dBFS` (Standard Broadcast & Telephony - Recommended), `-1.0 dBFS` (Max Volume), and `-6.0 dBFS` (Evidentiary Headroom).
  - Dynamic VU peak metering showing pre-normalization peak, post-normalization peak locked to -3dBFS, applied gain, and headroom.
- **Four-Way Comparative Auditioning**:
  - `Raw Noisy Input`: Original signal with cellular line noise.
  - `DSP Clean Only`: Spectral noise reduction without volume adjustment.
  - `Cleaned + Normalized (-3dB)`: Production master combining noise reduction and -3dB volume standardization.
  - `Residual Noise`: Isolated extracted noise floor.
- **Flexible Source Selection**: Process synthetic telephony test streams or load any actual call recording from the vault library.
- **Dual Export Modes**: Export Cleaned & Normalized WAV (-3dB) or raw DSP output.

---

### 9. RecForge II Pro Field Deck & Geolocation Telemetry
- Dictaphone deck inspired by RecForge II with hardware VU peak meters, manual preamp gain slider (-12dB to +18dB), and Automatic Gain Control (AGC).
- Integrates HTML5 `navigator.geolocation` with fallback academic geofencing (California, UK, Germany, New York, Japan, Singapore).
- Real-time satellite fix indicator with DMS formatting, altitude, speed, and legal consent classification (All-Party vs One-Party vs Strict Criminal).

---

### 10. Cube ACR Mobile Simulator & Scheduled Fake Calls
- Realistic smartphone viewport simulating incoming and outgoing cellular and VoIP calls.
- **Scheduled Call Simulator**: Schedule calls with configurable delays (5s, 15s, 30s, 60s), target platform, contact profile, and optional auto-answer. Synthesizes authentic ringtones (PSTN dual-frequency 440/480Hz or VoIP melodic chime) via Web Audio API.
- **1400Hz Compliance Tone Injection**: Injects intermittent 1400Hz compliance beeps every 15 seconds to satisfy legal dual-party consent mandates with fail-closed security.

---

## 🧱 22-Language Polyglot Architecture

The project maps 22 programming languages into four distinct production architectural layers:

```
                  ┌────────────────────────────────────────────────────────┐
                  │              KBT_CallRecorder Client App               │
                  │   (Android: Kotlin / iOS: Swift / Multi-Platform: Dart)│
                  └───────────────────────────┬────────────────────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
┌────────────────────────────────────────┐         ┌────────────────────────────────────────┐
│      Native Capture Engines            │         │          Platform Automation           │
│ • Android VoIP: Accessibility/Audio    │         │ • Desktop Automation: PowerShell, Bash │
│ • Telephony/OS Capture: C++, C         │         │ • Native Bridges: JNI, Cgo             │
│ • Desktop Systems: Rust, Go            │         │                                        │
└────────────────────┬───────────────────┘         └───────────────────┬────────────────────┘
                     │                                                 │
                     └────────────────────────┬────────────────────────┘
                                              │ IPC / FFI / Streams
                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                           Core Pipeline & Backend Ecosystem                               │
│ • Audio Transcoding, Mixing & DSP: Java, C#                                               │
│ • Real-time Signaling & Orchestration (WebSockets/gRPC): TypeScript, JavaScript, PHP      │
│ • High-Throughput Analytics & Transcripts: Go, Ruby, Scala                                │
│ • Data Science, DSP Analysis & Ledger: R, Python, MATLAB, SQL, COBOL                      │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

| Layer | Language | Production Responsibility / Module |
| :--- | :--- | :--- |
| **Native Ingestion & OS Hooks** | **C++ / C** | Core audio layer using OpenSL ES / AAudio (Android) & CoreAudio (iOS) to intercept raw PCM streams. |
| | **Kotlin** | Android Service utilizing Accessibility APIs to extract VoIP metadata (e.g., WhatsApp) & MediaRecorder for standard calls. |
| | **Dart / Flutter** | Cross-platform presentation layer & platform channel bridge orchestrating native modules. |
| | **Rust** | Thread-safe, memory-safe audio buffer ring manager utilizing FFI to prevent memory leaks during long-running streams. |
| **System Automation & Control** | **Bash / Shell** | Android ADB telemetry, automated sandbox deployment, and Linux kernel audio loopback routing scripts. |
| | **PowerShell** | Windows subsystem provisioning, registry audio device security auditing, and Windows Core Audio API automation testing. |
| **Pipeline, Mixing & Signaling** | **Java** | High-concurrency audio processing engine using Virtual Threads (Project Loom) to handle per-channel audio track mixing (Local + Remote). |
| | **C#** | Enterprise media server core utilizing .NET 10 TPL (Task Parallel Library) for localized file chunk management and 1400Hz compliance beep injection. |
| | **TypeScript** | Strict-typed gRPC/WebSocket signaling gateway managing live connection state and device handshakes. |
| | **JavaScript** | High-performance Web Audio API components for the web administration playback matrix with stereo channel isolation. |
| | **PHP** | Secure web hook controller handling platform billing updates, OAuth state validation, and remote storage access tokens. |
| **Data, Analytics & Compliance** | **Go (Golang)** | High-throughput distributed ingestion service writing directly to S3-compatible cloud storage block engines. |
| | **Ruby** | Event-driven background worker engine using Sidekiq to coordinate asynchronous post-call operations. |
| | **Scala** | Distributed audio feature streaming pipeline utilizing Akka/Pekko to batch process legal metrics across millions of call records. |
| | **Python** | Deep learning ingestion pipeline implementing Whisper/Conformer models for speaker diarization and automated consent verification. |
| | **SQL** | Relational ledger managing dual-party consent audit trails with precise millisecond-level time-series compliance tracking. |
| | **R** | Statistical engine calculating telephony jitter, frame loss correlation, and regional compliance infraction distributions. |
| | **MATLAB** | Advanced DSP module analyzing dual-tone multi-frequency (DTMF) tones and running acoustic echo cancellation (AEC) simulations. |
| | **COBOL / Assembly** | Legacy core engine validating financial transaction audit logs tied to high-value phone verifications against EBCDIC structural file systems. |

---

## 🌐 Multilingual User Guide & Native Web TTS

The app provides an interactive User Guide translated into **22 internationalization languages**:
English, French, German, Italian, Spanish, Portuguese, Indonesian, Swahili, Turkish, Russian, Chinese, Japanese, Arabic, Urdu, Hindi, Vietnamese, Korean, Farsi/Persian, Marathi, Bangla/Bengali, Tamil, and Telugu.

Features native **`window.speechSynthesis` Text-to-Speech (TTS)** that automatically selects the closest matching voice for each language, with play, pause, resume, pitch, and playback rate controls.

### 11. Multi-Platform Brand Logo & Responsive Icon Matrix
- **Cybernetic Arachnid Brand Identity**: Built in accordance with the KBT Integration Guide (`kbt-integration-guide.txt`), featuring a high-contrast cybernetic arachnid motif in neon cyber-lime green (`#10B981` / `#22C55E`), electric cyan, and warning yellow on deep obsidian armor plating.
- **Precision Adaptive Variants (`KbtBrandLogo`)**:
  - **`Web Header Bar` (40×40 px)**: High-resolution header badge with responsive glowing ring indicator, brand title, and quick interactive inspector.
  - **`Mobile App Bar` (28×28 px)**: Native continuous superellipse (`.mask-squircle`) optimized for iOS Dynamic Island and Android Material Top App Bars.
  - **`Desktop Title Bar` (20×20 px)**: Compact, pixel-aligned taskbar and window frame icon calibrated for Windows 11 Fluent title bars and macOS Sonoma traffic-light windows.
  - **`Large Showcase` (96×96 px)**: Master vector asset showcase for installers, splash screens, and app store listings.
- **Interactive Title Bar & Asset Matrix Modal**: Click the header logo to inspect real-time mockups of Windows 11, macOS Sonoma, iOS, and Android top bars, complete with 1-click icon download links (20px, 28px, 40px, 512px) and SVG squircle mask code snippets.

---

### 12. Dynamic 5-Theme Architecture & Instant Persistence
Access the **"Theme Settings"** button directly in the main navigation bar to switch between 5 professionally calibrated visual personalities:
1. **Editorial & Refined**: Sophisticated serif typography (`Playfair Display` & `Lora`), generous whitespace, crisp border lines, and warm light paper background (`#fbfbfa`).
2. **Technical & Systematic**: Monospace typography (`JetBrains Mono`), high-density layouts, visible engineering grid borders (`#27272a`), deep slate backdrops, and amber accents.
3. **Warm & Approachable**: Soft pastel cards, friendly rounded pill buttons, organic corners (`rounded-2xl`), and warm apricot/rose gold accents.
4. **Elegant Dark**: Sleek midnight palette (`#09090b`), high-contrast luminous emerald and cyan borders, tailored dark accents, and zero eye-strain contrast.
5. **Vibrant Palette**: High-energy electric gradients, bold purple/fuchsia glows, vivid cyan highlights, and punchy saturated badges.
- **Instant Reactive CSS Variables**: Dynamically recalculates `--bg-primary`, `--bg-card`, `--text-main`, `--accent-primary`, and font families on the `<html>` root without page reload.
- **Persistent Storage**: Automatically preserves user choice in browser `localStorage` (`kbt_ui_theme`) and restores it seamlessly across browser sessions.
- **Accessible UX**: Centered modal overlay supporting backdrop dismiss, Escape key, and close button.

---

### 13. Automated Multi-Platform CI/CD & Code-Signing Pipeline
Detailed instructions and production workflows are available in [GitHub_Actions.md](./GitHub_Actions.md):
- **3-OS Parallel Build Matrix**: Compiles simultaneous artifacts on `macos-latest` (iOS `.ipa` + macOS `.dmg` Universal Binary), `windows-latest` (Windows `.exe` + `.msi` via Tauri/WiX), and `ubuntu-latest` (Android `.apk` / `.aab` + Linux `.deb` / `.AppImage` with PipeWire).
- **In-Memory Base64 Secret Injection**: Zero plain-text files committed to Git. Certificates and keystores are encoded in Base64 (with both Bash and PowerShell guides provided) and decoded directly into ephemeral runner memory during compilation.
- **Dynamic iOS `exportOptions.plist`**: Sanitizes sensitive Apple Developer Team ID, Bundle ID, and Provisioning Profile names by injecting them on the fly from GitHub Secrets.
- **Automated Store Distribution**: Instant deployment to **Apple TestFlight** via App Store Connect API keys and **Google Play Internal Testing Track** via service account JSON credentials.
- **Continuous Versioning**: Increments build versions automatically using `${{ github.run_number }}`.
- **Automated GitHub Releases with Changelog**: Automatically parses git commit messages since the last tag, packages desktop binaries (`.msi`, `.dmg`, `.AppImage`), and generates published release notes.
- **Multi-Channel Team Alerts**: Dispatches immediate notification payloads to Slack webhooks, Discord webhooks, or SMTP Email on build success or failure.

---

## 📁 Project Directory Structure

```
.
├── server.ts                       # Express backend server with Gemini proxy & Vite middlewares
├── index.html                      # HTML5 entry point with responsive viewport & meta tags
├── package.json                    # Project dependencies, build scripts, and metadata
├── vite.config.ts                  # Vite build tool and Tailwind CSS plugin configuration
├── tsconfig.json                   # Strict TypeScript compiler options
├── firebase-applet-config.json     # Firebase project and Firestore client credentials
├── firestore.rules                 # Cloud Firestore security rules
├── GitHub_Actions.md               # Multi-platform CI/CD, code signing & publishing guide
├── src/
│   ├── App.tsx                     # Main application layout, navigation tabs, theme state
│   ├── main.tsx                    # React 19 application bootstrapping
│   ├── index.css                   # Global CSS, squircle mask & 5-theme CSS variable engine
│   ├── firebase.ts                 # Firebase initialization & Firestore error handler
│   ├── components/
│   │   ├── KbtBrandLogo.tsx            # Multi-platform brand logo & title bar asset modal
│   │   ├── ThemeSettingsModal.tsx      # 5-theme selector modal with live preview & persistence
│   │   ├── AudioComparisonMatrix.tsx   # A/B side-by-side playback & waveform overlay comparison
│   │   ├── AudioMatrixPlayer.tsx       # Post-call Web Audio channel isolation & vault review
│   │   ├── AudioEditorDsp.tsx          # Spectral subtraction noise removal & -3dB normalization
│   │   ├── AudioTranscribeStudio.tsx   # AI transcription & automatic summary extraction
│   │   ├── LiveCallSimulator.tsx       # Cube ACR mobile viewport, widget & call scheduler
│   │   ├── RecForgeRecorder.tsx        # RecForge II field recorder with GPS telemetry
│   │   ├── SettingsModal.tsx           # Global Cloud Sync toggle & bandwidth management
│   │   ├── UserAuthBar.tsx             # Firebase Auth Google sign-in & sync status bar
│   │   ├── UserGuideModal.tsx          # 22-language guide with native speech synthesis (TTS)
│   │   ├── InstallationModal.tsx       # Native platform packaging & installer guides
│   │   ├── MapsGroundingExplorer.tsx   # Google Maps Grounding compliance visualizer
│   │   ├── GeminiChatbot.tsx           # Multilingual AI support assistant
│   │   ├── CodeStudioExplorer.tsx      # 22-language code studio & architectural explorer
│   │   └── MilestonesLab.tsx           # Capstone milestones tracking lab (M1-M3)
│   ├── utils/
│   │   ├── audioEngine.ts              # Web Audio API context, synthesis & channel isolator
│   │   └── audioExport.ts              # PCM generator, WAV/MP3 encoders & JSZip packager
│   └── data/
│       ├── simulatorData.ts            # Seed recordings, preset tags & caller profiles
│       ├── brandIcons.tsx              # Authentic vector logos for cellular & VoIP apps
│       ├── languagesMatrix.ts          # 22-language source code snippets & architecture
│       └── translations.ts             # Internationalized User Guide strings (22 languages)
```

---

## 🔒 Security & Firestore Rules

All user documents are partitioned under authenticated user IDs with strict role-based access rules defined in `firestore.rules`:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 📜 License & Compliance Disclaimers

This project is licensed under the **Apache License 2.0**.

**Legal Compliance Notice**: Telephony interception and call recording laws vary substantially by jurisdiction. When deploying in production, ensure adherence to:
- **United States**: Federal wiretap act (18 U.S.C. § 2511) and 12 two-party consent states (California, Florida, Illinois, Pennsylvania, etc.).
- **European Union / UK**: GDPR Article 6 & Article 9, Investigatory Powers Act 2016.
- **Global**: All-Party consent mandates require continuous acoustic tone injection (1400Hz intermittent beeps) or verbal consent disclosure before active recording commences.
