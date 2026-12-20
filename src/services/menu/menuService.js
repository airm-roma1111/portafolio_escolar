import { ENV } from "../../config/env";

const API_URL = ENV.API_URL.replace(/\/$/, "");

const PORTFOLIO_APPLICATION_ID = "4dedef44-9b8f-488d-8c10-f6c296d9025b";

/**
 * Obtiene los menús autorizados del usuario desde IAM.
 *
 * Endpoint:
 * GET /navigation/my-menu
 *
 * Filtra los menús correspondientes al Portafolio Escolar.
 */

export async function getMyMenu(token) {
  if (!token) {
    throw new Error("Token requerido para obtener menús");
  }

  const apiUrl = ENV.API_URL.replace(/\/$/, "");

  const response = await fetch(`${apiUrl}/navigation/my-menu`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = new Error(`Error obteniendo menús: HTTP ${response.status}`);

    error.status = response.status;

    throw error;
  }

  const menus = await response.json();

  if (!Array.isArray(menus)) {
    throw new Error("Formato de navegación IAM inválido");
  }

  return menus.filter((menu) => menu.applicationId === ENV.APP_ID);
}
