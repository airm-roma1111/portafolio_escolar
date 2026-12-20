import { ENV } from "../../config/env";

/**
 * =====================================================
 * AUTH SERVICE - PORTAFOLIO ESCOLAR
 * =====================================================
 *
 * Proveedor de identidad:
 * IAM - NestJS + Supabase
 *
 * API:
 * https://login-permissions.vercel.app/api/v1
 *
 * Aplicación:
 * app_school_portfolio
 *
 * Responsabilidades:
 *
 * - Login tradicional
 * - Google OAuth
 * - Callback OAuth
 * - Perfil autenticado
 * - Refresh Token
 * - Logout
 * - Logout global
 * - Permisos efectivos
 * - Introspección JWT
 * =====================================================
 */

const API_URL = ENV.API_URL.replace(/\/$/, "");

/**
 * =====================================================
 * HELPERS HTTP
 * =====================================================
 */

/**
 * Construye los headers para solicitudes autenticadas.
 */
function authHeaders(token) {
  if (!token) {
    throw new Error("Token de autenticación requerido");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Procesa respuestas HTTP de IAM.
 *
 * Centraliza:
 * - Parseo JSON
 * - Errores HTTP
 * - Mensajes del backend
 */
async function parseResponse(response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const backendMessage = data?.message || data?.error;

    const message = Array.isArray(backendMessage)
      ? backendMessage.join(", ")
      : backendMessage || `Error HTTP ${response.status}`;

    const error = new Error(message);

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

/**
 * Helper HTTP general.
 */
async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,

    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  return parseResponse(response);
}

/**
 * =====================================================
 * LOGIN TRADICIONAL
 * =====================================================
 *
 * POST /auth/login
 *
 * IAM:
 * - Valida credenciales con Supabase.
 * - Recupera roles y permisos.
 * - Crea sesión.
 * - Genera Access Token.
 * - Genera Refresh Token.
 */
export async function login(payload) {
  if (!payload?.email || !payload?.password) {
    throw new Error("Correo electrónico y contraseña requeridos");
  }

  if (!ENV.APP_CODE) {
    throw new Error("Código de aplicación IAM no configurado");
  }

  return request("/auth/login", {
    method: "POST",

    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
      applicationCode: ENV.APP_CODE,
    }),
  });
}

/**
 * =====================================================
 * PERFIL AUTENTICADO
 * =====================================================
 *
 * GET /auth/me
 *
 * Recupera:
 * - Identificador del usuario
 * - Correo
 * - Nombre completo
 * - Avatar
 * - Roles
 * - Permisos
 * - SessionId
 */
export async function getMyProfile(token) {
  return request("/auth/me", {
    method: "GET",

    headers: authHeaders(token),
  });
}

/**
 * =====================================================
 * REFRESH TOKEN
 * =====================================================
 *
 * POST /auth/refresh
 *
 * Renueva:
 * - Access Token
 * - Refresh Token
 *
 * IAM utiliza rotación de refresh tokens.
 *
 * IMPORTANTE:
 * El frontend debe almacenar el nuevo refresh token
 * después de cada renovación exitosa.
 */
export async function refreshToken(token) {
  if (!token) {
    throw new Error("Refresh Token requerido");
  }

  return request("/auth/refresh", {
    method: "POST",

    body: JSON.stringify({
      refreshToken: token,
    }),
  });
}

/**
 * =====================================================
 * LOGOUT
 * =====================================================
 *
 * POST /auth/logout
 *
 * IAM:
 * - Cierra la sesión actual.
 * - Revoca los refresh tokens asociados.
 * - Registra auditoría.
 */
export async function logout(token) {
  return request("/auth/logout", {
    method: "POST",

    headers: authHeaders(token),
  });
}

/**
 * =====================================================
 * LOGOUT GLOBAL
 * =====================================================
 *
 * POST /auth/logout-all
 *
 * IAM:
 * - Cierra todas las sesiones del usuario.
 * - Revoca sus refresh tokens.
 */
export async function logoutAll(token) {
  return request("/auth/logout-all", {
    method: "POST",

    headers: authHeaders(token),
  });
}

/**
 * =====================================================
 * GOOGLE OAUTH
 * =====================================================
 *
 * GET /auth/google
 *
 * Solicita a IAM la URL de autorización.
 *
 * El callback debe estar autorizado tanto
 * en IAM como en Supabase.
 */
