import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import { useAuthStore } from "../../services/auth/authStore";
import { useMenuStore } from "../../services/menu/menuStore";

import { logout as logoutApi } from "../../modules/auth/authService";

/**
 * Sidebar - Portafolio Escolar
 *
 * Navegación dinámica mediante IAM.
 *
 * Los menús se obtienen desde:
 * GET /navigation/my-menu
 *
 * El filtrado por aplicación se realiza
 * en menuService.js.
 */
export default function Sidebar() {
  // =====================================================
  // ESTADOS LOCALES
  // =====================================================

  const [expanded, setExpanded] = useState(true);

  const [pinned, setPinned] = useState(false);

  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 1024);

  const [openMenuId, setOpenMenuId] = useState(null);

  // =====================================================
  // REACT ROUTER
  // =====================================================

  const navigate = useNavigate();

  const location = useLocation();

  // =====================================================
  // AUTH STORE
  // =====================================================

  const user = useAuthStore((state) => state.user);

  const token = useAuthStore((state) => state.token);

  const logout = useAuthStore((state) => state.logout);

  const sessionStatus = useAuthStore((state) => state.sessionStatus);

  const authenticated = sessionStatus === "authenticated";

  // =====================================================
  // MENU STORE
  // =====================================================

  const menus = useMenuStore((state) => state.menus);

  const menuStatus = useMenuStore((state) => state.status);

  // =====================================================
  // TITULO DEL SIDEBAR
  // =====================================================

  const roleTitle = authenticated
    ? user?.roles?.[0] || "PORTAFOLIO"
    : "PORTAFOLIO";

  // =====================================================
  // ICONOS
  // =====================================================

  const iconMap = {
    home: "🏠",
    person: "👤",
    rocket: "🚀",
    school: "🎓",
    mail: "✉️",
    logout: "🚪",

    briefcase: "💼",
    "circle-user-round": "👤",
    "file-user": "📄",
  };

  function renderIcon(name) {
    return iconMap[name] || "📄";
  }

  // =====================================================
  // RESPONSIVE
  // =====================================================

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;

      setIsMobile(mobile);

      if (mobile) {
        setExpanded(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // =====================================================
  // COLAPSO AUTOMATICO
  // =====================================================

  useEffect(() => {
    if (isMobile || pinned) {
      return;
    }

    const timer = setTimeout(() => {
      setExpanded(false);
    }, 3000);

    return () => {
      clearTimeout(timer);
    };
  }, [isMobile, pinned]);

  // =====================================================
  // APERTURA AUTOMATICA DEL MENU ACTIVO
  // =====================================================

  useEffect(() => {
    const parentMenu = menus.find((menu) =>
      menu.items?.some((item) => item.route === location.pathname),
    );

    setOpenMenuId(parentMenu?.id ?? null);
  }, [menus, location.pathname]);

  // =====================================================
  // EVENTOS SIDEBAR
  // =====================================================

  function handleMouseEnter() {
    if (!pinned && !isMobile) {
      setExpanded(true);
    }
  }

  function handleMouseLeave() {
    if (!pinned && !isMobile) {
      setExpanded(false);
    }
  }

  function handleNavigation() {
    if (isMobile) {
      setExpanded(false);
    }
  }

  function toggleMenu(menuId) {
    if (!expanded) {
      setExpanded(true);
    }

    setOpenMenuId((current) => (current === menuId ? null : menuId));
  }

  // =====================================================
  // NAVEGACION PUBLICA
  // =====================================================

  function handleHomeNavigation() {
    navigate("/");
    handleNavigation();
  }

  function handleLogin() {
    navigate("/login");
    handleNavigation();
  }

  // =====================================================
  // LOGOUT IAM
  // =====================================================

  async function handleLogout() {
    try {
      if (token) {
        await logoutApi(token);
      }
    } catch (error) {
      console.error("[PORTFOLIO LOGOUT]", error);
    } finally {
      logout();

      useMenuStore.getState().clearMenus();

      navigate("/");
    }
  }

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      {/* BOTON MOVIL */}

      <button
        type="button"
        className={`mobile-pin ${expanded ? "open" : ""}`}
        aria-label="Alternar navegación"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        📌
      </button>

      {/* OVERLAY MOVIL */}

      {isMobile && expanded && (
        <div className="sidebar-overlay" onClick={() => setExpanded(false)} />
      )}

      {/* SIDEBAR */}

      <aside
        className={`
          sidebar
          ${expanded ? "expanded" : "collapsed"}
          ${isMobile ? "mobile" : ""}
        `}
        onMouseEnter={!isMobile ? handleMouseEnter : undefined}
        onMouseLeave={!isMobile ? handleMouseLeave : undefined}
      >
        {/* HEADER */}

        <div className="sidebar-header">
          {expanded && <div className="sidebar-title">{roleTitle}</div>}

          <button
            type="button"
            className={`pin-btn ${pinned ? "active" : ""}`}
            aria-label={pinned ? "Desfijar menú" : "Fijar menú"}
            aria-pressed={pinned}
            onClick={() => setPinned((prev) => !prev)}
          >
            📌
          </button>
        </div>

        {/* NAVEGACION */}

        <nav className="sidebar-nav">
          {/* INICIO */}

          <button
            type="button"
            className={`
              sidebar-link
              sidebar-home
              ${location.pathname === "/" ? "active" : ""}
            `}
            onClick={handleHomeNavigation}
            aria-current={location.pathname === "/" ? "page" : undefined}
          >
            <span className="sidebar-icon">{renderIcon("home")}</span>

            {expanded && <span className="sidebar-text">Inicio</span>}
          </button>

          {/* MENUS DINAMICOS IAM */}

          {authenticated &&
            menus.map((menu) => {
              const isOpen = openMenuId === menu.id;

              return (
                <div key={menu.id} className="sidebar-section">
                  {/* MENU PRINCIPAL */}

                  <button
                    type="button"
                    className={`
                      sidebar-link
                      sidebar-group-btn
                      ${isOpen ? "open" : ""}
                    `}
                    onClick={() => toggleMenu(menu.id)}
                    aria-label={!expanded ? menu.name : undefined}
                    aria-expanded={expanded && isOpen}
                  >
                    <span className="sidebar-icon">
                      {renderIcon(menu.icon)}
                    </span>

                    {expanded && (
                      <>
                        <span className="sidebar-text">{menu.name}</span>

                        <span className="sidebar-arrow">
                          {isOpen ? "▼" : "▶"}
                        </span>
                      </>
                    )}
                  </button>

                  {/* ELEMENTOS DEL MENU */}

                  {expanded && isOpen && menu.items?.length > 0 && (
                    <div className="sidebar-submenu-container">
                      {menu.items.map((item) => (
                        <NavLink
                          key={item.id}
                          to={item.route}
                          onClick={handleNavigation}
                          className={({ isActive }) =>
                            `sidebar-link sidebar-submenu ${
                              isActive ? "active" : ""
                            }`
                          }
                        >
                          <span className="sidebar-icon">
                            {renderIcon(item.icon)}
                          </span>

                          <span className="sidebar-text">{item.name}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

          {/* ESTADOS DEL MENU */}

          {authenticated && menuStatus === "loading" && expanded && (
            <div className="sidebar-section-title">Cargando menú...</div>
          )}

          {authenticated &&
            menuStatus === "ready" &&
            menus.length === 0 &&
            expanded && (
              <div className="sidebar-section-title">Sin menús asignados</div>
            )}

          {authenticated && menuStatus === "error" && expanded && (
            <div className="sidebar-section-title">Error cargando menú</div>
          )}

          {/* SEPARADOR */}

          <div className="sidebar-divider" />

          {/* AUTENTICACION */}

          {authenticated ? (
            <button
              type="button"
              className="sidebar-link sidebar-logout"
              onClick={handleLogout}
            >
              <span className="sidebar-icon">{renderIcon("logout")}</span>

              {expanded && <span className="sidebar-text">Cerrar Sesión</span>}
            </button>
          ) : (
            <button
              type="button"
              className="sidebar-link sidebar-login"
              onClick={handleLogin}
              disabled={sessionStatus === "checking"}
            >
              <span className="sidebar-icon">🔑</span>

              {expanded && (
                <span className="sidebar-text">
                  {sessionStatus === "checking"
                    ? "Validando sesión..."
                    : "Iniciar Sesión"}
                </span>
              )}
            </button>
          )}
        </nav>
      </aside>
    </>
  );
}
