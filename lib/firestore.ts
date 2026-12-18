import { Firestore, FieldValue } from "@google-cloud/firestore";

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "gdp-event-rf2vbe";

const globalForFirestore = globalThis as typeof globalThis & {
  __firestoreClient?: Firestore;
};

export function getFirestoreClient(): Firestore {
  if (!globalForFirestore.__firestoreClient) {
    globalForFirestore.__firestoreClient = new Firestore({
      projectId: PROJECT_ID,
    });
  }
  return globalForFirestore.__firestoreClient;
}

export { FieldValue };

export interface CartaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  nivel_espiritu_navideno: number | null;
  personalidad: string | null;
  createdAt: string | null;
}
