import { NextResponse } from "next/server";
import { obtenerCartasRecientes } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cartas = await obtenerCartasRecientes();
    return NextResponse.json({ cartas });
  } catch (error) {
    console.error("Error leyendo cartas recientes de Firestore:", error);
    return NextResponse.json(
      { error: "No pudimos abrir el buzón de cartas recientes." },
      { status: 500 }
    );
  }
}
