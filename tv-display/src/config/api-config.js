/**
 * Configuración centralizada de la API para la Cartelera (TV Display).
 * Prioriza VITE_API_URL; si no existe, usa el mismo host/protocolo con puerto 8000.
 */

const getApiBaseUrl = () => {
    const envUrl = import.meta.env.VITE_API_URL?.trim();
    if (envUrl) return envUrl.replace(/\/$/, '');

    if (typeof window !== "undefined") {
        const { hostname } = window.location;
        if (hostname === "cartelera.electrogaman.com") return "https://api-cartelera.electrogaman.com";
        const { protocol } = window.location;
        return `${protocol}//${hostname}:8000`;
    }

    return "http://localhost:8000";
};

export const API_BASE_URL = getApiBaseUrl();
