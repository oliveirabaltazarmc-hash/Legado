// ============================================================
// asset-loader.ts — placeholder
// (Histórico: ajudava a escolher entre assets embutidos vs fetch.
//  Hoje em dia os assets são sempre fetched da pasta public/.)
// ============================================================

/** Busca um asset como ArrayBuffer, com fallback gracioso. */
export async function loadAsset(path: string): Promise<ArrayBuffer> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Não foi possível carregar o asset: ${path}`);
  }
  return response.arrayBuffer();
}
