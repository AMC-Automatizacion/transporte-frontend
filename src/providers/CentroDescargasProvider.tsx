/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: CentroDescargasProvider.tsx
 * Responsabilidad: Mantener al día el centro de descargas de la sesión con UN solo sondeo, y avisar
 *                  cuando un reporte de segundo plano termina.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN SOLO SONDEO, Y SOLO MIENTRAS HACE FALTA. Cada 10 s mientras haya algún reporte en cola o
 * generándose; sin ninguno, no consulta. Con la pestaña oculta tampoco: al volver, se pone al día.
 *
 * SOLO PARA QUIEN TIENE REPORTES: algún permiso de reportes Y el rol de `config/reportes.ts` (por
 * ahora, la Dirección). Para cualquier otro rol no consulta nada y la campana sigue como antes.
 *
 * AVISO AL TERMINAR: si un reporte pasa de «en proceso» a «Listo» o «Fallido» entre dos lecturas,
 * sale un aviso breve; el de «Listo» con [Ver], que lleva al centro filtrado en «Listos».
 *
 * Se monta en `MainLayout`: dentro del enrutador (el aviso navega) y solo con sesión.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";

import { ROLES_DE_REPORTES } from "../config/reportes.ts";
import { CENTRO_VACIO, CentroDescargasContext } from "../context/CentroDescargasContext.tsx";
import { UserContext } from "../context/UserContext.tsx";
import { tieneRol } from "../hooks/usePermiso.ts";
import type { CentroDescargas, EjecucionReporte } from "../interfaces/Reportes.ts";
import { ReportesService } from "../services/reportes.service.ts";
import { toast } from "../utils/mensaje.ts";
import {
  INTERVALO_SONDEO_MS,
  PERMISOS_REPORTES,
  RUTA_CENTRO_LISTOS,
  enProceso,
  nombreDeEjecucion,
  recienTerminados,
} from "../utils/reportes.util.ts";

export const CentroDescargasProvider: FC<{ children: ReactNode }> = ({ children }) => {
  // Sin sesión (o fuera de `UserProvider`) no hay reportes: no consulta nada y no falla.
  const user = useContext(UserContext)?.user ?? null;
  const navegar = useNavigate();
  const habilitado = Boolean(
    user &&
      user.permisos.some((p) => PERMISOS_REPORTES.includes(p)) &&
      tieneRol(user.rolCodes, ROLES_DE_REPORTES),
  );
  const [centro, setCentro] = useState<CentroDescargas>(CENTRO_VACIO);
  const [cargando, setCargando] = useState(habilitado);
  const [error, setError] = useState<unknown>(null);
  const anterior = useRef<EjecucionReporte[] | null>(null);

  const refrescar = useCallback(async () => {
    if (!habilitado) return;
    try {
      const leido = await ReportesService.centro();
      if (anterior.current) {
        for (const e of recienTerminados(anterior.current, leido.ejecuciones)) {
          if (e.estado === "LISTO") {
            toast.exito("Su reporte en segundo plano está listo para descargar", {
              texto: nombreDeEjecucion(e),
              accion: { texto: "Ver", onClick: () => navegar(RUTA_CENTRO_LISTOS) },
            });
          } else {
            toast.error("No se pudo generar su reporte", {
              texto: `${nombreDeEjecucion(e)}: ${e.motivoFallo ?? "puede reintentar."}`,
            });
          }
        }
      }
      anterior.current = leido.ejecuciones;
      setCentro(leido);
      setError(null);
    } catch (fallo) {
      setError(fallo);
    } finally {
      setCargando(false);
    }
  }, [habilitado, navegar]);

  // La primera lectura, y cada vez que cambia la sesión.
  useEffect(() => {
    void refrescar();
  }, [refrescar]);

  const hayEnProceso = centro.ejecuciones.some((e) => enProceso(e.estado));

  // El sondeo: solo con algo en proceso y con la pestaña visible.
  useEffect(() => {
    if (!habilitado || !hayEnProceso) return;
    const temporizador = setInterval(() => {
      if (document.visibilityState === "visible") void refrescar();
    }, INTERVALO_SONDEO_MS);
    const alVolver = () => {
      if (document.visibilityState === "visible") void refrescar();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(temporizador);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [habilitado, hayEnProceso, refrescar]);

  const valor = useMemo(
    () => ({ habilitado, centro, cargando, error, refrescar }),
    [habilitado, centro, cargando, error, refrescar],
  );
  return (
    <CentroDescargasContext.Provider value={valor}>{children}</CentroDescargasContext.Provider>
  );
};
