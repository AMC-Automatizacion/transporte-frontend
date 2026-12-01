/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: CamposCalculados.tsx
 * Responsabilidad: Mostrar semana, fecha y estado como distintivos, no como campos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LOS CAMPOS CALCULADOS NO SON CAMPOS. Regla 5 de CLAUDE.md.
 *
 * Semana, identificador y fecha se muestran como `Badge` neutro (`ui/Badge`), **nunca
 * como `input` deshabilitado**. La diferencia no es estética:
 *
 *   · Un `input` deshabilitado sugiere que alguien podría habilitarlo. Estos valores los
 *     deriva el servidor y **nadie los escribe**: el Product Owner describió el problema
 *     al revés —«al escribirlo a mano me equivoco en el año y en el secuencial»—.
 *   · Un distintivo **no recibe foco**, así que queda fuera del recorrido del tabulador
 *     (caso 12 del plan y FASE5 §10.3). Tabular por tres controles que no se pueden
 *     tocar es exactamente el ruido que hace lento un formulario.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * PLANTILLA VISUAL (2026-10-24). Los distintivos van dentro de los chips de `EncabezadoPagina`,
 * así que se devuelven SUELTOS (sin contenedor propio), en el orden de todas las pantallas:
 * código · fecha · semana · estado. La fecha se dice en palabras (`fechaEnPalabras`: «Sábado 24 de
 * octubre de 2026»), igual que en la Jornada, la Matriz y Órdenes; antes iba el `AAAA-MM-DD` tal cual.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import {
  nombreEstadoCuadro,
  type CuadroDiario,
} from "../../interfaces/CuadroDiario.ts";
import { fechaEnPalabras } from "../../utils/texto.util.ts";

type CamposCalculadosProps = {
  cuadro: CuadroDiario | null;
  cargando: boolean;
};

const CamposCalculados: FC<CamposCalculadosProps> = ({ cuadro, cargando }) => {
  if (cargando) {
    return <Badge variante="ghost">Cargando jornada…</Badge>;
  }

  if (!cuadro) {
    return <Badge variante="ghost">Sin jornada abierta</Badge>;
  }

  const estado = nombreEstadoCuadro[cuadro.estado];

  return (
    <>
      <Badge variante="ghost">{cuadro.ordenTrabajo}</Badge>
      <Badge variante="ghost">{fechaEnPalabras(cuadro.fecha)}</Badge>
      <Badge variante="ghost">
        Semana {cuadro.nroSemana} de {cuadro.anioSemana}
      </Badge>
      {/* El estado lleva color y **también** texto: ninguna señal depende solo del color. */}
      <StatusBadge estado={estado} />
    </>
  );
};

export default CamposCalculados;
