# KBT_CallRecorder: Multi-Platform Production-Grade Capstone Suite

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Platforms](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Windows%20%7C%20macOS%20%7C%20Web-brightgreen.svg)]()
[![Languages](https://img.shields.io/badge/Languages-22%20Polyglot%20Stacks-orange.svg)]()
[![Compliance](https://img.shields.io/badge/Compliance-1400Hz%20Dual--Party%20Consent-purple.svg)]()

> **KBT_CallRecorder** is an advanced, production-grade multi-platform call recording research architecture and capstone project designed for international programming students. Inspired by market leaders including **Cube ACR, Talker ACR, ACR Phone, All Call Recorder, TapeACall Pro, Cube ACR (iOS), and Automatic Call Recorder (iOS)**.

---

## 🧱 System Architecture & 22-Language Matrix

The project is structured into four distinct architectural layers, mapping each language to its real-world production domain:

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
| **Data, Analytics & Compliance** | **Go (Golang)** | High-throughput, distributed ingestion service writing directly to S3-compatible cloud storage block engines. |
| | **Ruby** | Event-driven background worker engine using Sidekiq to coordinate asynchronous post-call operations. |
| | **Scala** | Distributed audio feature streaming pipeline utilizing Akka/Pekko to batch process legal metrics across millions of call records. |
| | **Python** | Deep learning ingestion pipeline implementing Whisper/Conformer models for speaker diarization and automated consent verification. |
| | **SQL** | Relational ledger managing dual-party consent audit trails with precise millisecond-level time-series compliance tracking. |
| | **R** | Statistical engine calculating telephony jitter, frame loss correlation, and regional compliance infraction distributions. |
| | **MATLAB** | Advanced DSP module analyzing dual-tone multi-frequency (DTMF) tones and running acoustic echo cancellation (AEC) simulations. |
| | **COBOL / Assembly** | Legacy core engine validating financial transaction audit logs tied to high-value phone verifications against EBCDIC structural file systems. |

---

## 🛠️ Core Functional Specifications

### 1. Dual-Party Consent Notification Engine (Compliance First)
To avoid legal problems across strict jurisdictions, recording cannot proceed silently when dual-party consent is mandated:
- **Audio Injection Mechanism**: Native layer forks outgoing audio stream and plays a standardized verbal disclosure (*"This call is being recorded for legal compliance"*), or injects an intermittent 1400Hz compliance beep every 15 seconds into the telephone line.
- **Fail-Closed Verification**: If the notification module returns an error or fails to inject the tone, the audio capture buffer is cleared and destroyed immediately.

### 2. Standard Cellular vs. VoIP Splitting Engine
- **Cellular Ingestion**: Uses `AudioSource.VOICE_COMMUNICATION` with telephony state listeners to match numbers with contact identities. On iOS, leverages the 3-way conference bridge model.
- **VoIP Interception**: Uses Android Accessibility tree inspection to detect incoming/outgoing sessions from WhatsApp, Skype, Telegram, and WeChat. Runs a software-defined audio loopback bridge concurrently with the VoIP thread, coupled with the signature Cube ACR floating overlay widget.

---

## 🚀 Milestone Implementation Plan

- **🔥 Milestone 1: Low-Level Audio Ingestion & OS Hooking** (C, C++, Rust, Kotlin, Dart, Bash, PowerShell)
- **⚡ Milestone 2: Signaling, Mixing & Processing Pipeline** (Java, C#, TypeScript, JavaScript, PHP)
- **📊 Milestone 3: Scale Ingestion, Analytics & Compliance Auditing** (Go, Ruby, Python, SQL, R, Scala, MATLAB, COBOL)

---

## 💾 Hybrid Multi-Language Interface (Rust Ring Buffer <-> Java Virtual Thread Mixer)

The core challenge of this project is the boundary where high-performance native collection meets backend streaming pipelines. The codebase includes a production-grade template featuring:
- **Rust Memory Ring Buffer Bridge** (`kbt_ring_buffer.rs`) exposing zero-copy FFI functions: `kbt_ring_create`, `kbt_ring_write_chunk`, `kbt_ring_read_interleaved`, and `kbt_ring_destroy`.
- **Java Virtual Thread Mixer** (`AudioMixerEngine.java`) binding via modern Java 22+ Foreign Function & Memory (FFM) API or JNI, executing concurrent track normalization and downmixing across non-blocking virtual threads.

---

## 🌐 Multilingual User Guide & Native Web TTS

The app provides a complete interactive User Guide translated into **22 internationalization languages**:
English, French, German, Italian, Spanish, Portuguese, Indonesian, Swahili, Turkish, Russian, Chinese, Japanese, Arabic, Urdu, Hindi, Vietnamese, Korean, Farsi/Persian, Marathi, Bangla/Bengali, Tamil, and Telugu.

Features native **`window.speechSynthesis` Text-to-Speech (TTS)** that automatically selects the closest matching voice for each language, with play, pause, resume, pitch, and playback rate controls.

---

## 📦 Native Device Installation

See [`INSTALLATION.md`](./INSTALLATION.md) for complete packaging guides for:
- Android APK / AAB (Google Play policy compliance & Accessibility setup)
- iOS CallKit & PWA 3-way conference recording
- Windows 10/11 MSI & EXE installers
- macOS Universal DMG installer with CoreAudio loopback drivers
