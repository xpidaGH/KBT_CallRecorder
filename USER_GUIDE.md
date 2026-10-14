# KBT_CallRecorder: Multi-Platform Production-Grade Capstone Architecture & User Guide

Welcome to **KBT_CallRecorder**, an enterprise-grade, multi-platform call recording research architecture and capstone project designed for advanced international computer science and engineering students. 

Inspired by industry pioneers including **Cube ACR, Talker ACR, ACR Phone, All Call Recorder, TapeACall Pro, Cube ACR (iOS), and Automatic Call Recorder (iOS)**, this project demonstrates how to capture standard cellular calls as well as VoIP audio streams across third-party communication applications (such as WhatsApp, Skype, Telegram, WeChat, and Viber), enforce strict international dual-party consent legal compliance, and process high-throughput audio data at cloud scale.

---

## 1. System Overview & The 4-Layer Architecture

Modern operating systems (Android 10+, iOS 14+) enforce strict application sandboxing and restrict direct hardware line recording. To overcome these constraints legitimately, KBT_CallRecorder splits responsibilities across 4 architectural layers spanning 22 programming languages:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                               KBT_CallRecorder Client App                                │
│                   (Android: Kotlin / iOS: Swift / Multi-Platform: Dart)                  │
└───────────────────────────┬───────────────────────────────────┬──────────────────────────┘
                            │                                   │
             ┌──────────────┴──────────────┐     ┌──────────────┴──────────────┐
             ▼                             ▼     ▼                             ▼
┌───────────────────────────────┐               ┌──────────────────────────────────────────┐
│    Native Ingestion & Hooks   │               │           Platform Automation            │
│ • Android VoIP: Accessibility │               │ • Desktop Automation: PowerShell, Bash   │
│ • Telephony/OS: C++, C        │               │ • Native Bridges: JNI, Cgo, Rust FFI     │
│ • Desktop Systems: Rust       │               │ • Telemetry & Sandbox: ADB Diagnostics   │
└───────────────┬───────────────┘               └──────────────────┬───────────────────────┘
                │                                                  │
                └───────────────────────┬──────────────────────────┘
                                        │ IPC / FFI / Streams
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                            Core Pipeline & Backend Ecosystem                             │
│ • Audio Transcoding, Mixing & DSP: Java (Virtual Threads), C# (.NET 10 TPL)              │
│ • Real-time Signaling & Orchestration: TypeScript, JavaScript, PHP                       │
│ • High-Throughput Analytics & Transcripts: Go, Ruby (Sidekiq), Scala (Pekko)             │
│ • Data Science, DSP Analysis & Ledger: R, Python (Whisper AI), MATLAB, SQL, COBOL/Asm    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Cellular vs. VoIP Ingestion Mechanics

### Cellular Ingestion (PSTN / LTE / VoLTE / 5G)
- **Android**: Direct access to `AudioSource.VOICE_CALL` has been restricted since Android 9. The ingestion engine falls back to `AudioSource.VOICE_COMMUNICATION` with hardware acoustic echo cancellation (AEC) and automatic gain control (AGC) coupled with an active TelephonyManager state listener (`TelephonyCallback.CallStateListener`).
- **iOS**: Pure background hardware line interception is prohibited by iOS sandbox rules. Standard cellular calls are recorded using the **3-way PSTN merger line strategy** (pioneered by TapeACall): the app initiates a conference bridge with a secure KBT PSTN ingestion server, and the carrier mixes local + remote caller streams into a dual-channel recording.

### VoIP Ingestion (WhatsApp, Skype, Telegram, WeChat)
- **Accessibility Tree Parsing**: The Android `KbtAccessibilityService` monitors `AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED` filtered for packages such as `com.whatsapp`, `com.skype.raider`, and `com.tencent.mm`. It extracts the remote caller name, active call status, and window transitions.
- **Audio Routing**: A software-defined audio loopback bridge running concurrently with the active VoIP call thread captures outgoing and incoming PCM frames via low-latency C++ AAudio / OpenSL ES streams.
- **Floating Overlay Widget**: Inspired by Cube ACR, when a VoIP session begins, a floating overlay view (`WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY`) appears on-screen, allowing the user to initiate, pause, mute, or tag recording moments in real-time.

