import { NextRequest, NextResponse } from "next/server";
import { generateSantaReply } from "@/lib/gemini";
import { FieldValue, getFirestoreClient } from "@/lib/firestore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nombre, ciudad, carta } = body ?? {};

    if (!nombre || typeof nombre !== "string" || !carta || typeof carta !== "string") {
      return NextResponse.json(
        { error: "Se requieren los campos 'nombre' y 'carta'." },
        { status: 400 }
      );
    }

    const cleanNombre = nombre.trim();
    const cleanCiudad =
      typeof ciudad === "string" && ciudad.trim() ? ciudad.trim() : "tu ciudad";
    const cleanCarta = carta.trim();

    if (cleanNombre.length < 2 || cleanCarta.length < 5) {
      return NextResponse.json(
        { error: "El nombre o el mensaje de la carta es demasiado corto." },
        { status: 400 }
      );
    }

    const respuesta = await generateSantaReply(cleanNombre, cleanCiudad, cleanCarta);

    if (!respuesta) {
      return NextResponse.json(
        { error: "Santa no pudo redactar la respuesta en este momento." },
        { status: 502 }
      );
    }

    try {
      const db = getFirestoreClient();
      await db.collection("cartas").add({
        nombre: cleanNombre,
        ciudad: cleanCiudad,
        carta: cleanCarta,
        respuesta,
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (firestoreErr) {
      console.error("Error guardando carta en Firestore:", firestoreErr);
    }

    return NextResponse.json({ respuesta }, { status: 200 });
  } catch (err) {
    console.error("Error en POST /api/carta:", err);
    return NextResponse.json(
      {
        error: "No se pudo generar la respuesta de Santa con Vertex AI.",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
