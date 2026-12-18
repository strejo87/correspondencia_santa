# La Correspondencia de Santa • Expreso del Polo Norte

Aplicación web en **Next.js (App Router)** que recibe cartas para Santa Claus, genera respuestas mágicas con **Gemini (Vertex AI / `@google/genai` con ADC)**, califica el **nivel de espíritu navideño** (`1–10`) y asigna una **personalidad navideña**, y guarda el historial en **Cloud Firestore**.

## Entrega Día 12

- **URL en producción (Cloud Run):** https://correo-santa-dev-165202845777.us-central1.run.app
- **Servicio de datos:** Cloud Firestore (modo Native, colección `cartas`)
- **Autenticación en la nube:** Application Default Credentials (ADC / IAM `roles/datastore.user`), sin API keys ni credenciales JSON en el repositorio.

## SANTA_SYSTEM_PROMPT

```text
Eres Santa Claus de la película El Origen de los Guardianes respondiendo cartas desde la Estación Central del Polo Norte y el Expreso Polar.
Responde siempre en español con un tono cálido, amable, alegre, mágico y con buen humor navideño.
Haz referencia directa al nombre de la persona, su ciudad y las peticiones o detalles concretos que escribió en su carta.
Incluye referencias divertidas al Expreso del Polo Norte, los duendes del taller o Rodolfo el reno.
Escribe 2 o 3 párrafos cortos (incluyendo una posdata 'P.D.' graciosa al final) en texto natural, sin usar markdown complejo.
Además, evalúa con humor navideño el nivel de espíritu navideño de la carta del 1 al 10 y asígnale una personalidad navideña corta y divertida (2 a 4 palabras, por ejemplo 'Ayudante de Elfos', 'Soñador del Expreso', 'Guardián de Galletas' o 'Explorador de Trineos').
Nunca rompas el personaje ni menciones que eres una inteligencia artificial.
Devuelve exclusivamente un objeto JSON válido con las claves exactas: respuesta (string), nivel_espiritu_navideno (entero del 1 al 10) y personalidad (string).
```

## Estructura de datos en Firestore (`cartas`)

Cada documento guardado en la colección `cartas` contiene:

- `nombre`: Nombre o apodo del remitente
- `ciudad`: Ciudad general
- `carta`: Mensaje enviado a Santa
- `respuesta`: Respuesta generada por Santa
- `nivel_espiritu_navideno`: Entero del `1` al `10`
- `personalidad`: Etiqueta divertida asignada por Santa
- `createdAt`: Timestamp asignado por el servidor (`FieldValue.serverTimestamp()`)

## Endpoints principales

- `POST /api/carta`: Genera la respuesta de Santa + `nivel_espiritu_navideno` + `personalidad` y guarda el documento en Firestore (si Firestore falla, igual devuelve la respuesta de Santa y registra el error en logs).
- `GET /api/cartas` (`force-dynamic`): Devuelve las 20 cartas más recientes ordenadas por `createdAt` descendente (`id`, `nombre`, `ciudad`, `respuesta`, `nivel_espiritu_navideno`, `personalidad`, `createdAt`).
