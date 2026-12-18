import { randomUUID } from "node:crypto";
import { rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getVercelOidcToken } from "@vercel/oidc";
import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";
import type { CartaGuardada, CartaReciente } from "@/lib/carta-types";

let dbInstance: Firestore | null = null;
let vercelCredentialsConfigured = false;

async function configurarCredencialesVercel(): Promise<void> {
  if (process.env.VERCEL !== "1") {
    return;
  }

  const projectNumber = process.env.GCP_PROJECT_NUMBER;
  const serviceAccountEmail = process.env.GCP_SERVICE_ACCOUNT_EMAIL;
  const poolId = process.env.GCP_WORKLOAD_IDENTITY_POOL_ID;
  const providerId = process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;
  if (!projectNumber || !serviceAccountEmail || !poolId || !providerId) {
    throw new Error("Falta la configuración OIDC de Vercel para Firestore.");
  }

  const audience = `//iam.googleapis.com/projects/${projectNumber}/locations/global/workloadIdentityPools/${poolId}/providers/${providerId}`;
  const credentialsPath = join(tmpdir(), "correspondencia-santa-google-credentials.json");
  const tokenPath = join(tmpdir(), "correspondencia-santa-vercel-oidc-token");
  const tokenTempPath = `${tokenPath}.${randomUUID()}`;
  await writeFile(tokenTempPath, await getVercelOidcToken(), {
    encoding: "utf8",
    mode: 0o600,
  });
  await rename(tokenTempPath, tokenPath);

  if (!vercelCredentialsConfigured) {
    const credentials = {
      type: "external_account",
      audience,
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      token_url: "https://sts.googleapis.com/v1/token",
      service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${serviceAccountEmail}:generateAccessToken`,
      credential_source: { file: tokenPath },
    };
    const credentialsTempPath = `${credentialsPath}.${randomUUID()}`;
    await writeFile(credentialsTempPath, JSON.stringify(credentials), {
      encoding: "utf8",
      mode: 0o600,
    });
    await rename(credentialsTempPath, credentialsPath);
    process.env.GOOGLE_APPLICATION_CREDENTIALS = credentialsPath;
    vercelCredentialsConfigured = true;
  }
}

export async function getFirestore(): Promise<Firestore> {
  await configurarCredencialesVercel();
  if (!dbInstance) {
    dbInstance = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || undefined,
    });
  }
  return dbInstance;
}

export async function guardarCarta(
  datos: Omit<CartaGuardada, "id" | "creadaEn">
): Promise<CartaGuardada> {
  const ref = (await getFirestore()).collection("cartas").doc();
  await ref.create({
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta: datos.respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });

  return {
    id: ref.id,
    ...datos,
    creadaEn: new Date().toISOString(),
  };
}

export async function obtenerCartasRecientes(): Promise<CartaReciente[]> {
  const snapshot = await (await getFirestore())
    .collection("cartas")
    .orderBy("createdAt", "desc")
    .limit(20)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "Anónimo",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt:
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString()
          : null,
    };
  });
}
