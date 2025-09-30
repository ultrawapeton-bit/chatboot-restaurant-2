// ./scripts/openai.ts
import OpenAI from "openai";
import 'dotenv/config'

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

// Chat simple: system + user → string
export async function chat(systemPrompt: string, userText: string): Promise<string> {
  const res = await client.chat.completions.create({
    // Calidad/$$: "gpt-4o" (mejor) o "gpt-4o-mini" (barato/rápido)
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userText },
    ],
    temperature: 0.6,
  });

  return res.choices[0]?.message?.content?.trim() || "No pude generar respuesta.";
}

// (Opcional) splitter si tu plataforma limita longitud por mensaje
export function splitForWhatsapp(msg: string, max = 1200): string[] {
  const parts: string[] = [];
  for (let i = 0; i < msg.length; i += max) parts.push(msg.slice(i, i + max));
  return parts;
}