export async function getGoogleAuthUrl() {
  const redirectTo =
    ENV.GOOGLE_REDIRECT_URL || `${window.location.origin}/auth/callback`;

  if (!redirectTo) {
    throw new Error("No se configuró la URL de retorno OAuth");
  }

  let redirectUrl;

  try {
    redirectUrl = new URL(redirectTo);
  } catch {
    throw new Error("La URL de retorno OAuth no es válida");
  }

  if (redirectUrl.pathname !== "/auth/callback") {
    throw new Error("La URL OAuth debe terminar en /auth/callback");
  }

  /**
   * Seguridad:
   * La URL de retorno debe coincidir con
   * una dirección autorizada en IAM.
   */

  const url = new URL(`${API_URL}/auth/google`);

  url.searchParams.set("redirectTo", redirectUrl.toString());

  const response = await fetch(url.toString(), {
    method: "GET",

    headers: {
      Accept: "application/json",
    },
  });

  const data = await parseResponse(response);

  if (!data?.authUrl) {
    throw new Error("IAM no devolvió una URL de autenticación válida");
  }

  let authUrl;

  try {
    authUrl = new URL(data.authUrl);
  } catch {
    throw new Error("IAM devolvió una URL OAuth inválida");
  }

  if (authUrl.protocol !== "https:") {
    throw new Error("La URL del proveedor OAuth debe utilizar HTTPS");
  }

  return data;
}

/**
 * =====================================================
 * GOOGLE CALLBACK
 * =====================================================
 *
 * POST /auth/google/callback
 *
 * Recibe el Access Token de Supabase.
 *
 * IAM:
 * - Valida el usuario OAuth.
 * - Sincroniza su perfil.
 * - Realiza provisioning cuando corresponde.
 * - Genera JWT de plataforma.
 * - Genera Refresh Token.
 * - Crea sesión.
 */
export async function googleCallback(accessToken) {
  if (!accessToken) {
    throw new Error("Access Token OAuth requerido");
  }

  if (!ENV.APP_CODE) {
    throw new Error("Código de aplicación IAM no configurado");
  }

  return request("/auth/google/callback", {
    method: "POST",

    body: JSON.stringify({
      accessToken,
      applicationCode: ENV.APP_CODE,
    }),
  });
}

/**
 * =====================================================
 * PERMISOS EFECTIVOS
 * =====================================================
 *
 * GET /permissions/effective
 *
 * Recupera los permisos efectivos
 * del usuario autenticado.
 *
 * Este método conserva el contrato utilizado
 * en AURA. Debe validarse su respuesta
 * antes de implementar evaluaciones RBAC.
 */
export async function getEffectivePermissions(token) {
  return request("/permissions/effective", {
    method: "GET",

    headers: authHeaders(token),
  });
}

/**
 * =====================================================
 * TOKEN INTROSPECTION
 * =====================================================
 *
 * POST /auth/token/introspect
 *
 * Permite consultar si un JWT
 * continúa siendo válido.
 *
 * La autorización de acceso a este endpoint
 * debe estar controlada por IAM.
 */
export async function introspectToken(tokenToValidate) {
  if (!tokenToValidate) {
    throw new Error("Token requerido para introspección");
  }

  return request("/auth/token/introspect", {
    method: "POST",

    body: JSON.stringify({
      token: tokenToValidate,
    }),
  });
}

/**
 * =====================================================
 * CONTEXTO DEL USUARIO
 * =====================================================
 *
 * Obtiene en paralelo:
 *
 * - Perfil autenticado
 * - Permisos efectivos
 *
 * Útil para componentes que necesitan
 * información de identidad y autorización.
 */
export async function getCurrentUserContext(token) {
  const [profile, permissions] = await Promise.all([
    getMyProfile(token),
    getEffectivePermissions(token),
  ]);

  return {
    profile,
    permissions,
  };
}

/**
 * =====================================================
 * EVALUACION DE PERMISOS
 * =====================================================
 *
 * Helper compatible con el contrato
 * utilizado originalmente en AURA.
 *
 * IMPORTANTE:
 * La estructura real de permisos debe
 * verificarse antes de utilizar este helper
 * como evaluador RBAC definitivo.
 */
export function hasPermission(effectivePermissions, resource, action) {
  if (!effectivePermissions || !resource || !action) {
    return false;
  }

  const permissions = effectivePermissions.permissions;

  if (!Array.isArray(permissions)) {
    return false;
  }

  const target = permissions.find(
    (permission) => permission.resource === resource,
  );

  if (!target) {
    return false;
  }

  if (!Array.isArray(target.actions)) {
    return false;
  }

  return target.actions.includes(action);
}
