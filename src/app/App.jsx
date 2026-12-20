import { useEffect, useRef } from "react";
import { RouterProvider } from "react-router-dom";

import HackerBackground from "../components/particles/HackerBackground";
import { router } from "../router";

import {
  getMyProfile,
  refreshToken as refreshAuthToken,
} from "../modules/auth/authService";

import { useAuthStore } from "../services/auth/authStore";
import { useMenuStore } from "../services/menu/menuStore";

import { getMyMenu } from "../services/menu/menuService";

/**
 * =====================================================
 * APP - PORTAFOLIO ESCOLAR
 * =====================================================
 *
 * Responsabilidades:
 *
 * - Detectar cambios de autenticación.
 * - Validar sesiones existentes.
 * - Renovar tokens expirados.
 * - Recuperar perfil.
 * - Recuperar navegación IAM.
 * - Sincronizar Zustand.
 *
 * Endpoint de navegación:
 * GET /navigation/my-menu
 */

export default function App() {
  // =====================================================
  // AUTH STORE
  // =====================================================

  const token = useAuthStore((state) => state.token);

  const refreshToken = useAuthStore((state) => state.refreshToken);

  const sessionStatus = useAuthStore((state) => state.sessionStatus);

  // =====================================================
  // CONTROL DE SOLICITUDES
  // =====================================================

  const lastValidatedTokenRef = useRef(null);

  // =====================================================
  // BOOTSTRAP DE SESION Y NAVEGACION
  // =====================================================

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const authStore = useAuthStore.getState();
      const menuStore = useMenuStore.getState();

      // =================================================
      // SIN SESION
      // =================================================

      if (!token && !refreshToken) {
        lastValidatedTokenRef.current = null;

        if (authStore.sessionStatus !== "unauthenticated") {
          authStore.logout();
        }

        menuStore.clearMenus();

        return;
      }

      // =================================================
      // EVITAR REVALIDACIONES INNECESARIAS
      // =================================================

      if (token && lastValidatedTokenRef.current === token) {
        return;
      }

      // =================================================
      // VALIDANDO SESION
      // =================================================

      authStore.setSessionStatus("checking");

      menuStore.setMenuLoading();

      let activeToken = token;

      let activeRefreshToken = refreshToken;

      try {
        let profile;

        // ===============================================
        // OBTENER PERFIL
        // ===============================================

        try {
          if (!activeToken) {
            throw new Error("Access Token no disponible");
          }

          profile = await getMyProfile(activeToken);
        } catch (error) {
          // =============================================
          // REFRESH TOKEN
          // =============================================

          if (!activeRefreshToken || (activeToken && error.status !== 401)) {
            throw error;
          }

          const refreshed = await refreshAuthToken(activeRefreshToken);

          activeToken = refreshed.accessToken ?? refreshed.token;

          activeRefreshToken = refreshed.refreshToken ?? activeRefreshToken;

          if (!activeToken) {
            throw new Error("IAM no devolvió un Access Token válido");
          }

          profile = await getMyProfile(activeToken);
        }

        if (!active) {
          return;
        }

        // ===============================================
        // SINCRONIZAR AUTENTICACION
        // ===============================================

        lastValidatedTokenRef.current = activeToken;

        const currentAuth = useAuthStore.getState();

        const shouldUpdateAuth =
          currentAuth.token !== activeToken ||
          currentAuth.refreshToken !== activeRefreshToken ||
          currentAuth.sessionStatus !== "authenticated";

        if (shouldUpdateAuth) {
          currentAuth.setAuth({
            user: profile,
            token: activeToken,
            refreshToken: activeRefreshToken,
          });
        } else {
          currentAuth.setUser(profile);
        }

        // ===============================================
        // OBTENER MENUS IAM
        // ===============================================

        try {
          const menus = await getMyMenu(activeToken);

          if (!active) {
            return;
          }

          useMenuStore.getState().setMenus(menus);
        } catch (error) {
          if (!active) {
            return;
          }

          console.error("[PORTFOLIO MENU]", error);

          useMenuStore.getState().setMenuError(error);
        }
      } catch (error) {
        if (!active) {
          return;
        }

        console.error("[PORTFOLIO SESSION]", error);

        lastValidatedTokenRef.current = null;

        useAuthStore.getState().logout();

        useMenuStore.getState().clearMenus();
      }
    }

    bootstrap();

    return () => {
      active = false;
    };
  }, [token, refreshToken]);

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      <RouterProvider router={router} />

      <HackerBackground />
    </>
  );
}
