import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: { sizeLimit: "10mb" },
  },
};

function toGeminiContents(messages: any[]): any[] {
  return messages.map((msg) => {
    const role = msg.role === "assistant" ? "model" : "user";

    if (typeof msg.content === "string") {
      return { role, parts: [{ text: msg.content }] };
    }

    if (Array.isArray(msg.content)) {
      const parts = msg.content.map((block: any) => {
        if (block.type === "text") return { text: block.text };
        if (block.type === "document" && block.source?.type === "base64") {
          return { inlineData: { mimeType: block.source.media_type, data: block.source.data } };
        }
        return { text: "" };
      });
      return { role, parts };
    }

    return { role, parts: [{ text: String(msg.content) }] };
  });
}

function hasWebSearch(tools?: any[]): boolean {
  if (!tools || !tools.length) return false;
  return tools.some((t) => t.type === "web_search_20250305" || t.type === "google_search");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY não configurada no servidor." });

  try {
    const { messages, tools, system, max_tokens } = req.body;

    const geminiBody: any = {
      contents: toGeminiContents(messages),
      generationConfig: {
        maxOutputTokens: max_tokens || 4000,
        temperature: 0.7,
      },
    };

    if (system) {
      geminiBody.systemInstruction = { parts: [{ text: system }] };
    }

    if (hasWebSearch(tools)) {
      geminiBody.tools = [{ googleSearch: {} }];
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(geminiBody),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || `Gemini HTTP ${response.status}` });
    }

    // Normaliza para o mesmo shape que o frontend já espera (Anthropic-like)
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .filter((p: any) => p.text)
      .map((p: any) => p.text)
      .join("\n");

    return res.status(200).json({ content: [{ type: "text", text }] });
  } catch (err: any) {
    console.error("[/api/gemini]", err);
    return res.status(500).json({ error: err.message || "Erro interno." });
  }
}
