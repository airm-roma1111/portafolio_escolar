import { create } from "zustand";

export const useMenuStore = create((set) => ({
  menus: [],

  status: "idle",

  error: null,

  setMenus: (menus) =>
    set({
      menus: Array.isArray(menus) ? menus : [],
      status: "ready",
      error: null,
    }),

  setMenuLoading: () =>
    set({
      menus: [],
      status: "loading",
      error: null,
    }),

  setMenuError: (error) =>
    set({
      menus: [],
      status: "error",
      error: error?.message || "Error cargando navegación",
    }),

  clearMenus: () =>
    set({
      menus: [],
      status: "idle",
      error: null,
    }),
}));
