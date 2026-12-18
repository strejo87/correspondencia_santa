import { NextResponse } from "next/server";
import { getFirestoreClient, type CartaPublica } from "@/lib/firestore";

export const dynamic = "force-dynamic";

function serializeTimestamp(value: unknown): string | null {
  if (!value) {
    return null;
  }
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const maybeToDate = (value as { toDate?: () => Date }).toDate;
    if (typeof maybeToDate === "function") {
      return maybeToDate.call(value).toISOString();
    }
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return null;
}

function normalizeSpiritLevel(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(10, Math.max(1, Math.round(value)));
}

export async function GET() {
  try {
    const db = getFirestoreClient();
    const snapshot = await db
      .collection("cartas")
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const cartas: CartaPublica[] = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        nombre: typeof data.nombre === "string" ? data.nombre : "Anónimo",
        ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
        respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
        nivel_espiritu_navideno: normalizeSpiritLevel(
          data.nivel_espiritu_navideno
        ),
        personalidad:
          typeof data.personalidad === "string" && data.personalidad.trim()
            ? data.personalidad.trim()
            : null,
        createdAt: serializeTimestamp(data.createdAt),
      };
    });

    return NextResponse.json(
      { cartas },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    const errorCode =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: unknown }).code
        : undefined;
    const message = err instanceof Error ? err.message : String(err);
    const isPermissionOrAuthError =
      errorCode === 7 ||
      errorCode === 16 ||
      /PERMISSION_DENIED|UNAUTHENTICATED|default credentials/i.test(message);

    if (isPermissionOrAuthError) {
      console.warn(
        "Firestore sin permisos ADC en este entorno (GET /api/cartas):",
        message
      );
      return NextResponse.json(
        {
          cartas: [],
          unavailableReason:
            "Firestore requiere permisos ADC de Google Cloud (disponibles en tu despliegue de Cloud Run).",
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    console.error("Error en GET /api/cartas:", err);
    return NextResponse.json(
      {
        cartas: [],
        error: "No se pudieron cargar las cartas recientes desde Firestore.",
      },
      { status: 500 }
    );
  }
}
