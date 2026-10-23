import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Set payload limit for audio uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Lazy server-side Gemini AI client with telemetry user-agent header
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please configure GEMINI_API_KEY in the Secrets panel.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ==============================================================================
// 1. Audio Transcription using gemini-3.5-transcribe
// ==============================================================================
app.post('/api/gemini/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType } = req.body;
    if (!audioBase64) {
      return res.status(400).json({ error: 'Missing audioBase64 payload' });
    }

    const audioPart = {
      inlineData: {
        mimeType: mimeType || 'audio/webm',
        data: audioBase64,
      },
    };

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          audioPart,
          {
            text: 'Transcribe this spoken audio recording verbatim. Identify speaker turns if detectable, and flag if any verbal consent statements or legal disclosures are present.',
          },
        ],
      },
    });

    res.json({
      success: true,
      transcription: response.text || 'No speech detected.',
      model: 'gemini-3.5-transcribe',
    });
  } catch (error: any) {
    console.error('[Gemini Transcribe Error]:', error);
    res.status(500).json({
      error: error?.message || 'Failed to transcribe audio with gemini-3.5-transcribe',
    });
  }
});

// ==============================================================================
// 2. Maps Grounding using gemini-3.8-flash with googleMaps tool
// ==============================================================================
app.post('/api/gemini/maps-grounding', async (req, res) => {
  try {
    const { query, location } = req.body;
    const prompt = query || 'Find telecommunications regulation authorities, legal aid centers, or carrier offices near ' + (location || 'California');

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
        systemInstruction:
          'You are a global telecommunications regulatory and geographic legal assistant. Use Google Maps grounding to provide accurate addresses, coordinates, jurisdictions, and compliance guidance for telephone recording laws.',
      },
    });

    res.json({
      success: true,
      result: response.text,
      groundingMetadata: response.candidates?.[0]?.groundingMetadata || null,
      model: 'gemini-3.8-flash',
    });
  } catch (error: any) {
    console.error('[Gemini Maps Grounding Error]:', error);
    res.status(500).json({
      error: error?.message || 'Failed to fetch Maps Grounded compliance data',
    });
  }
});

// ==============================================================================
// 3. Multi-Turn Chatbot (gemini-4-argon / gemini-3.8-flash / gemini-3.1-flash-lite)
// ==============================================================================
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { messages, model, role } = req.body;

    // Supported models as requested by user
    const selectedModel =
      model === 'gemini-4-argon'
        ? 'gemini-4-argon'
        : model === 'gemini-3.1-flash-lite'
        ? 'gemini-3.1-flash-lite'
        : 'gemini-3.8-flash';

    const systemInstructions: Record<string, string> = {
      architect:
        'You are the Principal Systems Architect for KBT_CallRecorder. You specialize in low-level Android AAudio C++, Rust ring buffers, Java 21 Project Loom virtual threads, and dual-party 1400Hz compliance engines. Provide technical, production-grade guidance.',
      compliance:
        'You are a Global Telecommunications Compliance & Legal Officer. You specialize in one-party vs two-party consent laws, FCC / GDPR / Bundesnetzagentur regulations, 1400Hz audible tone requirements, and tamper-proof SHA-256 audit logs.',
      instructor:
        'You are an International Senior Computer Science Professor guiding students through Milestones 1, 2, and 3 of the KBT_CallRecorder capstone project across 22 programming languages. Be encouraging, precise, and pedagogically thorough.',
    };

    const chosenInstruction =
      systemInstructions[role] || systemInstructions.architect;

    // Format chat history into contents array
    const contents = (messages || []).map((m: { role: string; content: string }) => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: selectedModel,
      contents,
      config: {
        systemInstruction: chosenInstruction,
      },
    });

    res.json({
      success: true,
      reply: response.text,
      modelUsed: selectedModel,
    });
  } catch (error: any) {
    console.error('[Gemini Chat Error]:', error);
    res.status(500).json({
      error: error?.message || 'Failed to process chat with Gemini',
    });
  }
});

// ==============================================================================
// 4. Extract Transcript Summary (Action Items, Names, Phone Numbers)
// ==============================================================================
app.post('/api/gemini/extract-summary', async (req, res) => {
  try {
    const { transcript } = req.body;
    if (!transcript) {
      return res.status(400).json({ error: 'Missing transcript payload' });
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `You are an executive assistant and legal compliance parser. Analyze the following telephone/VoIP audio transcript.
Extract and categorize into JSON:
1. "actionItems": array of objects { "text": string, "assignee": string, "priority": "high" | "medium" | "normal", "category": "follow-up" | "task" | "delivery" | "legal" | "review" }
2. "names": array of objects { "name": string, "role": string }
3. "phoneNumbers": array of objects { "number": string, "context": string }

Transcript:
"""
${transcript}
"""`,
      config: {
        responseMimeType: 'application/json',
      },
    });

    let parsed = {};
    try {
      parsed = JSON.parse(response.text || '{}');
    } catch {
      parsed = { actionItems: [], names: [], phoneNumbers: [] };
    }

    res.json({
      success: true,
      data: parsed,
      model: 'gemini-3.8-flash',
    });
  } catch (error: any) {
    console.error('[Gemini Extract Summary Error]:', error);
    res.status(500).json({
      error: error?.message || 'Failed to extract summary from transcript',
    });
  }
});

// ==============================================================================
// Development / Production Middleware (Vite SPA integration)
// ==============================================================================
async function startServer() {
  try {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(express.static(path.resolve(__dirname, 'dist')));
      app.get('*', (req, res) => {
        res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
      });
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[KBT_CallRecorder] Server listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('[KBT_CallRecorder] Server startup failure:', err);
    process.exit(1);
  }
}

startServer();
