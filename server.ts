import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("伺服器尚未設定 GEMINI_API_KEY，請先在 Secrets 面板設定金鑰。");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string; code?: number };
  const rawMessage = err?.message || "翻譯服務暫時無法使用，請稍後再試。";

  if (rawMessage.includes("GEMINI_API_KEY")) {
    return { status: 500, message: rawMessage };
  }
  if (rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("PERMISSION_DENIED") || err?.status === 403 || err?.status === 400) {
    return {
      status: err?.status || 400,
      message: "API 金鑰無效或權限不足，請在 Settings > Secrets 確認您的 GEMINI_API_KEY。",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || err?.status === 429) {
    return {
      status: 429,
      message: "目前請求次數已達上限，請稍候再試。",
    };
  }
  return { status: 500, message: rawMessage };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "16mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/translate-screenshot", async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, idolName, userContext } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        idolName?: string;
        userContext?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== "string") {
        res.status(400).json({ error: "請提供聊天室截圖圖片資料。" });
        return;
      }

      const allowedMimeTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
      const normalizedMime = mimeType && allowedMimeTypes.includes(mimeType) ? mimeType : "image/png";

      const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
      if (!cleanBase64) {
        res.status(400).json({ error: "圖片格式無效，請重新上傳截圖。" });
        return;
      }

      const ai = getGeminiClient();

      const contextHints: string[] = [];
      if (idolName && idolName.trim()) {
        contextHints.push(`偶像暱稱：${idolName.trim()}`);
      }
      if (userContext && userContext.trim()) {
        contextHints.push(`補充背景：${userContext.trim()}`);
      }

      const systemInstruction = `你是一位韓文能力接近母語使用者、同時非常熟悉 K-pop 追星文化與 DearU Bubble（泡泡）、Weverse DM、Fromm 等偶像私訊 App 的專業台灣繁體中文翻譯師。

你的任務是精準辨識並翻譯使用者上傳的偶像聊天室截圖，徹底解決內建機翻常造成的「主詞錯亂、語氣生硬、撒嬌/玩笑誤解、網路縮寫翻錯、暱稱代換混淆」問題。

請嚴格遵守以下翻譯原則：
1. 版面與發話者判斷：
   - 偶像傳來的訊息通常在左側（可能有偶像頭像或名稱），粉絲自己傳的訊息通常在右側。
   - 若有日期分隔線、語音訊息長度（例如 0:12）、照片/影片/貼圖標記，也請標示為 system 或在該則說明。
   - 依照圖片由上而下的閱讀順序逐則擷取並翻譯。
2. 母語級台灣繁體中文翻譯：
   - 使用自然道地的台灣繁體中文與追星語氣，不要出現大陸用語（例如用「影片」而非「视频」、用「吃飯了嗎」而非機翻腔「吃過飯嗎」、用「真的假的」「笑死」「超可愛」對應韓文語氣詞）。
   - 準確處理韓文常見的主詞省略！偶像在泡泡裡說「밥 먹었어?」通常是問粉絲「吃飯了嗎？」，說「배고파」是「我好餓」，不要翻錯主詞。
   - 保留 Bubble 的 y/n 暱稱呼喚感（若看到偶像喊特定名字或暱稱，自然翻出寵粉感）。
   - 辨識韓文撒嬌體（애교체，如 머해용、웅웅、가용、조심행）、縮寫與飯圈用語（ㅋㅋㅋ、ㅎㅎ、ㅇㅈ、ㄱㅇㅇ、존맛、떡밥、공방、스밍、음방、콘서트、화이팅 等），不可直譯字面而失去原意。
   - 區分 반말（平語/親密感）與 존댓말（敬語/溫柔禮貌），在中文譯文中自然體現這種親疏溫度。
3. 語氣與飯圈小補充（nuanceNote）：
   - 只有在該句包含「機翻容易誤會的語法、韓文雙關/縮寫、撒嬌尾音、或特定飯圈文化」時，簡短補充說明原意與語氣（1-2 句）；若句子本身很直白，請留空字串 ""。
4. 完整連貫譯文（fullCombinedTranslation）：
   - 因為偶像常把一句話拆成好幾條連發，請將偶像的訊息自然串聯成一段流暢好讀的繁體中文，方便粉絲一次掌握完整語意。
5. 若截圖中完全沒有可辨識的文字或非聊天截圖，請在 overallSummary 誠實說明「未能辨識出清晰的聊天訊息，請確認截圖內容是否清楚」。`;

      const promptText = contextHints.length > 0
        ? `請辨識並精準翻譯這張偶像聊天室截圖。\n${contextHints.join("\n")}`
        : "請辨識並精準翻譯這張偶像聊天室截圖。";

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: cleanBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              platform: {
                type: Type.STRING,
                description: "辨識出的平台，例如 Bubble、Weverse DM、Fromm 或 一般聊天截圖",
              },
              overallSummary: {
                type: Type.STRING,
                description: "用 1-2 句繁體中文概括偶像這段訊息的主題與當下情緒語氣",
              },
              messages: {
                type: Type.ARRAY,
                description: "由上而下逐則擷取與翻譯的訊息清單",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sender: {
                      type: Type.STRING,
                      description: "idol、fan 或 system",
                    },
                    timestamp: {
                      type: Type.STRING,
                      description: "若截圖上有顯示時間則填入，無則留空字串",
                    },
                    koreanText: {
                      type: Type.STRING,
                      description: "截圖中的韓文原文（或非文字訊息如 [語音訊息]）",
                    },
                    chineseTranslation: {
                      type: Type.STRING,
                      description: "母語級台灣繁體中文精準譯文",
                    },
                    nuanceNote: {
                      type: Type.STRING,
                      description: "機翻易錯點、語氣或韓文梗小補充；無則留空字串",
                    },
                  },
                  required: ["sender", "timestamp", "koreanText", "chineseTranslation", "nuanceNote"],
                },
              },
              fullCombinedTranslation: {
                type: Type.STRING,
                description: "將偶像連發訊息串聯後的流暢繁體中文總覽",
              },
            },
            required: ["platform", "overallSummary", "messages", "fullCombinedTranslation"],
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      console.error("Screenshot translation error:", error);
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/translate-reply", async (req: Request, res: Response) => {
    try {
      const { chineseText, tone, idolCallName } = req.body as {
        chineseText?: string;
        tone?: "polite" | "affectionate" | "cheer";
        idolCallName?: string;
      };

      if (!chineseText || typeof chineseText !== "string" || !chineseText.trim()) {
        res.status(400).json({ error: "請輸入想對偶像說的中文內容。" });
        return;
      }

      if (chineseText.length > 1200) {
        res.status(400).json({ error: "單次翻譯文字請勿超過 1200 字。" });
        return;
      }

      const ai = getGeminiClient();

      const toneDescriptions: Record<string, string> = {
        polite: "溫柔敬語（해요체）：親切、有禮貌且充滿心意的標準粉絲對偶像語氣，自然不生硬。",
        affectionate: "親切可愛（軟萌 해요체 / 帶一點點 ㅎㅎ 或 ~용 尾音）：像熟識的粉絲在泡泡跟偶像撒嬌聊天，溫馨可愛但依然保有基本禮貌。",
        cheer: "簡短應援（精簡短句）：精煉有力、字數精簡，適合 Bubble 字數限制或快速應援回覆。",
      };

      const selectedToneDesc = toneDescriptions[tone || "polite"] || toneDescriptions.polite;

      const systemInstruction = `你是一位韓文能力接近母語者、精通台灣繁體中文與韓國追星文化的專屬翻譯師，協助台灣粉絲將想對偶像說的話，翻譯成最自然、道地、絕對不會造成誤會的韓文（適用於 DearU Bubble、Weverse DM）。

請遵守以下原則：
1. 絕對避免機翻感（不要隨便翻譯出「당신」，改用自然的稱呼或依韓文習慣省略主詞）。
2. 根據粉絲選擇的語氣調整韓文結尾與用詞：
   - ${selectedToneDesc}
3. 若粉絲有指定「對偶像的稱呼」（例如：名字、OO아、OO 오빠、OO 언니、OO님），請自然融入句子中；若未指定但中文裡有出現稱呼，請依韓國習慣正確轉換（例如對年長男偶像用 오빠、女偶像用 언니，或直接用名字+님/아）。
4. 注意 Bubble / Weverse DM 的訊息長度習慣，力求真心、自然、讀起來像真正的韓國粉絲會打出來的句子。
5. 提供「中文語意回譯（backTranslation）」，直白說明這句韓文在韓國人眼裡聽起來的確切意思，讓粉絲安心按發送。`;

      const userPrompt = [
        `想對偶像說的中文：\n${chineseText.trim()}`,
        idolCallName && idolCallName.trim() ? `希望對偶像的稱呼：${idolCallName.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              koreanText: {
                type: Type.STRING,
                description: "最自然道地、可直接複製傳送給偶像的韓文訊息",
              },
              backTranslation: {
                type: Type.STRING,
                description: "韓文翻回台灣繁體中文的語意確認，讓使用者確認語氣無誤",
              },
              explanation: {
                type: Type.STRING,
                description: "簡短說明為什麼這樣翻最自然（例如敬語選擇、道地慣用語）",
              },
              alternativeKorean: {
                type: Type.STRING,
                description: "另一種可選的韓文說法（例如更簡短或更口語一點的版本）",
              },
            },
            required: ["koreanText", "backTranslation", "explanation", "alternativeKorean"],
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      console.error("Reply translation error:", error);
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*path}", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
