import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

import { createChatRouter, SanitizedChatTurn } from './server/chatSecurity';
import {
  assertProductionAssetsReady,
  resolveDistPaths,
  resolveServerMode,
} from './server/serverConfig';

dotenv.config();

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  const PORT = Number(process.env.PORT || 3000);
  const entryFilePath = fileURLToPath(import.meta.url);
  const mode = resolveServerMode({
    nodeEnv: process.env.NODE_ENV,
    entryFilePath,
  });

  const getGeminiApiKey = () => (process.env.GEMINI_API_KEY || '').trim();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode });
  });

  app.use(
    createChatRouter({
      isGeminiConfigured: () => Boolean(getGeminiApiKey()),
      generateReply: async (contents: SanitizedChatTurn[]) => {
        const apiKey = getGeminiApiKey();
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction:
              'You are an expert marketing assistant for Marketing Studio AI.',
            tools: [{ googleSearch: {} }, { googleMaps: {} }],
          },
        });

        return response.text || '';
      },
    })
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (mode === 'production') {
    const { distDir, indexHtmlPath } = resolveDistPaths();
    assertProductionAssetsReady(indexHtmlPath);

    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );

    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} (${mode})`);
  });
}

createServer().catch((err) => {
  console.error(
    'Failed to start server:',
    err instanceof Error ? err.message : 'Unknown startup error'
  );
  process.exit(1);
});
