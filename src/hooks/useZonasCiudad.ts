/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Zonas de la ciudad
 * Archivo: useZonasCiudad.ts
 * Responsabilidad: Cargar y administrar las zonas de la ciudad (lista, alta, edición y bajas).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * Lo comparten la pestaña «Zonas de la ciudad» de Catálogos (`PanelZonasCiudad`) y el alta de una
 * zona desde «Agregar zonales». Carga solo cuando se pide (`activo`): quien nunca abre la pestaña
 * ni crea una zona no hace la consulta.
 *
 * Desactivar y eliminar llegan apagados con el motivo del servidor (`puedeDesactivar`,
 * `puedeEliminar`): la misma regla decide el botón y el 409. El DMQ no se toca.
 */

import { useCallback, useEffect, useState } from "react";

import type { GuardarZonaCiudad, ZonaCiudad } from "../interfaces/ZonaCiudad.ts";
import { ZonasCiudadService } from "../services/zonasCiudad.service.ts";
import { avisoDeFallo, type AvisoTexto } from "../utils/errorApi.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import { traducirError } from "../utils/traductorErrores.ts";
import { detalleUso } from "../utils/zonaCiudad.util.ts";

export const useZonasCiudad = (activo: boolean) => {
  const [zonas, setZonas] = useState<ZonaCiudad[]>([]);
  const [cargada, setCargada] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  /** `undefined` = cajón cerrado; `null` = alta; una zona = edición. */
  const [enEdicion, setEnEdicion] = useState<ZonaCiudad | null | undefined>(undefined);
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [resaltadoId, setResaltadoId] = useState<number | null>(null);

  useEffect(() => {
    if (resaltadoId === null) return undefined;
    const quitar = window.setTimeout(() => setResaltadoId(null), 4000);
    return () => window.clearTimeout(quitar);
  }, [resaltadoId]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setZonas(await ZonasCiudadService.listar());
      setAviso(null);
    } catch (fallo: unknown) {
      setZonas([]);
      setAviso(avisoDeFallo(fallo));
    } finally {
      setCargando(false);
      setCargada(true);
    }
  }, []);

  useEffect(() => {
    if (activo && !cargada) void cargar();
  }, [activo, cargada, cargar]);

  /** Abre el cajón: `null` para una zona nueva. Si la lista aún no se cargó, la carga. */
  const abrir = (zona: ZonaCiudad | null) => {
    setErrorServidor(null);
    setEnEdicion(zona);
    if (!cargada) void cargar();
  };

  const cerrar = () => setEnEdicion(undefined);

  /** Guarda lo del cajón; devuelve la zona guardada, o `null` si el servidor la rechazó. */
  const guardar = async (datos: GuardarZonaCiudad): Promise<ZonaCiudad | null> => {
    setGuardando(true);
    setErrorServidor(null);
    try {
      const guardada = enEdicion
        ? await ZonasCiudadService.actualizar(enEdicion.id, datos)
        : await ZonasCiudadService.crear(datos);
      toast.exito(
        enEdicion ? `Zona «${guardada.nombre}» actualizada` : `Zona «${guardada.nombre}» creada`,
      );
      setEnEdicion(undefined);
      setResaltadoId(guardada.id);
      await cargar();
      return guardada;
    } catch (fallo: unknown) {
      // El mensaje del servidor, tal cual (regla 7): queda en el pie del cajón.
      setErrorServidor(traducirError(fallo).mensaje);
      return null;
    } finally {
      setGuardando(false);
    }
  };

  const conProceso = async (zona: ZonaCiudad, accion: () => Promise<unknown>) => {
    setProcesandoId(zona.id);
    try {
      await accion();
    } finally {
      setProcesandoId(null);
    }
  };

  const desactivar = async (zona: ZonaCiudad) => {
    const confirmado = await mensaje.confirmar({
      variante: "peligro",
      titulo: `¿Desactivar «${zona.nombre}»?`,
      mensaje:
        "Dejará de ofrecerse en las fichas, la flota y las zonales nuevas de los formularios. " +
        `Quien ya la tiene la conserva: ${detalleUso(zona.uso).toLowerCase()}.`,
      textoPrincipal: "Desactivar",
      onPrincipal: () => conProceso(zona, () => ZonasCiudadService.desactivar(zona.id)),
    });
    if (confirmado) {
      toast.exito(`«${zona.nombre}» desactivada`);
      setResaltadoId(zona.id);
      await cargar();
    }
  };

  const reactivar = async (zona: ZonaCiudad) => {
    try {
      await conProceso(zona, () => ZonasCiudadService.reactivar(zona.id));
      toast.exito(`«${zona.nombre}» reactivada`);
      setResaltadoId(zona.id);
      await cargar();
    } catch (fallo: unknown) {
      mensaje.errorDe(fallo, { titulo: "No se pudo reactivar la zona" });
    }
  };

  const eliminar = async (zona: ZonaCiudad) => {
    let texto = "";
    const confirmado = await mensaje.confirmar({
      variante: "peligro",
      titulo: `¿Eliminar «${zona.nombre}»?`,
      mensaje:
        "Se borrará la zona y sus tiempos en la matriz de traslados. Esta acción no se puede deshacer.",
      textoPrincipal: "Eliminar",
      onPrincipal: () =>
        conProceso(zona, async () => {
          texto = (await ZonasCiudadService.eliminar(zona.id)).mensaje;
        }),
    });
    if (confirmado) {
      toast.exito(texto);
      await cargar();
    }
  };

  return {
    zonas,
    cargando,
    aviso,
    cargar,
    enEdicion,
    abrir,
    cerrar,
    guardar,
    guardando,
    errorServidor,
    procesandoId,
    resaltadoId,
    desactivar,
    reactivar,
    eliminar,
  };
};
