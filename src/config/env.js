/**
 * Configuración global del Portafolio Escolar.
 *
 * Las variables VITE_* son públicas en el navegador.
 * Nunca almacenar secretos OAuth en estas variables.
 */

export const ENV = {
  API_URL:
    import.meta.env.VITE_API_URL ||
    "https://login-permissions.vercel.app/api/v1",

  APP_CODE: import.meta.env.VITE_APP_CODE || "app_school_portfolio",

  APP_ID: import.meta.env.VITE_APP_ID || "4dedef44-9b8f-488d-8c10-f6c296d9025b",

  GOOGLE_REDIRECT_URL:
    import.meta.env.VITE_GOOGLE_REDIRECT_URL ||
    `${window.location.origin}/auth/callback`,

  ENVIRONMENT: import.meta.env.VITE_ENV || import.meta.env.MODE,
};
