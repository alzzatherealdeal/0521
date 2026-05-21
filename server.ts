import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize server-side Gemini client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Translation API Route
app.post("/api/translate", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ error: "번역할 한국어 텍스트를 입력해 주세요." });
    }

    if (!apiKey) {
      console.warn("GEMINI_API_KEY environment variable is not defined");
      // Provide fallback mock translations if API Key is not set yet, so it won't crash on boot in UI test.
      return res.json({
        english: "API Key is missing. Please set GEMINI_API_KEY in Settings > Secrets.",
        japanese: "API Key가 설정되지 않았습니다.",
        japaneseRomaji: "API Key ga settei sarete imasen.",
        chinese: "API Key 未设置。",
        chinesePinyin: "API Key wèi shèzhì."
      });
    }

    const sysPrompt = "You are a professional translator specializing in Korean to English, Japanese, and Chinese. " +
                      "Always translate the provided Korean text into natural, everyday colloquial expressions in all three target languages. " +
                      "For Japanese and Chinese, you must also provide clear phonetic pronunciations (Romaji for Japanese, Pinyin for Chinese) so that users can learn how to read them.";

    const prompt = `Translate this Korean text: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: sysPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            english: {
              type: Type.STRING,
              description: "A natural everyday English translation of the expression."
            },
            japanese: {
              type: Type.STRING,
              description: "A natural everyday Japanese translation."
            },
            japaneseRomaji: {
              type: Type.STRING,
              description: "Romaji pronunciation (e.g. 'Konnichiwa')"
            },
            chinese: {
              type: Type.STRING,
              description: "A natural everyday Chinese translation (Simplified Hanzi)."
            },
            chinesePinyin: {
              type: Type.STRING,
              description: "Pinyin pronunciation with tone marks (e.g. 'Nǐ hǎo')"
            }
          },
          required: ["english", "japanese", "japaneseRomaji", "chinese", "chinesePinyin"]
        }
      }
    });

    const parsedResult = JSON.parse(response.text || "{}");
    return res.json(parsedResult);
  } catch (error: any) {
    console.error("Translation routing error:", error);
    return res.status(500).json({ error: error?.message || "API translate error" });
  }
});

// Start server and handle static files / Vite middleware
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

start();