---

## 3. Dual-Party Consent Compliance Engine (Compliance First)

Across many jurisdictions (e.g., California, Germany, UK, Australia), recording telephone conversations without dual-party consent is a criminal offense. KBT_CallRecorder implements a strict, compliance-first mechanism:

1. **Intermittent 1400Hz Compliance Beep**: Injects a standardized 1400Hz sine wave tone for 250 milliseconds every 15 seconds into the outgoing audio stream.
2. **Verbal Disclosure Notice**: Plays an audio announcement upon call connection: *"Notice: This call is being recorded for legal compliance and quality assurance."*
3. **Fail-Closed Protection**: The recording pipeline fails closed. If the compliance notification engine detects an injection error or if compliance is disabled in a strict-jurisdiction geofence, the active PCM audio buffer is immediately overwritten with zeros and deleted from disk.

---

## 4. Student Capstone Milestones

### Milestone 1: Low-Level Audio Ingestion & OS Hooking
- **Languages**: C++, C, Rust, Kotlin, Dart/Flutter, Bash, PowerShell
- **Focus**: Building AAudio capture pipelines, zero-copy Rust ring buffers over FFI, Kotlin Accessibility Services for WhatsApp window detection, and automated ADB sandbox testing scripts.

### Milestone 2: Signaling, Mixing & Processing Pipeline
- **Languages**: Java, C#, TypeScript, JavaScript, PHP
- **Focus**: TypeScript gRPC session signaling gateway, Java 21+ Virtual Threads (Project Loom) dual-track PCM mixer, C# 1400Hz compliance beep injector, Web Audio API stereo channel isolation dashboard, and PHP HMAC-signed chunked upload token generator.

### Milestone 3: Scale Ingestion, Analytics & Compliance Auditing
- **Languages**: Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL/Assembly
- **Focus**: High-throughput Go S3 chunk streaming, Ruby Sidekiq post-recording async tasks, Python Whisper speaker diarization, Scala Pekko bulk legal auditor, SQL immutable compliance ledger, R/MATLAB jitter and DTMF analysis, and legacy COBOL financial verification audits.

---

## 5. Web Dashboard & Mobile Simulator Features

1. **Interactive Mobile Simulator**: Experience live Cellular and VoIP (WhatsApp, Skype, WeChat) recording sessions with the floating Cube ACR widget.
2. **Web Audio API Channel Isolation**: In post-call review, switch between Stereo Mix, Left Channel Only (Local caller), or Right Channel Only (Remote caller).
3. **Multi-Language Text-to-Speech (TTS)**: Built-in cross-browser speech synthesis for 22 languages with speed, pitch, and voice controls.
4. **Codebase Explorer**: Complete production-ready source code across all 22 languages and the Rust-Java FFI bridge.
5. **Virtual Milestone Runners**: Execute benchmarks, unit tests, and validation routines directly within the applet.

---

## 6. Internationalization Support (22 Languages)

This guide is available in 22 languages in the app's top bar and User Guide modal:
1. English
2. French (Français)
3. German (Deutsch)
4. Italian (Italiano)
5. Spanish (Español)
6. Portuguese (Português)
7. Indonesian (Bahasa Indonesia)
8. Swahili (Kiswahili)
9. Turkish (Türkçe)
10. Russian (Русский)
11. Chinese (中文)
12. Japanese (日本語)
13. Arabic (العربية)
14. Urdu (اردو)
15. Hindi (हिन्दी)
16. Vietnamese (Tiếng Việt)
17. Korean (한국어)
18. Farsi/Persian (فارسی)
19. Marathi (मराठी)
20. Bangla/Bengali (বাংলা)
21. Tamil (தமிழ்)
22. Telugu (తెలుగు)
