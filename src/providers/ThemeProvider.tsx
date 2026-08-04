/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Providers
 * Archivo: ThemeProvider.tsx
 * Responsabilidad: Gestiona el tema activo y su persistencia visual en la aplicación.
 * Desarrollador: Cristian Alberto Proaño Estévez
 * Fecha: 2026-03-30
 */

import { useEffect, useMemo, useState, type PropsWithChildren } from "react";
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  type AppTheme,
  type ThemeContextValue,
} from "../context/ThemeContext";

const getInitialTheme = (): AppTheme => {
  if (typeof window === "undefined") {
    return "light";
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);

  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
    }),
    [theme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
