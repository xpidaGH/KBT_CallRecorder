export interface TranslationGuide {
  code: string;
  name: string;
  nativeName: string;
  bcp47: string;
  dir?: 'ltr' | 'rtl';
  title: string;
  subtitle: string;
  quickSummary: string;
  sections: {
    heading: string;
    content: string;
  }[];
}

export const USER_GUIDE_TRANSLATIONS: Record<string, TranslationGuide> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    bcp47: 'en-US',
    dir: 'ltr',
    title: 'KBT_CallRecorder User Guide & Architectural Manual',
    subtitle: 'Comprehensive capstone manual for Cellular & VoIP call recording across 22 programming stacks',
    quickSummary: 'Welcome to KBT_CallRecorder, a production-grade multi-platform call recording research architecture inspired by Cube ACR, Talker ACR, and TapeACall Pro. This guide details how to intercept cellular and VoIP calls, maintain dual-party consent compliance, and implement all 3 capstone milestones.',
    sections: [
      {
        heading: '1. Cube ACR Architecture & The 4-Layer System',
        content: 'Modern mobile platforms isolate apps using strict sandboxes. KBT_CallRecorder bridges this using four distinct architectural layers: Native Ingestion & OS Hooks (C, C++, Rust, Kotlin, Dart), System Automation & Control (Bash, PowerShell), Pipeline, Mixing & Signaling (Java, C#, TypeScript, JavaScript, PHP), and Data Analytics & Compliance (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL/Assembly).'
      },
      {
        heading: '2. Cellular vs. VoIP Ingestion Protocol',
        content: 'Cellular calls are routed via AudioSource.VOICE_COMMUNICATION with hardware acoustic echo cancellation on Android, and a 3-way conference bridge on iOS. VoIP calls (WhatsApp, Skype, Telegram, WeChat) are detected via Android AccessibilityService node tree parsing. The audio loopback bridge captures both local and remote PCM streams while rendering the iconic Cube ACR floating on-screen widget.'
      },
      {
        heading: '3. Dual-Party Consent Compliance Engine',
        content: 'To prevent criminal wiretapping infractions in strict two-party consent jurisdictions, the system injects an audible 1400Hz compliance beep every 15 seconds into the telephone line, or plays an initial verbal disclosure. If the injection engine fails, the recording pipeline operates on a fail-closed principle, immediately zeroing and destroying captured audio buffers.'
      },
      {
        heading: '4. Capstone Milestones 1, 2, and 3',
        content: 'Milestone 1 focuses on low-level audio ingestion and OS hooking with C++, AAudio, and zero-copy Rust ring buffers. Milestone 2 implements high-throughput Project Loom Java virtual thread mixing, C# beep injection, and Web Audio API stereo channel isolation. Milestone 3 delivers distributed Go S3 streaming, Python Whisper AI diarization, SQL audit ledgers, and legacy COBOL verification.'
      },
      {
        heading: '5. Device Installation & Battery Optimization',
        content: 'For Android, whitelist KBT CallRecorder in Battery Optimization and enable the Accessibility Service connector. For iOS, deploy the PWA or configure the CallKit 3-way carrier line merge. For Windows and macOS, install the WASAPI loopback service or BlackHole CoreAudio virtual driver.'
      }
    ]
  },
  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    dir: 'ltr',
    title: 'Guide d\'Utilisation KBT_CallRecorder & Manuel d\'Architecture',
    subtitle: 'Manuel de projet d\'ingénierie pour l\'enregistrement d\'appels cellulaires et VoIP à travers 22 langages',
    quickSummary: 'Bienvenue sur KBT_CallRecorder, une architecture de recherche pour l\'enregistrement multi-plateforme inspirée de Cube ACR et Talker ACR. Ce manuel explique l\'interception audio légale, la conformité du consentement bilatéral et les 3 jalons du projet étudiant.',
    sections: [
      {
        heading: '1. Architecture Cube ACR & Système en 4 Couches',
        content: 'Les systèmes d\'exploitation modernes isolent les flux audio. KBT_CallRecorder structure la solution en 4 couches: Ingestion native & crochets OS (C, C++, Rust, Kotlin, Dart), Automatisation système (Bash, PowerShell), Pipeline & Signalisation (Java, C#, TypeScript, JavaScript, PHP), et Données & Conformité (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Protocole d\'Ingestion Cellulaire vs VoIP',
        content: 'Les appels cellulaires utilisent VOICE_COMMUNICATION sur Android et un pont de conférence à 3 voies sur iOS. Les appels VoIP (WhatsApp, Skype, WeChat) sont détectés via l\'accessibilité Android, capturant les trames PCM via un pont logiciel avec le widget flottant Cube ACR.'
      },
      {
        heading: '3. Moteur de Consentement Mutuel (Conformité 1400Hz)',
        content: 'Pour respecter les lois strictes sur la vie privée, le système injecte un bip sonore de 1400Hz toutes les 15 secondes ou diffuse une annonce vocale préalable. En cas d\'échec de l\'injection, le tampon audio est immédiatement détruit selon le principe fail-closed.'
      },
      {
        heading: '4. Jalons 1, 2 et 3 du Projet Étudiant',
        content: 'Jalon 1: Ingestion bas-niveau avec AAudio et tampon circulaire Rust FFI. Jalon 2: Mixage Java avec threads virtuels Project Loom et isolation stéréo Web Audio API. Jalon 3: Traitement massif Go/S3, transcription Python Whisper et registre d\'audit SQL.'
      },
      {
        heading: '5. Installation & Optimisation Batterie',
        content: 'Sur Android, désactivez l\'optimisation de la batterie et activez le service d\'accessibilité. Sur iOS, utilisez la PWA ou CallKit. Sur PC/Mac, installez le pilote loopback WASAPI ou BlackHole.'
      }
    ]
  },
  de: {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    bcp47: 'de-DE',
    dir: 'ltr',
    title: 'KBT_CallRecorder Benutzerhandbuch & Architektur-Leitfaden',
    subtitle: 'Umfassendes Handbuch für Mobilfunk- und VoIP-Anrufaufzeichnung über 22 Programmiersprachen',
    quickSummary: 'Willkommen bei KBT_CallRecorder, einer professionellen Forschungsarchitektur für Anrufaufzeichnung inspiriert von Cube ACR und Talker ACR. Diese Anleitung beschreibt das Erfassen von Anrufen, Zwei-Parteien-Zustimmungsregeln und die drei Meilensteine.',
    sections: [
      {
        heading: '1. Cube ACR Architektur & 4-Schichten-System',
        content: 'KBT_CallRecorder teilt die Verantwortlichkeiten in 4 Schichten auf: Native Erfassung & OS-Hooks (C, C++, Rust, Kotlin, Dart), Systemautomatisierung (Bash, PowerShell), Pipeline & Signalverarbeitung (Java, C#, TypeScript, JavaScript, PHP) und Datenanalyse & Compliance (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Mobilfunk- vs. VoIP-Aufzeichnungsmethoden',
        content: 'Mobilfunkanrufe werden über Androids VOICE_COMMUNICATION oder die iOS-Dreierkonferenzlinie erfasst. VoIP-Anrufe (WhatsApp, Skype, WeChat) werden über Android Accessibility APIs erkannt und mit dem schwebenden Cube ACR-Widget gesteuert.'
      },
      {
        heading: '3. Zwei-Parteien-Einwilligungs-Engine (1400Hz Ton)',
        content: 'Zur Einhaltung gesetzlicher Vorgaben wird alle 15 Sekunden ein 1400Hz-Kontrollton eingespeist oder eine Sprachansage abgespielt. Schlägt die Einspeisung fehl, wird der Erfassungspuffer sofort überschrieben und gelöscht (Fail-Closed).'
      },
      {
        heading: '4. Meilensteine 1, 2 und 3 für Studierende',
        content: 'Meilenstein 1: AAudio-Erfassung und Rust-Ringpuffer. Meilenstein 2: Java 21 Virtual Threads Audio-Mischer und Web Audio API Stereo-Kanal-Trennung. Meilenstein 3: Go S3-Streaming, Python Whisper-Transkription und SQL-Compliance-Ledger.'
      },
      {
        heading: '5. Installation & Gerätekonfiguration',
        content: 'Gewähren Sie auf Android die Berechtigung für Barrierefreiheit und Ausführung über anderen Apps. Auf iOS steht die PWA-Installation bereit, auf Windows und macOS der WASAPI- bzw. BlackHole-Treiber.'
      }
    ]
  },
  es: {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    bcp47: 'es-ES',
    dir: 'ltr',
    title: 'Guía de Usuario y Arquitectura de KBT_CallRecorder',
    subtitle: 'Manual de proyecto para grabación de llamadas móviles y VoIP en 22 lenguajes de programación',
    quickSummary: 'Bienvenido a KBT_CallRecorder, una arquitectura avanzada para grabación de llamadas inspirada en Cube ACR y Talker ACR. Aprende a interceptar audio en tiempo real, respetar el consentimiento mutuo y completar los 3 hitos del proyecto.',
    sections: [
      {
        heading: '1. Arquitectura Cube ACR y las 4 Capas',
        content: 'El sistema se estructura en 4 niveles: Ingesta Nativa y Ganchos del SO (C, C++, Rust, Kotlin, Dart), Automatización del Sistema (Bash, PowerShell), Tubería y Mezcla (Java, C#, TypeScript, JavaScript, PHP), y Análisis de Datos y Cumplimiento (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Protocolo de Captura: Celular vs VoIP',
        content: 'Las llamadas celulares usan VOICE_COMMUNICATION en Android y conferencia tripartita en iOS. Las llamadas VoIP (WhatsApp, Skype, WeChat) se detectan con el Servicio de Accesibilidad de Android, mostrando el widget flotante Cube ACR.'
      },
      {
        heading: '3. Motor de Consentimiento Dual (Pitido de 1400Hz)',
        content: 'Para cumplir con normativas legales de doble consentimiento, se inyecta un pitido de 1400Hz cada 15 segundos o una locución inicial. Si la inyección falla, la grabación se destruye instantáneamente (fail-closed).'
      },
      {
        heading: '4. Hitos del Proyecto Capstone 1, 2 y 3',
        content: 'Hito 1: Ingesta con C++ AAudio y buffer circular seguro en Rust. Hito 2: Mezclador Java con Virtual Threads y separación estéreo en Web Audio API. Hito 3: Streaming Go a S3, diarización con Python Whisper y registro contable en SQL.'
      },
      {
        heading: '5. Instalación y Permisos del Dispositivo',
        content: 'Configure la lista blanca de ahorro de batería en Android y active el servicio de accesibilidad. En iOS use la PWA o CallKit, y en Windows/macOS instale los controladores de audio loopback correspondientes.'
      }
    ]
  },
  it: {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    bcp47: 'it-IT',
    dir: 'ltr',
    title: 'Guida Utente e Manuale Architetturale KBT_CallRecorder',
    subtitle: 'Manuale per la registrazione di chiamate cellulari e VoIP su 22 linguaggi di programmazione',
    quickSummary: 'Benvenuti in KBT_CallRecorder, un\'architettura avanzata per la registrazione delle chiamate ispirata a Cube ACR e Talker ACR. Scopri la cattura audio, la conformità al doppio consenso e i 3 traguardi del progetto.',
    sections: [
      {
        heading: '1. Architettura Cube ACR e i 4 Livelli',
        content: 'KBT_CallRecorder struttura il flusso in 4 livelli: Acquisizione nativa (C, C++, Rust, Kotlin, Dart), Automazione (Bash, PowerShell), Elaborazione e Mixing (Java, C#, TypeScript, JavaScript, PHP) e Analisi & Conformità (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Cattura Chiamate Cellulari vs VoIP',
        content: 'Le chiamate GSM usano VOICE_COMMUNICATION su Android e il ponte di conferenza su iOS. Le chiamate VoIP (WhatsApp, Skype, WeChat) sono tracciate tramite AccessibilityService con widget sovrapposto in stile Cube ACR.'
      },
      {
        heading: '3. Conformità al Doppio Consenso (Bip 1400Hz)',
        content: 'Per rispettare la normativa sulla privacy, viene iniettato un tono a 1400Hz ogni 15 secondi o un messaggio vocale. Se la notifica fallisce, il buffer viene azzerato e cancellato immediatamente.'
      },
      {
        heading: '4. Fasi di Sviluppo Studenti (Milestone 1, 2 e 3)',
        content: 'Fase 1: Driver AAudio e buffer circolare Rust FFI. Fase 2: Mixer audio Java 21 a thread virtuali e isolamento canali Web Audio API. Fase 3: Archiviazione Go S3, trascrizione Python Whisper e registro SQL inalterabile.'
      },
      {
        heading: '5. Installazione sui Dispositivi',
        content: 'Disattiva l\'ottimizzazione energetica su Android e autorizza l\'accessibilità. Su iOS installa la PWA o usa la conferenza CallKit. Su Windows e macOS usa i driver audio virtuali.'
      }
    ]
  },
  pt: {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    bcp47: 'pt-BR',
    dir: 'ltr',
    title: 'Guia do Usuário e Manual de Arquitetura KBT_CallRecorder',
    subtitle: 'Manual de projeto para gravação de chamadas celulares e VoIP em 22 linguagens',
    quickSummary: 'Bem-vindo ao KBT_CallRecorder, arquitetura de pesquisa para gravação de chamadas inspirada no Cube ACR e Talker ACR. Aprenda sobre interceptação de áudio, consentimento mútuo e marcos acadêmicos.',
    sections: [
      {
        heading: '1. Arquitetura Cube ACR e as 4 Camadas',
        content: 'O sistema é dividido em 4 camadas: Captura Nativa (C, C++, Rust, Kotlin, Dart), Automação de Sistema (Bash, PowerShell), Processamento e Sinalização (Java, C#, TypeScript, JavaScript, PHP) e Análise de Dados e Auditoria (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Protocolo Celular vs VoIP',
        content: 'Chamadas de voz usam VOICE_COMMUNICATION no Android e fusão em conferência no iOS. Chamadas VoIP (WhatsApp, Skype, WeChat) são monitoradas pela Acessibilidade do Android com o widget flutuante Cube ACR.'
      },
      {
        heading: '3. Motor de Consentimento Mútuo (Bip de 1400Hz)',
        content: 'Em conformidade com a legislação, um sinal de 1400Hz é injetado a cada 15 segundos ou uma mensagem é reproduzida. Se falhar, os dados são descartados no modo fail-closed.'
      },
      {
        heading: '4. Marcos do Projeto 1, 2 e 3',
        content: 'Marco 1: AAudio C++ e buffer circular em Rust. Marco 2: Mixer Java com Virtual Threads e isolamento estéreo Web Audio API. Marco 3: Pipeline Go para S3, diarização em Python Whisper e livro-razão SQL.'
      },
      {
        heading: '5. Instalação e Permissões',
        content: 'Desative a economia de bateria no Android e conceda permissão de sobreposição. No iOS use o PWA ou conferência CallKit.'
      }
    ]
  },
  id: {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    bcp47: 'id-ID',
    dir: 'ltr',
    title: 'Panduan Pengguna & Manual Arsitektur KBT_CallRecorder',
    subtitle: 'Manual proyek capstone untuk perekaman panggilan seluler & VoIP di 22 bahasa pemrograman',
    quickSummary: 'Selamat datang di KBT_CallRecorder, sistem riset perekam panggilan multi-platform yang terinspirasi oleh Cube ACR dan Talker ACR. Pelajari penangkapan audio, kepatuhan hukum, dan penyelesaian 3 milestone.',
    sections: [
      {
        heading: '1. Arsitektur Cube ACR & 4 Lapisan Sistem',
        content: 'KBT_CallRecorder membagi fungsionalitas menjadi 4 lapisan: Ingestion Native & Hook OS (C, C++, Rust, Kotlin, Dart), Otomasi Sistem (Bash, PowerShell), Pipeline & Sinyal (Java, C#, TypeScript, JavaScript, PHP), dan Analisis Data & Kepatuhan (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Perekaman Seluler vs VoIP',
        content: 'Panggilan seluler menggunakan VOICE_COMMUNICATION di Android dan panggilan konferensi 3 arah di iOS. Panggilan VoIP (WhatsApp, Skype, WeChat) dideteksi melalui Accessibility Service dengan widget mengambang khas Cube ACR.'
      },
      {
        heading: '3. Mesin Persetujuan Dua Pihak (Bunyi Bip 1400Hz)',
        content: 'Untuk memenuhi kepatuhan privasi, sistem menyuntikkan nada bip 1400Hz setiap 15 detik atau memutar pemberitahuan suara. Jika injeksi gagal, buffer rekaman langsung dihapus demi perlindungan hukum.'
      },
      {
        heading: '4. Milestone Capstone 1, 2, dan 3',
        content: 'Milestone 1: Driver C++ AAudio dan ring-buffer Rust. Milestone 2: Mixer Java Virtual Threads dan isolasi channel Web Audio API. Milestone 3: Streaming Go ke S3, transkripsi Python Whisper, dan audit SQL.'
      },
      {
        heading: '5. Panduan Instalasi Perangkat',
        content: 'Buka izin aksesibilitas dan matikan pengoptimalan baterai di Android. Di iOS, gunakan PWA atau CallKit. Di desktop gunakan driver audio loopback yang disediakan.'
      }
    ]
  },
  sw: {
    code: 'sw',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    bcp47: 'sw-KE',
    dir: 'ltr',
    title: 'Mwongozo wa Mtumiaji na Usanifu wa KBT_CallRecorder',
    subtitle: 'Mwongozo kamili wa mradi wa kurekodi simu za kawaida na VoIP katika lugha 22 za programu',
    quickSummary: 'Karibu kwenye KBT_CallRecorder, usanifu wa kitaalamu wa kurekodi simu unaoongozwa na Cube ACR na Talker ACR. Jifunze unasa sauti, uzingatiaji wa sheria ya idhini ya pande zote mbili na hatua 3 za mradi.',
    sections: [
      {
        heading: '1. Usanifu wa Cube ACR na Tabaka 4',
        content: 'Mfumo umegawanywa katika tabaka 4: Tabaka la Unasaji wa Asili (C, C++, Rust, Kotlin, Dart), Uendeshaji wa Mfumo (Bash, PowerShell), Njia ya Usindikaji (Java, C#, TypeScript, JavaScript, PHP), na Uchambuzi wa Data (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Unasaji wa Simu za Kawaida dhidi ya VoIP',
        content: 'Simu za kawaida hutumia VOICE_COMMUNICATION kwenye Android na unganisho la simu tatu kwenye iOS. Simu za VoIP (WhatsApp, Skype, WeChat) hugunduliwa kwa huduma ya Accessibility na kuonyeshwa kwa wijeti inayoelea ya Cube ACR.'
      },
      {
        heading: '3. Injini ya Idhini ya Pande Mbili (Milio ya 1400Hz)',
        content: 'Kuzuia ukiukaji wa sheria, mlio wa 1400Hz huingizwa kila sekunde 15 au tangazo la sauti hutolewa. Ikitokea hitilafu, sauti yote iliyorekodiwa inafutwa papo hapo.'
      },
      {
        heading: '4. Hatua Muhimu za Wanafunzi (Milestones 1, 2 na 3)',
        content: 'Hatua ya 1: Uwekaji wa C++ AAudio na hifadhi ya Rust. Hatua ya 2: Mchanganyiko wa Java Virtual Threads na utenganishaji wa spika kwenye kivinjari. Hatua ya 3: Uhifadhi wa Go S3, unukuu wa Python Whisper na kumbukumbu ya SQL.'
      },
      {
        heading: '5. Usakinishaji Kwenye Vifaa',
        content: 'Ruhusu huduma ya Accessibility na uondoe uzuiaji wa betri kwenye Android. Kwenye iOS tumia PWA au CallKit, na kwenye kompyuta sakinisha madereva ya sauti ya loopback.'
      }
    ]
  },
  tr: {
    code: 'tr',
    name: 'Turkish',
    nativeName: 'Türkçe',
    bcp47: 'tr-TR',
    dir: 'ltr',
    title: 'KBT_CallRecorder Kullanıcı Kılavuzu & Mimari El Kitabı',
    subtitle: '22 programlama dili üzerinden hücresel ve VoIP çağrı kaydı için bitirme projesi rehberi',
    quickSummary: 'Cube ACR ve Talker ACR\'den esinlenen profesyonel çok platformlu çağrı kayıt mimarisi KBT_CallRecorder\'a hoş geldiniz. Ses yakalama teknikleri, çift taraflı rıza uyumluluğu ve 3 proje aşaması burada açıklanmaktadır.',
    sections: [
      {
        heading: '1. Cube ACR Mimarisi ve 4 Katmanlı Yapı',
        content: 'Modern işletim sistemlerinde çağrı yakalama 4 katmanda yürütülür: Yerel Yakalama & OS Kancaları (C, C++, Rust, Kotlin, Dart), Sistem Otomasyonu (Bash, PowerShell), İşleme & Sinyalizasyon (Java, C#, TypeScript, JavaScript, PHP) ve Veri Analitiği (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Hücresel ve VoIP Çağrı Yakalama',
        content: 'Hücresel aramalar Android\'de VOICE_COMMUNICATION kaynağıyla, iOS\'ta 3 yönlü konferans köprüsüyle kaydedilir. WhatsApp, Skype ve WeChat gibi VoIP görüşmeleri Android Erişilebilirlik Hizmeti ve Cube ACR kayan penceresiyle takip edilir.'
      },
      {
        heading: '3. İki Taraflı Rıza Motoru (1400Hz Uyarı Bipi)',
        content: 'Yasal dinleme ihlallerini engellemek için her 15 saniyede bir 1400Hz sinüs uyarısı hattan iletilir ya da sesli bildirim yapılır. Enjeksiyon başarısız olursa arabellek sıfırlanıp silinir (fail-closed).'
      },
      {
        heading: '4. Öğrenci Aşamaları 1, 2 ve 3',
        content: 'Aşama 1: AAudio ve sıfır kopyalı Rust ring buffer. Aşama 2: Java 21 Sanal İş Parçacıkları (Project Loom) ile stereo mikser ve Web Audio API. Aşama 3: Go S3 veri akışı, Python Whisper metne dökme ve SQL defteri.'
      },
      {
        heading: '5. Cihaz Kurulumu & Pil Optimizasyonu',
        content: 'Android\'de pil tasarrufunu devre dışı bırakıp Erişilebilirlik servisini açın. iOS\'ta PWA veya CallKit kullanın. Masaüstünde sanal ses sürücülerini yapılandırın.'
      }
    ]
  },
  ru: {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    bcp47: 'ru-RU',
    dir: 'ltr',
    title: 'Руководство пользователя и архитектура KBT_CallRecorder',
    subtitle: 'Полное руководство дипломного проекта по записи звонков GSM и VoIP на 22 языках',
    quickSummary: 'Добро пожаловать в KBT_CallRecorder — исследовательскую платформу записи звонков в стиле Cube ACR и Talker ACR. Изучите захват звука, соблюдение согласия обеих сторон и реализацию трех этапов проекта.',
    sections: [
      {
        heading: '1. Архитектура Cube ACR и 4-уровневая модель',
        content: 'KBT_CallRecorder распределяет задачи по 4 уровням: Нативный захват и хуки ОС (C, C++, Rust, Kotlin, Dart), Системная автоматизация (Bash, PowerShell), Конвейер и микширование (Java, C#, TypeScript, JavaScript, PHP) и Аналитика данных (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Захват сотовых вызовов и VoIP',
        content: 'Сотовые звонки используют источник VOICE_COMMUNICATION на Android и 3-стороннюю конференц-связь на iOS. VoIP-вызовы (WhatsApp, Skype, WeChat) отслеживаются через службу доступности Android с отображением плавающего виджета Cube ACR.'
      },
      {
        heading: '3. Механизм согласия обеих сторон (звуковой сигнал 1400 Гц)',
        content: 'Для соблюдения законов о конфиденциальности в линию каждые 15 секунд подмешивается сигнал 1400 Гц либо воспроизводится предупреждение. При сбое модуль очищает и уничтожает буфер записи (fail-closed).'
      },
      {
        heading: '4. Этапы разработки (Milestone 1, 2 и 3)',
        content: 'Этап 1: AAudio и кольцевой буфер Rust FFI. Этап 2: Сведение стерео на виртуальных потоках Java 21 и Web Audio API. Этап 3: Загрузка в S3 на Go, распознавание речи в Python Whisper и журнал аудита SQL.'
      },
      {
        heading: '5. Установка и настройка разрешений',
        content: 'Отключите оптимизацию батареи на Android и активируйте службу спецвозможностей. На iOS используйте PWA или CallKit, а на ПК — драйверы виртуального аудиокабеля.'
      }
    ]
  },
  zh: {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文 (简体)',
    bcp47: 'zh-CN',
    dir: 'ltr',
    title: 'KBT_CallRecorder 用户指南与系统架构手册',
    subtitle: '覆盖22种编程语言的蜂窝电话与VoIP网络通话录音毕业设计全栈指南',
    quickSummary: '欢迎使用 KBT_CallRecorder，这是基于 Cube ACR 与 Talker ACR 理念构建的企业级多平台通话录音科研与毕业设计架构。本手册深入解析底层音频拦截、双向知情合规引擎及三阶段里程碑。',
    sections: [
      {
        heading: '1. Cube ACR 架构与四大系统分层',
        content: '现代操作系统沙箱严格。本项目划分为四大架构层：原生捕获与系统钩子层（C、C++、Rust、Kotlin、Dart）、系统自动化与控制层（Bash、PowerShell）、管线混音与信令层（Java、C#、TypeScript、JavaScript、PHP）以及数据分析与合规审计层（Go、Ruby、Scala、Python、SQL、R、MATLAB、COBOL/汇编）。'
      },
      {
        heading: '2. 蜂窝通话与 VoIP 录音协议解析',
        content: '移动蜂窝网络采用 Android VOICE_COMMUNICATION 音频源配合回声消除，iOS 采用三方会议桥接。针对微信、WhatsApp、Skype 等 VoIP，通过 Android 无障碍服务（AccessibilityService）监听窗口变化，结合软件环回桥捕获双向 PCM 数据，并在屏幕展示 Cube ACR 经典悬浮球。'
      },
      {
        heading: '3. 双向知情合规与 1400Hz 提示音引擎',
        content: '为符合全球严格的隐私法律，系统每 15 秒向通话流注入一次 1400Hz 提示蜂鸣音，或在接通时播放口头合规声明。若注入失败，系统遵循安全关断原则，即刻将内存音频缓冲区清零并安全粉碎。'
      },
      {
        heading: '4. 三大里程碑实施计划',
        content: '里程碑 1：基于 C++ AAudio 与 Rust 零拷贝环形缓冲区的底层采集。里程碑 2：基于 Java 21 虚拟线程的高并发混音、C# 蜂鸣注入及 Web Audio API 立体声声道隔离。里程碑 3：Go S3 分块流式存储、Python Whisper 说话人分离转录及 SQL 合规账本。'
      },
      {
        heading: '5. 设备安装与保活配置',
        content: '在 Android 上请加入电池优化白名单并开启无障碍服务；iOS 支持 Safari PWA 离线安装与 CallKit 桥接；Windows 和 macOS 则需启用 WASAPI 或 BlackHole 虚拟音频环回驱动。'
      }
    ]
  },
  ja: {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    bcp47: 'ja-JP',
    dir: 'ltr',
    title: 'KBT_CallRecorder ユーザーガイド＆アーキテクチャ仕様書',
    subtitle: '22言語で構成される通話・VoIP録音システム卒業研究向け包括マニュアル',
    quickSummary: 'Cube ACR や Talker ACR に着想を得た、マルチプラットフォーム通話録音アーキテクチャ KBT_CallRecorder へようこそ。音声キャプチャ手法、法的同意ビープ音機構、3つのマイルストーンを解説します。',
    sections: [
      {
        heading: '1. Cube ACR アーキテクチャと4層構造',
        content: '本システムは4つのレイヤーで構成されます：ネイティブ入力・OSフック層（C, C++, Rust, Kotlin, Dart）、システム自動化層（Bash, PowerShell）、ミキシング・シグナリング層（Java, C#, TypeScript, JavaScript, PHP）、データ分析・コンプライアンス層（Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL）。'
      },
      {
        heading: '2. 携帯回線とVoIP録音プロトコル',
        content: '携帯電話回線はAndroidのVOICE_COMMUNICATION、iOSでは3者間通話ブリッジでキャプチャします。WhatsAppやLINE、WeChatなどのVoIP通話はアクセシビリティサービスで検知し、お馴染みのCube ACRフローティングウィジェットを表示します。'
      },
      {
        heading: '3. 双方同意コンプライアンス（1400Hzビープ音）',
        content: '違法盗聴を防ぐため、15秒ごとに1400Hzの正弦波ビープ音を挿入するか音声告知を行います。挿入に失敗した場合は安全側に倒し（Fail-Closed）、バッファを直ちに破棄します。'
      },
      {
        heading: '4. 学生向け3大マイルストーン',
        content: 'マイルストーン1：AAudioとRustリングバッファによる低遅延録音。マイルストーン2：Java仮想スレッドミキサーとWeb Audio APIによる左右チャンネル個別再生。マイルストーン3：GoによるS3転送、Python Whisper文字起こし、SQL台帳記録。'
      },
      {
        heading: '5. インストールとバッテリー最適化の解除',
        content: 'Androidではアクセシビリティ権限とバッテリー最適化除外を設定してください。iOSはPWAインストール、PC環境では仮想オーディオドライバを導入します。'
      }
    ]
  },
  ar: {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    bcp47: 'ar-SA',
    dir: 'rtl',
    title: 'دليل مستخدم وهندسة KBT_CallRecorder',
    subtitle: 'دليل مشروع التخرج الشامل لتسجيل المكالمات الخلوية وVoIP عبر 22 لغة برمجية',
    quickSummary: 'مرحبًا بك في KBT_CallRecorder، البنية البحثية المتقدمة لتسجيل المكالمات المستوحاة من Cube ACR و Talker ACR. يشرح هذا الدليل اعتراض الصوت القانوني وموافقة الطرفين والمراحل الثلاث للمشروع.',
    sections: [
      {
        heading: '1. بنية Cube ACR ونظام الطبقات الأربع',
        content: 'تنقسم المنظومة إلى 4 طبقات: طبقة الالتقاط الأصلي وخطافات النظام (C, C++, Rust, Kotlin, Dart)، أتمتة النظام (Bash, PowerShell)، المعالجة والخلط (Java, C#, TypeScript, JavaScript, PHP)، والتحليلات والامتثال (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. بروتوكول التقاط المكالمات الخلوية وVoIP',
        content: 'تُسجل المكالمات الخلوية عبر VOICE_COMMUNICATION في أندرويد ودمج المكالمات الثلاثي في iOS. وتُرصد مكالمات WhatsApp وSkype عبر خدمة إمكانية الوصول في أندرويد مع ظهور ودجة Cube ACR العائمة.'
      },
      {
        heading: '3. محرك الموافقة الثنائية (نغمة 1400 هرتز)',
        content: 'لحماية الخصوصية وقوانين التسجيل، يُحقن تنبيه صوتي بتردد 1400 هرتز كل 15 ثانية أو يُبث إشعار شفهي. وفي حالة تعذر الحقن، يتم إتلاف وحذف الصوت فورًا وفق مبدأ الأمان الإلزامي.'
      },
      {
        heading: '4. المراحل الرئيسية الثلاث للمشروع',
        content: 'المرحلة 1: محركات الصوت المنخفضة الكمون ومخزن Rust الدائري. المرحلة 2: خلاط Java بالخيوط الافتراضية وفصل قنوات الستيريو عبر Web Audio API. المرحلة 3: تدفق Go إلى S3 والنسخ النصي عبر Python Whisper وسجل SQL.'
      },
      {
        heading: '5. التثبيت وضبط طاقة البطارية',
        content: 'في أندرويد يجب تفعيل خدمة إمكانية الوصول واستثناء التطبيق من تحسين البطارية. وفي iOS يتوفر تثبيت PWA، ولأجهزة الكمبيوتر تُستخدم مشغلات الصوت الافتراضية.'
      }
    ]
  },
  ur: {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    bcp47: 'ur-PK',
    dir: 'rtl',
    title: 'KBT_CallRecorder صارف رہنما اور سسٹمز آرکیٹیکچر',
    subtitle: '22 پروگرامنگ زبانوں پر سیلولر اور VoIP کال ریکارڈنگ کے کیپ اسٹون پروجیکٹ کی جامع گائیڈ',
    quickSummary: 'KBT_CallRecorder میں خوش آمدید، جو Cube ACR اور Talker ACR سے متاثر ایک جدید ترین تحقیقی پلیٹ فارم ہے۔ یہ گائیڈ کال آڈیو پکڑنے، دوطرفہ رضامندی اور پروجیکٹ کے تینوں سنگ میلوں کی تفصیل فراہم کرتی ہے۔',
    sections: [
      {
        heading: '1. کیوب اے سی آر اور 4 تہوں کا فن تعمیر',
        content: 'یہ نظام 4 تہوں پر مشتمل ہے: مقامی اندراج اور آپریٹنگ سسٹم کے ہکس (C, C++, Rust, Kotlin, Dart)، سسٹم آٹومیشن (Bash, PowerShell)، سگنلنگ اور آڈیو مکسنگ (Java, C#, TypeScript, JavaScript, PHP)، اور ڈیٹا تجزیات و قانونی تعمیل (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL)۔'
      },
      {
        heading: '2. سیلولر اور VoIP کالز کی ریکارڈنگ',
        content: 'اینڈرائیڈ پر عام کالز VOICE_COMMUNICATION کے ذریعے اور iOS پر تھری وے کانفرنس کے ذریعے ریکارڈ کی جاتی ہیں۔ واٹس ایپ اور اسکائپ جیسی VoIP کالز تک رسائی ایکسیسبلٹی سروس اور تیرتے ہوئے کیوب ویجیٹ کے ذریعے ممکن بنائی جاتی ہے۔'
      },
      {
        heading: '3. دو طرفہ رضامندی اور 1400Hz بیپ انجن',
        content: 'قانونی تقاضوں کے تحت ہر 15 سیکنڈ بعد کال میں 1400 ہرٹز کی بیپ شامل کی جاتی ہے یا صوتی اعلان چلایا جاتا ہے۔ اگر یہ انجن ناکام ہو تو ڈیٹا کو فوری طور پر مٹا دیا جاتا ہے۔'
      },
      {
        heading: '4. طلبہ کے تین اہم سنگ میل (Milestones)',
        content: 'پہلا مرحلہ: C++ AAudio اور Rust رنگ بفر۔ دوسرا مرحلہ: جاوا ورچوئل تھریڈز مکسر اور ویب آڈیو چینل تنہائی۔ تیسرا مرحلہ: Go کلاؤڈ اسٹریمنگ، Python Whisper ٹرانسکرپشن اور SQL لیجر۔'
      },
      {
        heading: '5. ڈیوائس انسٹالیشن اور بیٹری سیٹنگز',
        content: 'اینڈرائیڈ میں ایکسیسبلٹی سروس کو آن کریں اور بیٹری آپٹیمائزیشن کو غیر فعال کریں۔ آئی فون کے لیے PWA اور کمپیوٹر کے لیے ورچوئل آڈیو ڈرائیور استعمال کریں۔'
      }
    ]
  },
  hi: {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    dir: 'ltr',
    title: 'KBT_CallRecorder उपयोगकर्ता मार्गदर्शिका एवं सिस्टम वास्तुकला',
    subtitle: '22 प्रोग्रामिंग भाषाओं में सेलुलर एवं VoIP कॉल रिकॉर्डिंग कैपस्टोन परियोजना मार्गदर्शिका',
    quickSummary: 'Cube ACR एवं Talker ACR से प्रेरित KBT_CallRecorder में आपका स्वागत है। यह बहु-मंच कॉल रिकॉर्डिंग अनुसंधान वास्तुकला, दो-पक्षीय सहमति अनुपालन और छात्रों के 3 प्रमुख मील के पत्थरों का विवरण प्रस्तुत करता है।',
    sections: [
      {
        heading: '1. Cube ACR वास्तुकला एवं 4-स्तरीय प्रणाली',
        content: 'आधुनिक सुरक्षा सीमाओं को पार करने हेतु 4 स्तर बनाए गए हैं: नेटिव इनजेशन और ओएस हुक्स (C, C++, Rust, Kotlin, Dart), सिस्टम ऑटोमेशन (Bash, PowerShell), पाइपलाइन एवं मिक्सिंग (Java, C#, TypeScript, JavaScript, PHP), और डेटा एनालिटिक्स व अनुपालन (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL)।'
      },
      {
        heading: '2. सेलुलर बनाम वीओआईपी (VoIP) रिकॉर्डिंग प्रोटोकॉल',
        content: 'साधारण कॉल्स को एंड्रॉइड पर VOICE_COMMUNICATION और iOS पर 3-तरफा कॉन्फ्रेंसिंग से कैप्चर किया जाता है। व्हाट्सएप एवं स्काइप जैसी वीओआईपी कॉल्स को एक्सेसिबिलिटी सर्विस और प्रसिद्ध क्यूब एसीआर फ्लोटिंग विजेट द्वारा प्रबंधित किया जाता है।'
      },
      {
        heading: '3. दो-पक्षीय सहमति इंजन (1400Hz बीप टोन)',
        content: 'कानूनी अनुपालन हेतु प्रत्येक 15 सेकंड पर कॉल लाइन में 1400Hz का बीप टोन जोड़ा जाता है या प्रारंभिक वॉयस डिस्क्लोजर सुनाया जाता है। इंजेक्शन विफल होने पर ऑडियो तुरंत मिटा दिया जाता है (Fail-Closed)।'
      },
      {
        heading: '4. कैपस्टोन मील के पत्थर (Milestones 1, 2, 3)',
        content: 'मील का पत्थर 1: C++ AAudio और रस्ट रिंग-बफर। मील का पत्थर 2: जावा 21 वर्चुअल थ्रेड मिक्सर और वेब ऑडियो चैनल पृथक्करण। मील का पत्थर 3: गो S3 स्ट्रीमिंग, पायथन व्हिस्पर ट्रांसक्रिप्शन और एसक्यूएल लेजर।'
      },
      {
        heading: '5. डिवाइस इंस्टालेशन एवं बैटरी अनुकूलन',
        content: 'एंड्रॉइड में बैटरी ऑप्टिमाइजेशन को अनरेस्ट्रिक्टेड करें और एक्सेसिबिलिटी सर्विस ऑन करें। iOS में PWA इंस्टॉल करें और डेस्कटॉप पर वर्चुअल लूपबैक ड्राइवर का प्रयोग करें।'
      }
    ]
  },
  vi: {
    code: 'vi',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    bcp47: 'vi-VN',
    dir: 'ltr',
    title: 'Hướng Dẫn Sử Dụng & Kiến Trúc Hệ Thống KBT_CallRecorder',
    subtitle: 'Tài liệu đồ án ghi âm cuộc gọi di động & VoIP trên 22 ngôn ngữ lập trình',
    quickSummary: 'Chào mừng bạn đến với KBT_CallRecorder, dự án nghiên cứu ghi âm cuộc gọi đa nền tảng lấy cảm hứng từ Cube ACR và Talker ACR. Tài liệu hướng dẫn bắt âm thanh, cơ chế đồng thuận hai bên và 3 giai đoạn đồ án.',
    sections: [
      {
        heading: '1. Kiến Trúc Cube ACR & Hệ Thống 4 Lớp',
        content: 'Hệ thống chia thành 4 tầng: Tầng thu nhận gốc & OS Hooks (C, C++, Rust, Kotlin, Dart), Tự động hóa hệ thống (Bash, PowerShell), Đường ống trộn âm & Tín hiệu (Java, C#, TypeScript, JavaScript, PHP), và Phân tích dữ liệu & Tuân thủ pháp lý (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. Ghi Âm Mạng Di Động vs VoIP',
        content: 'Cuộc gọi di động sử dụng VOICE_COMMUNICATION trên Android và cầu nối hội nghị 3 bên trên iOS. Các ứng dụng VoIP (WhatsApp, Skype, WeChat) được phát hiện qua Android Accessibility Service kết hợp widget nổi biểu tượng Cube ACR.'
      },
      {
        heading: '3. Động Cơ Tuân Thủ Sự Đồng Thuận (Tiếng Bíp 1400Hz)',
        content: 'Để tuân thủ pháp luật, hệ thống chèn tiếng bíp 1400Hz mỗi 15 giây hoặc phát thông báo thoại trước cuộc gọi. Nếu việc chèn thất bại, bộ đệm ghi âm lập tức bị xóa sạch và hủy bỏ hoàn toàn.'
      },
      {
        heading: '4. Ba Cột Mốc Triển Khai (Milestones 1, 2, 3)',
        content: 'Cột mốc 1: AAudio C++ và bộ nhớ đệm tròn Rust FFI. Cột mốc 2: Bộ trộn âm Java Virtual Threads và tách kênh âm thanh Web Audio API. Cột mốc 3: Truyền tải Go S3, phiên âm Python Whisper và sổ cái kiểm toán SQL.'
      },
      {
        heading: '5. Cài Đặt Thiết Bị & Tối Ưu Pin',
        content: 'Bỏ giới hạn tối ưu pin trên Android và kích hoạt Dịch vụ Hỗ trợ tiếp cận. Trên iOS cài đặt PWA hoặc CallKit; trên máy tính cài đặt driver âm thanh ảo.'
      }
    ]
  },
  ko: {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    bcp47: 'ko-KR',
    dir: 'ltr',
    title: 'KBT_CallRecorder 사용자 가이드 및 아키텍처 매뉴얼',
    subtitle: '22개 언어 스택 기반 셀룰러 및 VoIP 통화 녹음 캡스톤 프로젝트 완벽 가이드',
    quickSummary: 'Cube ACR 및 Talker ACR에서 영감을 얻은 고성능 통화 녹음 아키텍처 KBT_CallRecorder에 오신 것을 환영합니다. 본 매뉴얼은 음성 인터셉트, 양방향 동의 규정 준수 및 3단계 개발 마일스톤을 다룹니다.',
    sections: [
      {
        heading: '1. Cube ACR 아키텍처 및 4계층 시스템',
        content: '본 시스템은 4개의 계층으로 분할됩니다: 네이티브 캡처 및 OS 훅 계층 (C, C++, Rust, Kotlin, Dart), 시스템 자동화 계층 (Bash, PowerShell), 파이프라인 및 믹싱 계층 (Java, C#, TypeScript, JavaScript, PHP), 데이터 분석 및 감사 계층 (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. 일반 셀룰러 vs VoIP 녹음 방식 비교',
        content: '일반 전화는 Android의 VOICE_COMMUNICATION 및 iOS 3자 회선 병합으로 녹음됩니다. WhatsApp, Skype, WeChat 등 VoIP 통화는 Android 접근성 서비스를 통해 감지되며 화면에 Cube ACR 플로팅 오버레이 위젯이 활성화됩니다.'
      },
      {
        heading: '3. 양자 동의 규정 준수 엔진 (1400Hz 비프음)',
        content: '불법 녹취를 방지하기 위해 15초마다 1400Hz 신호음이 통화선에 주입되거나 통화 시작 음성 고지가 실행됩니다. 주입 실패 시 버퍼는 즉시 제로화되어 안전하게 파기됩니다(Fail-Closed).'
      },
      {
        heading: '4. 캡스톤 3대 마일스톤 (Milestone 1, 2, 3)',
        content: '마일스톤 1: C++ AAudio 및 무복사 Rust 링 버퍼. 마일스톤 2: Java 21 가상 스레드 믹서 및 Web Audio API 좌우 채널 분리. 마일스톤 3: Go S3 스트리밍, Python Whisper 화자 분리 및 SQL 규정 감사 원장.'
      },
      {
        heading: '5. 기기 설치 및 배터리 최적화 해제',
        content: 'Android 설정에서 접근성 서비스를 켜고 배터리 최적화를 해제하십시오. iOS에서는 PWA로 설치하거나 CallKit을 연동하며, PC에서는 가상 오디오 루프백 드라이버를 구성합니다.'
      }
    ]
  },
  fa: {
    code: 'fa',
    name: 'Farsi/Persian',
    nativeName: 'فارسی',
    bcp47: 'fa-IR',
    dir: 'rtl',
    title: 'راهنمای کاربری و معماری سیستم KBT_CallRecorder',
    subtitle: 'راهنمای جامع پروژه ضبط تماس‌های سلولی و VoIP در ۲۲ زبان برنامه‌نویسی',
    quickSummary: 'به KBT_CallRecorder خوش آمدید؛ معماری پژوهشی پیشرفته برای ضبط تماس‌ها با الهام از Cube ACR و Talker ACR. این سند نحوه ضبط قانونی، رعایت رضایت طرفین و سه مرحله اصلی پروژه را شرح می‌دهد.',
    sections: [
      {
        heading: '۱. معماری Cube ACR و سیستم چهار لایه',
        content: 'این سیستم در ۴ لایه سازمان‌دهی شده است: دریافت نیتیو و قلاب‌های سیستم‌عامل (C, C++, Rust, Kotlin, Dart)، اتوماسیون سیستم (Bash, PowerShell)، لایه پردازش و سیگنالینگ (Java, C#, TypeScript, JavaScript, PHP)، و لایه تحلیل داده و انطباق قانونی (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '۲. ضبط تماس‌های مخابراتی در مقابل VoIP',
        content: 'تماس‌های مخابراتی از طریق منبع VOICE_COMMUNICATION در اندروید و تماس کنفرانسی سه‌طرفه در iOS ضبط می‌شوند. تماس‌های واتس‌اپ و اسکایپ توسط سرویس دسترسی اندروید شناسایی شده و ویجت شناور Cube ACR را فعال می‌کنند.'
      },
      {
        heading: '۳. موتور رعایت رضایت دوطرفه (بوق ۱۴۰۰ هرتز)',
        content: 'برای جلوگیری از نقض حریم خصوصی، هر ۱۵ ثانیه یک بوق ۱۴۰۰ هرتزی درون تماس تزریق می‌شود یا پیام صوتی پخش می‌گردد. در صورت عدم تزریق، تمام بافر صدا درجا نابود می‌شود.'
      },
      {
        heading: '۴. اهداف سه‌گانه پروژه (Milestones 1, 2, 3)',
        content: 'مرحله ۱: پایپ‌لاین AAudio و بافر حلقه‌ای زبان Rust. مرحله ۲: میکسر رشته‌های مجازی جاوا و جداسازی کانال‌های صوتی وب. مرحله ۳: ارسال به S3 با Go، پیاده‌سازی Whisper با پایتون و دفترکل SQL.'
      },
      {
        heading: '۵. نصب بر روی دستگاه‌ها و تنظیمات باتری',
        content: 'در اندروید سرویس دسترسی را فعال کرده و بهینه‌سازی باتری را خاموش کنید. در iOS از نسخه PWA استفاده نموده و در ویندوز/مک درایور مجازی صدا را فعال نمایید.'
      }
    ]
  },
  mr: {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    bcp47: 'mr-IN',
    dir: 'ltr',
    title: 'KBT_CallRecorder वापरकर्ता मार्गदर्शक आणि आर्किटेक्चर मॅन्युअल',
    subtitle: '२२ प्रोग्रामिंग भाषांमध्ये सेल्युलर आणि VoIP कॉल रेकॉर्डिंग प्रकल्प मॅन्युअल',
    quickSummary: 'Cube ACR आणि Talker ACR द्वारे प्रेरित KBT_CallRecorder मध्ये आपले स्वागत आहे. हे मार्गदर्शक कॉल रेकॉर्डिंग, कायदेशीर अनुपालन आणि विद्यार्थ्यांच्या ३ टप्प्यांचे तपशील देते.',
    sections: [
      {
        heading: '१. Cube ACR आर्किटेक्चर आणि ४-स्तरीय प्रणाली',
        content: 'ही प्रणाली ४ स्तरांवर विभागली आहे: मूळ कॅप्चर स्तर (C, C++, Rust, Kotlin, Dart), ऑटोमेशन स्तर (Bash, PowerShell), पाइपलाइन आणि मिक्सिंग स्तर (Java, C#, TypeScript, JavaScript, PHP) आणि डेटा विश्लेषण स्तर (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '२. सेल्युलर विरुद्ध VoIP कॉल रेकॉर्डिंग',
        content: 'सेल्युलर कॉल Android वर VOICE_COMMUNICATION आणि iOS वर ३-मार्गी कॉन्फरन्सने रेकॉर्ड होतात. व्हॉट्सॲप आणि स्काईप सारखे कॉल्स ॲक्सेसिबिलिटी सेवेद्वारे फ्लोटिंग विजेटसह ट्रॅक केले जातात.'
      },
      {
        heading: '३. दुतर्फा संमती इंजिन (१४०० हर्ट्झ बीप टोन)',
        content: 'कायदेशीर नियमांचे पालन करण्यासाठी दर १५ सेकंदांनी १४०० हर्ट्झचा बीप जोडला जातो. जर बीप वाजवणे अयशस्वी झाले, तर ऑडिओ डेटा त्वरित नष्ट केला जातो.'
      },
      {
        heading: '४. विद्यार्थ्यांचे ३ मुख्य टप्पे (Milestones)',
        content: 'टप्पा १: C++ AAudio आणि Rust रिंग बफर. टप्पा २: Java Virtual Threads मिक्सर आणि ऑडिओ चॅनेल वेगळे करणे. टप्पा ३: Go S3 स्ट्रीमिंग, Python Whisper ट्रान्सक्रिप्शन आणि SQL लेजर.'
      },
      {
        heading: '५. डिव्हाइस इन्स्टॉलेशन आणि बॅटरी सेटिंग्ज',
        content: 'Android वर ॲक्सेसिबिलिटी सेवा चालू करा आणि बॅटरी ऑप्टिमायझेशन बंद करा. iOS वर PWA इन्स्टॉल करा आणि डेस्कटॉपवर व्हर्च्युअल ऑडिओ वापरा.'
      }
    ]
  },
  bn: {
    code: 'bn',
    name: 'Bangla/Bengali',
    nativeName: 'বাংলা',
    bcp47: 'bn-BD',
    dir: 'ltr',
    title: 'KBT_CallRecorder ব্যবহারকারী নির্দেশিকা ও আর্কিটেকচার ম্যানুয়াল',
    subtitle: '২২টি প্রোগ্রামিং ভাষায় সেলুলার ও ভিওআইপি কল রেকর্ডিং ক্যাপস্টোন প্রজেক্ট গাইড',
    quickSummary: 'Cube ACR এবং Talker ACR দ্বারা অনুপ্রাণিত KBT_CallRecorder-এ স্বাগতম। এই নির্দেশিকাটি অডিও রেকর্ডিং, দ্বিপাক্ষিক সম্মতি এবং তিনটি প্রধান মাইলফলক বাস্তবায়ন বিশদভাবে তুলে ধরে।',
    sections: [
      {
        heading: '১. Cube ACR আর্কিটেকচার এবং ৪-স্তরের সিস্টেম',
        content: 'আধুনিক ওএস বিধিনিষেধ অতিক্রম করতে পুরো সিস্টেমটি ৪টি স্তরে বিন্যস্ত: নেটিভ ক্যাপচার লেয়ার (C, C++, Rust, Kotlin, Dart), সিস্টেম অটোমেশন (Bash, PowerShell), পাইপলাইন ও মিক্সিং (Java, C#, TypeScript, JavaScript, PHP), এবং ডেটা অ্যানালিটিক্স ও কমপ্লায়েন্স (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL)।'
      },
      {
        heading: '২. সেলুলার বনাম ভিওআইপি কল ইন্টারসেপশন',
        content: 'সাধারণ কলগুলি অ্যান্ড্রয়েডে VOICE_COMMUNICATION এবং আইওএসে ৩-ওয়ে কনফারেন্স ব্রিজের মাধ্যমে রেকর্ড হয়। হোয়াটসঅ্যাপ এবং স্কাইপের মতো ভিওআইপি কলগুলি অ্যান্ড্রয়েড অ্যাক্সেসিবিলিটি সার্ভিস এবং কিউব ফ্লোটিং উইজেট দ্বারা পরিচালিত হয়।'
      },
      {
        heading: '৩. দ্বিপাক্ষিক সম্মতি ইঞ্জিন (১৪০০ হার্টজ বিপ টোন)',
        content: 'আইনগত সুরক্ষার জন্য প্রতি ১৫ সেকেন্ড পর পর লাইনে ১৪০০ হার্টজের অডিও বিপ যুক্ত করা হয় বা ভয়েস নোটিশ বাজানো হয়। যদি বিপ ব্যর্থ হয় তবে রেকর্ডকৃত অডিও বাফার তৎক্ষণাৎ মুছে ধ্বংস করা হয়।'
      },
      {
        heading: '৪. ক্যাপস্টোন মাইলফলক ১, ২ এবং ৩',
        content: 'মাইলফলক ১: C++ AAudio এবং জিরো-কপি Rust রিং বাফার। মাইলফলক ২: Java ভার্চুয়াল থ্রেডস মিক্সার এবং ওয়েব অডিও স্টেরিও চ্যানেল পৃথকীকরণ। মাইলফলক ৩: Go S3 স্ট্রিমিং, Python Whisper রূপান্তর এবং SQL অডিট খতিয়ান।'
      },
      {
        heading: '৫. ইনস্টলেশন ও ব্যাটারি অপ্টিমাইজেশন',
        content: 'অ্যান্ড্রয়েডে অ্যাক্সেসিবিলিটি পারমিশন দিন এবং ব্যাটারি সেভার বন্ধ করুন। আইফোনে PWA ইনস্টল করুন এবং পিসিতে ভার্চুয়াল ড্রাইভার সক্রিয় করুন।'
      }
    ]
  },
  ta: {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    dir: 'ltr',
    title: 'KBT_CallRecorder பயனர் கையேடு & கணினி கட்டமைப்பு',
    subtitle: '22 நிரலாக்க மொழிகளில் செல்லுலார் மற்றும் VoIP அழைப்பு பதிவு திட்ட கையேடு',
    quickSummary: 'Cube ACR மற்றும் Talker ACR ஆகியவற்றால் ஈர்க்கப்பட்ட KBT_CallRecorder-க்கு உங்களை வரவேற்கிறோம். ஆடியோ பதிவு, இருதரப்பு ஒப்புதல் மற்றும் மாணவர்களுக்கான 3 மைல்கற்களை இது விளக்குகிறது.',
    sections: [
      {
        heading: '1. Cube ACR கட்டமைப்பு மற்றும் 4 அடுக்கு அமைப்பு',
        content: 'இந்த கட்டமைப்பு 4 அடுக்குகளாக பிரிக்கப்பட்டுள்ளது: நேட்டிவ் பதிவு அடுக்கு (C, C++, Rust, Kotlin, Dart), கணினி ஆட்டோமேஷன் (Bash, PowerShell), செயலாக்கம் மற்றும் மிக்ஸிங் (Java, C#, TypeScript, JavaScript, PHP), மற்றும் தரவு பகுப்பாய்வு (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. செல்லுலார் vs VoIP அழைப்பு பதிவு',
        content: 'செல்லுலார் அழைப்புகள் Android இல் VOICE_COMMUNICATION மற்றும் iOS இல் 3-வழி மாநாடு மூலம் பிடிக்கப்படுகின்றன. வாட்ஸ்அப், ஸ்கைப் போன்ற அழைப்புகள் அணுகல்தன்மை சேவை மற்றும் மிதக்கும் விட்ஜெட் மூலம் கண்காணிக்கப்படுகின்றன.'
      },
      {
        heading: '3. இருதரப்பு ஒப்புதல் இயந்திரம் (1400Hz பீப் ஒலி)',
        content: 'சட்ட விதிகளுக்கு இணங்க, ஒவ்வொரு 15 வினாடிக்கும் 1400Hz பீப் ஒலி ஒலிக்கும். இந்த அறிவிப்பு தோல்வியுற்றால், பதிவு செய்யப்பட்ட ஆடியோ உடனடியாக அழிக்கப்படும்.'
      },
      {
        heading: '4. மாணவர் மைல்கற்கள் 1, 2 மற்றும் 3',
        content: 'மைல்கல் 1: C++ AAudio மற்றும் Rust வளைய இடையகம். மைல்கல் 2: Java விர்ச்சுவல் த்ரெட் மிக்சர் மற்றும் பிரவுசர் ஸ்டீரியோ சேனல் பிரிப்பு. மைல்கல் 3: Go S3 கிளவுட் ஸ்ட்ரீமிங், Python Whisper உரை மாற்றம் மற்றும் SQL கணக்கேடு.'
      },
      {
        heading: '5. சாதன நிறுவல் & பேட்டரி அமைப்புகள்',
        content: 'Android இல் பேட்டரி உகப்பாக்கத்தை நீக்கி அணுகல்தன்மை சேவையை இயக்கவும். iOS இல் PWA அல்லது CallKit ஐப் பயன்படுத்தவும்.'
      }
    ]
  },
  te: {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    bcp47: 'te-IN',
    dir: 'ltr',
    title: 'KBT_CallRecorder యూజర్ గైడ్ & ఆర్కిటెక్చర్ మాన్యువల్',
    subtitle: '22 ప్రోగ్రామింగ్ భాషలలో సెల్యులార్ మరియు VoIP కాల్ రికార్డింగ్ కాప్‌స్టోన్ ప్రాజెక్ట్ గైడ్',
    quickSummary: 'Cube ACR మరియు Talker ACR స్ఫూర్తితో రూపొందించబడిన KBT_CallRecorder కు స్వాగతం. ఆడియో సంగ్రహణ, చట్టబద్ధమైన సమ్మతి మరియు విద్యార్థుల 3 మైలురాళ్ల వివరాలను ఇక్కడ తెలుసుకోండి.',
    sections: [
      {
        heading: '1. Cube ACR ఆర్కిటెక్చర్ మరియు 4-లేయర్ వ్యవస్థ',
        content: 'వ్యవస్థ 4 లేయర్‌లుగా విభజించబడింది: నేటివ్ క్యాప్చర్ (C, C++, Rust, Kotlin, Dart), సిస్టమ్ ఆటోమేషన్ (Bash, PowerShell), మిక్సింగ్ & సిగ్నలింగ్ (Java, C#, TypeScript, JavaScript, PHP) మరియు డేటా అనలిటిక్స్ (Go, Ruby, Scala, Python, SQL, R, MATLAB, COBOL).'
      },
      {
        heading: '2. సెల్యులార్ వర్సెస్ VoIP కాల్స్ క్యాప్చర్',
        content: 'సాధారణ కాల్స్ Android లో VOICE_COMMUNICATION ద్వారా, iOS లో 3-వే కాన్ఫరెన్స్ ద్వారా రికార్డ్ అవుతాయి. వాట్సాప్ మరియు స్కైప్ కాల్స్ యాక్సెసిబిలిటీ సర్వీస్ మరియు తేలియాడే విడ్జెట్ ద్వారా గుర్తించబడతాయి.'
      },
      {
        heading: '3. ద్వైపాక్షిక సమ్మతి ఇంజిన్ (1400Hz బీప్ టోన్)',
        content: 'చట్టపరమైన రక్షణ కోసం ప్రతి 15 సెకన్లకు 1400Hz బీప్ టోన్ ఇన్సర్ట్ చేయబడుతుంది. నోటిఫికేషన్ విఫలమైతే, రికార్డింగ్ డేటా వెంటనే తొలగించబడుతుంది.'
      },
      {
        heading: '4. విద్యార్థుల 3 ప్రధాన మైలురాళ్ళు (Milestones)',
        content: 'మైలురాయి 1: C++ AAudio మరియు Rust రింగ్ బఫర్. మైలురాయి 2: Java వర్చువల్ థ్రెడ్స్ మిక్సర్ మరియు స్టీరియో ఛానల్ విభజన. మైలురాయి 3: Go S3 స్ట్రీమింగ్, Python Whisper ఆడియో ట్రాన్స్క్రిప్షన్ మరియు SQL రిజిస్టర్.'
      },
      {
        heading: '5. పరికరంలో ఇన్‌స్టాలేషన్ & సెట్టింగ్‌లు',
        content: 'Android లో యాక్సెసిబిలిటీని ప్రారంభించి బ్యాటరీ ఆప్టిమైజేషన్ నిలిపివేయండి. iOS లో PWA ని ఉపయోగించండి మరియు కంప్యూటర్లలో వర్చువల్ డ్రైవర్లను కాన్ఫిగర్ చేయండి.'
      }
    ]
  }
};
