import { NextRequest, NextResponse } from "next/server";
import {
  generarRespuesta,
} from "@/lib/santa";
import {
  MAX_CAMPO_CORTO_LENGTH,
  MAX_CARTA_LENGTH,
} from "@/lib/santa-constants";
import type { CartaGuardada } from "@/lib/carta-types";
import { guardarCarta } from "@/lib/store";

export const dynamic = "force-dynamic";

interface CuerpoCarta {
  nombre?: unknown;
  ciudad?: unknown;
  carta?: unknown;
}

function leerTexto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

export async function POST(request: NextRequest) {
  let body: CuerpoCarta;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "El cuerpo de la solicitud debe ser un objeto JSON válido." },
        { status: 400 }
      );
    }
    body = parsed as CuerpoCarta;
  } catch {
    return NextResponse.json(
      { error: "No se pudo leer el cuerpo JSON de la solicitud." },
      { status: 400 }
    );
  }

  const nombre = leerTexto(body.nombre);
  const ciudad = leerTexto(body.ciudad);
  const carta = leerTexto(body.carta);

  if (!nombre || !ciudad || !carta) {
    return NextResponse.json(
      {
        error:
          "Por favor completa tu nombre, tu ciudad y tu carta para Santa antes de enviar.",
      },
      { status: 400 }
    );
  }

  if (
    nombre.length > MAX_CAMPO_CORTO_LENGTH ||
    ciudad.length > MAX_CAMPO_CORTO_LENGTH
  ) {
    return NextResponse.json(
      {
        error: `El nombre y la ciudad no pueden superar los ${MAX_CAMPO_CORTO_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  const respuesta = await generarRespuesta({ nombre, ciudad, carta });
  let guardada: CartaGuardada;
  let persistida = true;
  try {
    guardada = await guardarCarta({ nombre, ciudad, carta, respuesta });
  } catch (error) {
    console.error("No se pudo guardar la carta en Firestore:", error);
    persistida = false;
    guardada = {
      id: crypto.randomUUID(),
      nombre,
      ciudad,
      carta,
      respuesta,
      creadaEn: new Date().toISOString(),
    };
  }

  return NextResponse.json({ carta: guardada, persistida }, { status: 201 });
}
