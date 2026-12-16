/**
 * api-config.ts
 * Centraliza la URL de la API. Prioriza NEXT_PUBLIC_API_URL; fallback al mismo host:8000.
 */

const getBaseUrl = () => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');

  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:8000`;
  }

  return "http://localhost:8000";
};

export const API_URL = getBaseUrl();
export const API_BASE_URL = `${API_URL}/api`;
