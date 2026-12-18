"use client";

import { FormEvent, useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import {
  MAX_CAMPO_CORTO_LENGTH,
  MAX_CARTA_LENGTH,
} from "@/lib/santa-constants";
import type { CartaGuardada, CartaReciente } from "@/lib/carta-types";

type TabActiva = "postal" | "recientes";

interface SugerenciaRapida {
  etiqueta: string;
  texto: string;
}

type CartaPostal = Omit<CartaGuardada, "carta"> & { carta?: string };

const SUGERENCIAS_RAPIDAS: readonly SugerenciaRapida[] = [
  {
    etiqueta: "Agradecer por este año",
    texto:
      "Querido Santa, este año quiero darte las gracias por los buenos momentos con mi familia y amigos. Deseo que esta Navidad traiga mucha paz y alegría a cada hogar.",
  },
  {
    etiqueta: "Preguntar por Rodolfo y los elfos",
    texto:
      "¡Hola Santa! Espero que no haga demasiado frío en el Polo Norte. ¿Cómo van los elfos con los juguetes y cómo está la nariz brillante de Rodolfo para el gran viaje?",
  },
  {
    etiqueta: "Desear salud y unión",
    texto:
      "Querido Santa, para esta Navidad no pido nada material: solo mucha salud, unión y abrazos sinceros para todas las personas que quiero.",
  },
  {
    etiqueta: "Contar un buen deseo",
    texto:
      "Hola Santa, este año me esforcé mucho por ayudar a los demás y aprender cosas nuevas. Ojalá puedas pasar por mi ciudad en tu trineo y dejar un poco de magia navideña.",
  },
];

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");
  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);
  const [avisoPersistencia, setAvisoPersistencia] = useState<string | null>(null);

  const [postalActual, setPostalActual] = useState<CartaPostal | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);

  async function cargarCartasRecientes() {
    setErrorRecientes(null);
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("No se pudieron cargar las cartas recientes.");
      }
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      setCartasRecientes(Array.isArray(data.cartas) ? data.cartas : []);
    } catch {
      setErrorRecientes(
        "No pudimos consultar el buzón de cartas recientes en este momento."
      );
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    void cargarCartasRecientes();
  }, []);

  function aplicarSugerencia(textoSugerencia: string) {
    setErrorFormulario(null);
    setCarta(textoSugerencia.slice(0, MAX_CARTA_LENGTH));
  }

  async function manejarEnvio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorFormulario(null);
    setAvisoPersistencia(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setErrorFormulario(
        "Por favor completa tu nombre, tu ciudad y tu carta para Santa."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setErrorFormulario(
        `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const esperaVisual = new Promise((resolve) => setTimeout(resolve, 650));
      const [res] = await Promise.all([
        fetch("/api/carta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
          }),
        }),
        esperaVisual,
      ]);

      const data = (await res.json()) as {
        carta?: CartaGuardada;
        persistida?: boolean;
        error?: string;
      };

      if (!res.ok || !data.carta) {
        setErrorFormulario(
          data.error ?? "Ocurrió un problema al enviar tu carta al Polo Norte."
        );
        return;
      }

      const nuevaCarta = data.carta;
      if (data.persistida === false) {
        setAvisoPersistencia(
          "Santa respondió, pero no se pudo guardar la carta en el buzón permanente."
        );
      }
      setPostalActual(nuevaCarta);
      setCartasRecientes((previas) => [
        {
          id: nuevaCarta.id,
          nombre: nuevaCarta.nombre,
          ciudad: nuevaCarta.ciudad,
          respuesta: nuevaCarta.respuesta,
          createdAt: nuevaCarta.creadaEn,
        },
        ...previas.filter((item) => item.id !== nuevaCarta.id),
      ]);
      setCarta("");
    } catch {
      setErrorFormulario(
        "No pudimos conectar con el Polo Norte. Intenta de nuevo en unos segundos."
      );
    } finally {
      setEnviando(false);
    }
  }

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,_#fff7eb_0%,_#faf4e8_55%,_#f3ead8_100%)] text-stone-900">
      <header className="border-b border-amber-900/15 bg-red-900 text-amber-50 shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">
              Oficina Postal del Polo Norte
            </p>
            <h1 className="font-editorial mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              La Correspondencia de Santa
            </h1>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-red-100">
            Escribe tu carta navideña y recibe al instante una postal oficial
            sellada por los elfos del taller.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Panel izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-6 shadow-md shadow-amber-950/5 sm:p-8 lg:col-span-6"
          >
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-amber-900/10 pb-4">
              <div>
                <span className="inline-flex items-center rounded-full bg-emerald-900/10 px-3 py-1 text-xs font-semibold text-emerald-900">
                  Envío directo al Polo Norte
                </span>
                <h2
                  id="titulo-formulario"
                  className="font-editorial mt-2 text-2xl font-bold text-stone-900"
                >
                  Escribe tu carta
                </h2>
              </div>
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-900/15 bg-red-50 text-red-800"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4 7 8 6 8-6"
                  />
                </svg>
              </span>
            </div>

            <form onSubmit={manejarEnvio} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="campo-nombre"
                    className="mb-1.5 block text-sm font-semibold text-stone-800"
                  >
                    Tu nombre
                  </label>
                  <input
                    id="campo-nombre"
                    name="nombre"
                    type="text"
                    required
                    maxLength={MAX_CAMPO_CORTO_LENGTH}
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (errorFormulario) setErrorFormulario(null);
                    }}
                    placeholder="Ej. Sofía Martínez"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 shadow-xs transition focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-800/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="campo-ciudad"
                    className="mb-1.5 block text-sm font-semibold text-stone-800"
                  >
                    Tu ciudad
                  </label>
                  <input
                    id="campo-ciudad"
                    name="ciudad"
                    type="text"
                    required
                    maxLength={MAX_CAMPO_CORTO_LENGTH}
                    value={ciudad}
                    onChange={(e) => {
                      setCiudad(e.target.value);
                      if (errorFormulario) setErrorFormulario(null);
                    }}
                    placeholder="Ej. Mendoza"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-400 shadow-xs transition focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-800/20"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Sugerencias rápidas para inspirarte
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.etiqueta}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="cursor-pointer rounded-full border border-amber-800/25 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-950 transition hover:border-red-800/40 hover:bg-red-50 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-800/30"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="campo-carta"
                    className="block text-sm font-semibold text-stone-800"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium ${
                      caracteresRestantes <= 40
                        ? "text-red-800"
                        : "text-stone-600"
                    }`}
                  >
                    {carta.length}/{MAX_CARTA_LENGTH} caracteres
                  </span>
                </div>
                <textarea
                  id="campo-carta"
                  name="carta"
                  required
                  rows={6}
                  maxLength={MAX_CARTA_LENGTH}
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    if (errorFormulario) setErrorFormulario(null);
                  }}
                  placeholder="Cuéntale a Santa cómo te fue este año, qué deseas para esta Navidad o envía un saludo a los elfos y a Rodolfo..."
                  className="w-full resize-y rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 shadow-xs transition focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-800/20"
                />
              </div>

              {errorFormulario && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
                >
                  {errorFormulario}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-800 px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-red-900 focus:outline-none focus:ring-2 focus:ring-red-800 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-800/65"
              >
                {enviando ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    />
                    <span>Enviando al Polo Norte...</span>
                  </>
                ) : (
                  <>
                    <span>Enviar carta al Polo Norte</span>
                    <span aria-hidden="true">-&gt;</span>
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="overflow-hidden rounded-2xl border border-amber-900/15 bg-[#fffdf8] shadow-md shadow-amber-950/5 lg:col-span-6"
          >
            <div className="borde-postal h-2.5 w-full" aria-hidden="true" />

            <div className="p-6 sm:p-8">
              <div className="mb-5 flex flex-col gap-4 border-b border-amber-900/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                    Buzón Postal Navideño
                  </p>
                  <h2
                    id="titulo-buzon"
                    className="font-editorial text-2xl font-bold text-stone-900"
                  >
                    Correo recibido
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="Vistas del buzón"
                  className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-postal"
                    aria-selected={tabActiva === "postal"}
                    aria-controls="panel-postal"
                    onClick={() => setTabActiva("postal")}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                      tabActiva === "postal"
                        ? "bg-red-800 text-white shadow-xs"
                        : "text-stone-700 hover:text-stone-950"
                    }`}
                  >
                    Postal de Santa
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-recientes"
                    aria-selected={tabActiva === "recientes"}
                    aria-controls="panel-recientes"
                    onClick={() => setTabActiva("recientes")}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                      tabActiva === "recientes"
                        ? "bg-emerald-900 text-white shadow-xs"
                        : "text-stone-700 hover:text-stone-950"
                    }`}
                  >
                    Cartas recientes ({cartasRecientes.length})
                  </button>
                </div>
              </div>

              {tabActiva === "postal" ? (
                <div
                  id="panel-postal"
                  role="tabpanel"
                  aria-labelledby="tab-postal"
                >
                  {enviando ? (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/25 bg-amber-50/50 px-6 py-12 text-center">
                      <div
                        aria-hidden="true"
                        className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-800/10 text-red-800"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-7 w-7 animate-bounce"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"
                          />
                        </svg>
                      </div>
                      <p className="font-editorial text-xl font-bold text-red-900">
                        Los elfos están entregando tu carta...
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-stone-700">
                        Rodolfo ilumina el camino mientras tu sobre cruza los
                        cielos hacia el taller de Santa.
                      </p>
                    </div>
                  ) : postalActual ? (
                    <article className="relative overflow-hidden rounded-xl border-2 border-amber-900/20 bg-[#fffaf0] p-5 shadow-inner sm:p-6">
                      <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-amber-900/15 pb-4">
                        <div>
                          <span className="inline-block rounded bg-emerald-900 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-amber-50">
                            Correo Aéreo · Polo Norte
                          </span>
                          <p className="mt-2 text-sm font-semibold text-stone-800">
                            Para: {postalActual.nombre}
                          </p>
                          <p className="text-xs text-stone-600">
                            Destino: {postalActual.ciudad} ·{" "}
                            {formatearFecha(postalActual.creadaEn)}
                          </p>
                        </div>

                        <div
                          aria-label="Sello oficial del Polo Norte"
                          className="flex h-20 w-20 shrink-0 -rotate-6 flex-col items-center justify-center rounded-full border-2 border-dashed border-red-800 bg-red-50/90 p-2 text-center text-red-900"
                        >
                          <span className="text-[9px] font-extrabold uppercase tracking-wider">
                            Polo Norte
                          </span>
                          <span className="font-editorial text-xs font-bold">
                            ★ Santa ★
                          </span>
                          <span className="text-[9px] font-semibold">
                            Certificado
                          </span>
                        </div>
                      </div>

                      <div className="font-editorial whitespace-pre-line text-base leading-relaxed text-stone-900">
                        {postalActual.respuesta}
                      </div>

                      {avisoPersistencia && (
                        <p
                          role="status"
                          className="mt-4 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950"
                        >
                          {avisoPersistencia}
                        </p>
                      )}

                      {postalActual.carta && (
                        <div className="mt-6 rounded-lg border border-amber-900/15 bg-white/80 p-3.5 text-xs text-stone-700">
                        <p className="font-semibold uppercase tracking-wide text-stone-600">
                          Tu mensaje enviado:
                        </p>
                        <p className="mt-1 italic leading-relaxed text-stone-800">
                          &ldquo;{postalActual.carta}&rdquo;
                        </p>
                        </div>
                      )}
                    </article>
                  ) : (
                    <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/25 bg-amber-50/40 px-6 py-12 text-center">
                      <div
                        aria-hidden="true"
                        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-900/10 text-emerald-900"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-7 w-7"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                          />
                        </svg>
                      </div>
                      <h3 className="font-editorial text-xl font-bold text-stone-900">
                        Tu postal aparecerá aquí
                      </h3>
                      <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-700">
                        Completa el formulario de la izquierda y pulsa{" "}
                        <strong className="font-semibold text-red-900">
                          Enviar carta al Polo Norte
                        </strong>{" "}
                        para recibir la respuesta personalizada de Santa.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  id="panel-recientes"
                  role="tabpanel"
                  aria-labelledby="tab-recientes"
                  className="space-y-4"
                >
                  {cargandoRecientes ? (
                    <p className="py-10 text-center text-sm font-medium text-stone-600">
                      Revisando el saco postal...
                    </p>
                  ) : errorRecientes ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
                    >
                      {errorRecientes}
                    </div>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/25 bg-amber-50/40 px-6 py-10 text-center">
                      <p className="font-editorial text-lg font-bold text-stone-900">
                        El buzón todavía está esperando su primera carta
                      </p>
                      <p className="mt-1.5 max-w-sm text-sm text-stone-700">
                        Sé el primero en enviar tus buenos deseos al Polo Norte.
                      </p>
                    </div>
                  ) : (
                    <ul className="max-h-[480px] space-y-3 overflow-y-auto pr-1">
                      {cartasRecientes.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-amber-900/15 bg-white p-4 shadow-xs"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-bold text-stone-900">
                              {item.nombre}{" "}
                              <span className="font-normal text-stone-600">
                                desde {item.ciudad}
                              </span>
                            </p>
                            <span className="text-xs font-medium text-stone-500">
                              {formatearFecha(item.createdAt ?? "")}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-stone-800">
                            {item.respuesta.slice(0, 180)}
                            {item.respuesta.length > 180 ? "…" : ""}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                            <span className="text-xs font-semibold text-emerald-900">
                              Respondida por Santa Claus
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setPostalActual({
                                  id: item.id,
                                  nombre: item.nombre,
                                  ciudad: item.ciudad,
                                  respuesta: item.respuesta,
                                  creadaEn: item.createdAt ?? "",
                                });
                                setAvisoPersistencia(null);
                                setTabActiva("postal");
                              }}
                              className="cursor-pointer text-xs font-semibold text-red-800 underline-offset-2 hover:underline"
                            >
                              Ver postal completa
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
