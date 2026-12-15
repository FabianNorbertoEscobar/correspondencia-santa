import assert from "node:assert/strict";
import { after, mock, test } from "node:test";

let generateContent;
mock.module("@google/genai", {
  namedExports: {
    GoogleGenAI: class {
      models = { generateContent: (...args) => generateContent(...args) };
    },
    ThinkingLevel: { LOW: "LOW" },
  },
});

const { generarRespuesta } = await import("../src/lib/santa.ts");
const keys = ["GOOGLE_CLOUD_PROJECT", "GOOGLE_CLOUD_LOCATION", "GEMINI_MODEL"];
const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
const datos = { nombre: "Alex", ciudad: "Córdoba", carta: "Hola Santa" };

after(() => {
  for (const key of keys) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
});

test("sin configuración usa una plantilla", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const key of keys) delete process.env[key];
  generateContent = () => assert.fail("No debe llamar al modelo");
  assert.match(await generarRespuesta(datos), /Alex/);
});

test("limita a tres párrafos la respuesta del modelo", async () => {
  process.env.GOOGLE_CLOUD_PROJECT = "proyecto";
  process.env.GOOGLE_CLOUD_LOCATION = "global";
  process.env.GEMINI_MODEL = "modelo";
  generateContent = async () => ({ text: "Uno\n\nDos\n\nTres\n\nFirma" });
  assert.equal(await generarRespuesta(datos), "Uno\n\nDos\n\nTres\nFirma");
});

test("usa una plantilla si el modelo falla o devuelve texto vacío", async (t) => {
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "error", () => {});
  generateContent = async () => { throw new Error("Error de prueba"); };
  assert.match(await generarRespuesta(datos), /Alex/);
  generateContent = async () => ({ text: "  " });
  assert.match(await generarRespuesta(datos), /Alex/);
});
