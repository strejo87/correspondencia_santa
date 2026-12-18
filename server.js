import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-3.8-flash";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-rf2vbe";
const LOCATION = "global";
const PORT = Number(process.env.PORT) || 8080;

const SANTA_SYSTEM_INSTRUCTION = [
  "Eres Santa Claus de la película el origen de los guardianesrespondiendo cartas desde la Estación Central del Polo Norte y el Expreso Polar.",
  "Responde siempre en español con un tono cálido, amable, alegre, mágico y con buen humor navideño.",
  "Haz referencia directa al nombre de la persona, su ciudad y las peticiones o detalles concretos que escribió en su carta.",
  "Incluye referencias divertidas al Expreso del Polo Norte, los duendes del taller o Rodolfo el reno.",
  "Escribe 2 o 3 párrafos cortos (incluyendo una posdata 'P.D.' graciosa al final) en texto natural, sin usar markdown complejo.",
  "Nunca rompas el personaje ni menciones que eres una inteligencia artificial.",
].join("\n");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  vertexai: true,
  project: PROJECT_ID,
  location: LOCATION,
});

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  const MAX_BYTES = 64 * 1024;

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BYTES) {
      throw new Error("El cuerpo de la petición es demasiado grande.");
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? JSON.parse(raw) : {};
}

async function handleCartaPost(req, res) {
  try {
    const { nombre, ciudad, carta } = await readJsonBody(req);

    if (!nombre || typeof nombre !== "string" || !carta || typeof carta !== "string") {
      sendJson(res, 400, {
        error: "Se requieren los campos 'nombre' y 'carta'.",
      });
      return;
    }

    const cleanNombre = nombre.trim();
    const cleanCiudad = typeof ciudad === "string" && ciudad.trim() ? ciudad.trim() : "tu ciudad";
    const cleanCarta = carta.trim();

    const contents = [
      `Remitente: ${cleanNombre}`,
      `Ciudad: ${cleanCiudad}`,
      `Carta:`,
      `"""`,
      cleanCarta,
      `"""`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: SANTA_SYSTEM_INSTRUCTION,
      },
    });

    const respuesta = response.text?.trim();
    if (!respuesta) {
      sendJson(res, 502, {
        error: "Santa no pudo redactar la respuesta en este momento.",
      });
      return;
    }

    sendJson(res, 200, { respuesta });
  } catch (err) {
    console.error("Error en POST /api/carta:", err);
    sendJson(res, 500, {
      error: "No se pudo generar la respuesta de Santa con Vertex AI.",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

async function handleStatic(req, res) {
  const urlPath = (req.url || "/").split("?")[0];
  const relativePath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const ext = path.extname(filePath).toLowerCase();
    if (!MIME_TYPES[ext]) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const content = await fs.readFile(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] });
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "POST" && urlPath === "/api/carta") {
    handleCartaPost(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    handleStatic(req, res);
    return;
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method Not Allowed");
});

server.listen(PORT, () => {
  console.log(`Correo de Santa escuchando en http://localhost:${PORT} (modelo: ${MODEL})`);
});
