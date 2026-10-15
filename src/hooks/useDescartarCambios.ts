/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Cajones de edición
 * Archivo: useDescartarCambios.ts
 * Responsabilidad: Preguntar «¿Descartar los cambios?» antes de cerrar un cajón con cambios.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ERA UN PATRÓN REPETIDO A MANO en `DrawerValorCatalogo` y `DrawerFormulario`: referencias para
 * que `intentarCerrar` sea ESTABLE (lo recibe `DrawerLateral`, que lo ata a Escape y al velo; si
 * cambiara en cada tecla, el efecto se volvería a suscribir), un estado de confirmación y el
 * cierre real. Los tres cajones de «Flota y garajes» lo toman de aquí; los dos anteriores siguen
 * con su copia, que funciona, y no se tocan en este cambio.
 *
 * El aspa, Escape, el velo y «Cancelar» pasan por `intentarCerrar`: sin cambios cierra; con
 * cambios abre la confirmación; mientras se guarda o ya se confirma, no hace nada.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useRef, useState } from "react";

type Opciones = {
  hayCambios: boolean;
  /** Mientras se guarda no se cierra. */
  ocupado: boolean;
  onCerrar: () => void;
};

export const useDescartarCambios = ({ hayCambios, ocupado, onCerrar }: Opciones) => {
  const [confirmando, setConfirmando] = useState(false);

  const refHayCambios = useRef(hayCambios);
  const refOcupado = useRef(ocupado);
  const refConfirmando = useRef(confirmando);
  const refOnCerrar = useRef(onCerrar);
  useEffect(() => {
    refHayCambios.current = hayCambios;
    refOcupado.current = ocupado;
    refConfirmando.current = confirmando;
    refOnCerrar.current = onCerrar;
  }, [hayCambios, ocupado, confirmando, onCerrar]);

  const intentarCerrar = useCallback(() => {
    if (refOcupado.current || refConfirmando.current) return;
    if (refHayCambios.current) setConfirmando(true);
    else refOnCerrar.current();
  }, []);

  const descartar = useCallback(() => {
    setConfirmando(false);
    refOnCerrar.current();
  }, []);

  const seguirEditando = useCallback(() => setConfirmando(false), []);

  return { intentarCerrar, confirmando, descartar, seguirEditando };
};
