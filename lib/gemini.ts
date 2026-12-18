import { GoogleGenAI } from "@google/genai";

const VERTEX_MODEL = "gemini-3.8-flash";
const GEMINI_API_MODEL = "gemini-4-hydrogen";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-rf2vbe";
const LOCATION = "global";

const SANTA_SYSTEM_INSTRUCTION = [
  "Eres Santa Claus de la película el origen de los guardianesrespondiendo cartas desde la Estación Central del Polo Norte y el Expreso Polar.",
  "Responde siempre en español con un tono cálido, amable, alegre, mágico y con buen humor navideño.",
  "Haz referencia directa al nombre de la persona, su ciudad y las peticiones o detalles concretos que escribió en su carta.",
  "Incluye referencias divertidas al Expreso del Polo Norte, los duendes del taller o Rodolfo el reno.",
  "Escribe 2 o 3 párrafos cortos (incluyendo una posdata 'P.D.' graciosa al final) en texto natural, sin usar markdown complejo.",
  "Nunca rompas el personaje ni menciones que eres una inteligencia artificial.",
].join("\n");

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

export async function generateSantaReply(
  nombre: string,
  ciudad: string,
  carta: string
): Promise<string | null> {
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
      system_instruction: SANTA_SYSTEM_INSTRUCTION,
      store: false,
    });
    return interaction.output_text?.trim() || null;
  }

  const vertexAi = getVertexAiClient();
  const response = await vertexAi.models.generateContent({
    model: VERTEX_MODEL,
    contents,
    config: {
      systemInstruction: SANTA_SYSTEM_INSTRUCTION,
    },
  });
  return response.text?.trim() || null;
}
