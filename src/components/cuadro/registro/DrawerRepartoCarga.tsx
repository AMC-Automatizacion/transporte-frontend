/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: DrawerRepartoCarga.tsx
 * Responsabilidad: El cajón «Reparto de carga» del alta: `Drawer` del DS de 640 px en modo lectura,
 *   con el subtítulo «<formulario> · semana N», el estado del pie («N agregados al formulario…») y
 *   [Listo]. El contenido lo pone quien lo abre.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * UN SOLO CAJÓN DE REPARTO (2026-11-26, Design System de Ejecución). Había dos: este, con su lista
 * propia, para el paso Personal del registro horizontal, y otro armado a mano dentro de
 * `SelectorPersonal` para el alta en una columna. Ahora los dos abren ESTE marco: el paso Personal le
 * pone `RepartoDelRegistro` y el selector, `RepartoCarga`. El reparto no guarda nada propio: agrega y
 * quita con las funciones de quien lo abre, así lo que se elige aquí pasa al formulario en el acto.
 */

import type { FC, ReactNode } from "react";

import Drawer from "../../ui/Drawer.tsx";

type DrawerRepartoCargaProps = {
  abierto: boolean;
  onCerrar: () => void;
  /** «<formulario> · semana N». */
  subtitulo: string;
  /** El estado del pie: «2 agregados al formulario · sin registrar». */
  estado: string;
  children: ReactNode;
};

const DrawerRepartoCarga: FC<DrawerRepartoCargaProps> = ({ abierto, onCerrar, subtitulo, estado, children }) => (
  <Drawer
    abierto={abierto}
    titulo="Reparto de carga"
    subtitulo={subtitulo}
    onCerrar={onCerrar}
    ancho="md"
    modo="lectura"
    onAccionLectura={onCerrar}
    textoAccionLectura="Listo"
    estadoPie={{ tono: "pendiente", texto: estado }}
  >
    {children}
  </Drawer>
);

export default DrawerRepartoCarga;
