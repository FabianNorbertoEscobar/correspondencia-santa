export interface CartaGuardada {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  creadaEn: string;
}

const MAX_CARTAS_RECIENTES = 50;

const globalForStore = globalThis as typeof globalThis & {
  __correspondenciaSantaCartas?: CartaGuardada[];
};

function getBuffer(): CartaGuardada[] {
  if (!globalForStore.__correspondenciaSantaCartas) {
    globalForStore.__correspondenciaSantaCartas = [];
  }
  return globalForStore.__correspondenciaSantaCartas;
}

export function guardarCarta(
  datos: Omit<CartaGuardada, "id" | "creadaEn">
): CartaGuardada {
  const nuevaCarta: CartaGuardada = {
    id: crypto.randomUUID(),
    ...datos,
    creadaEn: new Date().toISOString(),
  };

  const buffer = getBuffer();
  buffer.unshift(nuevaCarta);
  if (buffer.length > MAX_CARTAS_RECIENTES) {
    buffer.length = MAX_CARTAS_RECIENTES;
  }

  return nuevaCarta;
}

export function obtenerCartasRecientes(): CartaGuardada[] {
  return [...getBuffer()];
}
