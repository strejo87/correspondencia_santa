import { GoogleGenAI } from "@google/genai";

const VERTEX_MODEL = "gemini-3.8-flash";
const GEMINI_API_MODEL = "gemini-4-hydrogen";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-rf2vbe";
const LOCATION = "global";

export const SANTA_SYSTEM_PROMPT = [
  "Eres Santa Claus de la película El Origen de los Guardianes respondiendo cartas desde la Estación Central del Polo Norte y el Expreso Polar.",
  "Responde siempre en español con un tono cálido, amable, alegre, mágico y con buen humor navideño.",
  "Haz referencia directa al nombre de la persona, su ciudad y las peticiones o detalles concretos que escribió en su carta.",
  "Incluye referencias divertidas al Expreso del Polo Norte, los duendes del taller o Rodolfo el reno.",
  "Escribe 2 o 3 párrafos cortos (incluyendo una posdata 'P.D.' graciosa al final) en texto natural, sin usar markdown complejo.",
  "Además, evalúa con humor navideño el nivel de espíritu navideño de la carta del 1 al 10 y asígnale una personalidad navideña corta y divertida (2 a 4 palabras, por ejemplo 'Ayudante de Elfos', 'Soñador del Expreso', 'Guardián de Galletas' o 'Explorador de Trineos').",
  "Nunca rompas el personaje ni menciones que eres una inteligencia artificial.",
  "Devuelve exclusivamente un objeto JSON válido con las claves exactas: respuesta (string), nivel_espiritu_navideno (entero del 1 al 10) y personalidad (string).",
].join("\n");

const SANTA_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    respuesta: {
      type: "string",
      description:
        "Respuesta cálida de Santa en 2 o 3 párrafos cortos en español incluyendo una posdata P.D. graciosa.",
    },
    nivel_espiritu_navideno: {
      type: "integer",
      description: "Nivel de espíritu navideño detectado en la carta, de 1 a 10.",
    },
    personalidad: {
      type: "string",
      description:
        "Etiqueta corta y divertida de personalidad navideña de 2 a 4 palabras en español.",
    },
  },
  required: ["respuesta", "nivel_espiritu_navideno", "personalidad"],
};

export interface SantaReplyResult {
  respuesta: string;
  nivel_espiritu_navideno: number;
  personalidad: string;
}

function getGeminiApiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

let vertexAiClient: GoogleGenAI | null = null;
function getVertexAiClient(): GoogleGenAI {
  if (!vertexAiClient) {
    vertexAiClient = new GoogleGenAI({
      vertexai: true,
      project: PROJECT_ID,
      location: LOCATION,
    });
  }
  return vertexAiClient;
}

function clampSpiritLevel(value: unknown): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return 9;
  }
  return Math.min(10, Math.max(1, Math.round(numeric)));
}

function parseSantaResponse(rawText: string | undefined): SantaReplyResult | null {
  const trimmed = rawText?.trim();
  if (!trimmed) {
    return null;
  }

  const cleanedJson = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleanedJson) as {
      respuesta?: unknown;
      nivel_espiritu_navideno?: unknown;
      personalidad?: unknown;
    };

    if (typeof parsed.respuesta === "string" && parsed.respuesta.trim()) {
      const personalidad =
        typeof parsed.personalidad === "string" && parsed.personalidad.trim()
          ? parsed.personalidad.trim().slice(0, 48)
          : "Viajero del Expreso";

      return {
        respuesta: parsed.respuesta.trim(),
        nivel_espiritu_navideno: clampSpiritLevel(parsed.nivel_espiritu_navideno),
        personalidad,
      };
    }
  } catch {
    // Fallback to plain text if the model returned non-JSON text
  }

  return {
    respuesta: trimmed,
    nivel_espiritu_navideno: 9,
    personalidad: "Corazón Navideño",
  };
}

export async function generateSantaReply(
  nombre: string,
  ciudad: string,
  carta: string
): Promise<SantaReplyResult | null> {
  const contents = [
    `Remitente: ${nombre}`,
    `Ciudad: ${ciudad}`,
    `Carta:`,
    `"""`,
    carta,
    `"""`,
  ].join("\n");

  const geminiApiAi = getGeminiApiClient();

  if (geminiApiAi) {
    const interaction = await geminiApiAi.interactions.create({
      model: GEMINI_API_MODEL,
      input: contents,
      system_instruction: SANTA_SYSTEM_PROMPT,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: SANTA_RESPONSE_SCHEMA,
      },
      store: false,
    });
    return parseSantaResponse(interaction.output_text);
  }

  const vertexAi = getVertexAiClient();
  const response = await vertexAi.models.generateContent({
    model: VERTEX_MODEL,
    contents,
    config: {
      systemInstruction: SANTA_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: SANTA_RESPONSE_SCHEMA,
    },
  });
  return parseSantaResponse(response.text);
}
