import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { getGoogleAuthUrl, getMyProfile, login } from "../authService";

import { useAuthStore } from "../../../services/auth/authStore";

export default function LoginPage() {
  const navigate = useNavigate();

  const setAuth = useAuthStore((state) => state.setAuth);

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const auth = await login(form);

      const profile = await getMyProfile(auth.accessToken);

      setAuth({
        user: profile,
        token: auth.accessToken,
        refreshToken: auth.refreshToken,
      });

      navigate("/");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    try {
      const response = await getGoogleAuthUrl();

      if (!response.authUrl) {
        throw new Error("IAM no devolvió la URL de autenticación");
      }

      window.location.assign(response.authUrl);
    } catch (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>Portafolio Escolar</h1>
          <p>Iniciar Sesión</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="login-email">Correo Electrónico</label>

            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  email: event.target.value,
                }))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="login-password">Contraseña</label>

            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  password: event.target.value,
                }))
              }
            />
          </div>

          {error && (
            <p role="alert" className="login-error">
              {error}
            </p>
          )}

          <button className="login-submit-btn" type="submit" disabled={loading}>
            {loading ? "Validando credenciales..." : "Ingresar"}
          </button>

          <button
            className="login-submit-btn"
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
          >
            Iniciar con Google
          </button>
        </form>
      </div>
    </main>
  );
}
