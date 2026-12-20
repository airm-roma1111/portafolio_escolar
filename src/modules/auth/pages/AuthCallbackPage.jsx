import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import { getMyProfile, googleCallback } from "../authService";

import { useAuthStore } from "../../../services/auth/authStore";

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;

    processedRef.current = true;

    async function processLogin() {
      try {
        const params = new URLSearchParams(window.location.hash.substring(1));

        const accessToken = params.get("access_token");

        // Evitar conservar el token OAuth en el historial.
        window.history.replaceState(null, "", window.location.pathname);

        if (!accessToken) {
          throw new Error("Access token OAuth no disponible");
        }

        const auth = await googleCallback(accessToken);

        const profile = await getMyProfile(auth.accessToken);

        useAuthStore.getState().setAuth({
          user: profile,
          token: auth.accessToken,
          refreshToken: auth.refreshToken,
        });

        navigate("/", { replace: true });
      } catch (error) {
        console.error("[GOOGLE CALLBACK]", error);

        navigate("/login", { replace: true });
      }
    }

    processLogin();
  }, [navigate]);

  return (
    <div className="auth-callback-page">
      Procesando autenticación con Google...
    </div>
  );
}
