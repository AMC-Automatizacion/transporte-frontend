/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: TablaPersonal.tsx
 * Responsabilidad: Listar el maestro con su situación, y dejar obrar sobre cada ficha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL 2026-10-08.
 *
 *   · Cabecera de UNA fila (sin los grupos «Área / Zonal» y «Contacto») y FIJA al desplazarse: la
 *     tabla va acotada en alto (`acotada` de `ui/Table`) con el `thead` fijo.
 *   · Correos: «Inst.» siempre (con «—» si falta) y «Pers.» SOLO si existe. La segunda línea vacía
 *     duplicaba la altura de todas las filas.
 *   · Estado: el mismo distintivo para «Activo» e «Inactivo» (solo cambia la variante) y, debajo,
 *     «Ausente dd/mm–dd/mm» en ámbar para la ausencia en curso o la próxima. Sale de UNA consulta
 *     de todo el maestro, no de una por fila.
 *
 * NI LA AUSENCIA NI LA BAJA DEPENDEN DEL COLOR (regla 6): cada distintivo lleva su texto.
 *
 * ELIMINAR (2026-11-06): [Editar] [Ausencias] [Desactivar | Reactivar] [Eliminar], con «Eliminar» al
 * final en peligro y apagado con el motivo del servidor (`motivoNoEliminable`) si la ficha tiene
 * operativos, órdenes, historial, cobertura o cuenta. Las columnas de dato corto y «Acciones» se
 * ajustan a su contenido (`w-px whitespace-nowrap`); el espacio libre queda para «Apellidos y
 * nombres» y «Correos».
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Table` (cabecera fija, vacío y carga), `RowActions`
 * en modo icono, `StatusBadge` para Activo/Inactivo y `Badge` para la ausencia y «Sin jornada». La
 * página pagina por su cuenta (lleva a la página de la ficha recién guardada) y pinta el
 * `Pagination` debajo; aquí llegan solo las filas de la página.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LA CÉDULA Y EL TELÉFONO SE MUESTRAN AQUÍ Y EN NINGÚN OTRO SITIO. Es la única pantalla
 * cuyo contrato los devuelve —`FuncionarioResponseDto`—; el resto del sistema trabaja con
 * nombre y área. Ver RN-34.
 */

import type { ColumnDef } from "@tanstack/react-table";
import { createContext, useContext, type FC } from "react";

import Badge from "../ui/Badge.tsx";
import { CeldaPersona } from "../ui/Celda.tsx";
import RowActions, { type AccionFila } from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import { useJornadasLaborales } from "../../hooks/useJornadasLaborales.ts";
import { nombreDeJornada } from "../../utils/jornadaLaboral.util.ts";

import type {
  AusenciaDelMaestro,
  Funcionario,
} from "../../interfaces/Personal.ts";
import type { Zonal } from "../../interfaces/Formulario.ts";
import {
  NOMBRE_AREA,
  NOMBRE_ESTADO_DISPONIBILIDAD,
  nombreCompleto,
} from "../../utils/personal.util.ts";
import { fechaCorta } from "../../utils/ausencias.util.ts";

const AYUDA_SIN_JORNADA =
  "Sin jornada laboral no se la convoca a ningún operativo. Asígnela con «Editar».";

type TablaPersonalProps = {
  personal: Funcionario[];
  /** Catálogo de zonales: la ficha guarda solo el `zonalId` y aquí se pinta el nombre. */
  zonales: Zonal[];
  /**
   * La ausencia a mostrar de cada ficha (la en curso o, si no, la próxima), por `funcionarioId`.
   * Ausente = no tiene. Sale de `GET /administracion/personal/ausencias`.
   */
  ausencias: Record<number, AusenciaDelMaestro>;
  seleccionadoId: number | null;
  /** Ficha recién guardada/editada: se resalta en verde unos segundos (`MS_RESALTADO`). */
  resaltadoId?: number | null;
  onAusencias: (funcionario: Funcionario) => void;
  onEditar: (funcionario: Funcionario) => void;
  onDarDeBaja: (funcionario: Funcionario) => void;
  onReactivar: (funcionario: Funcionario) => void;
  /** Borrado definitivo (2026-11-06). La confirmación es de la página. */
  onEliminar: (funcionario: Funcionario) => void;
  /**
   * Si quien mira administra el maestro. Sin ello no se pintan «Editar», el cambio de estado ni
   * «Eliminar» (se ocultan, no se apagan: a ese perfil no le servirán nunca). «Ausencias» queda
   * para todos.
   */
  puedeAdministrar: boolean;
  mensajeVacio: string;
  /** Barras de carga en lugar de las filas. */
  cargando?: boolean;
  /**
   * ENLACES A LA COBERTURA (2026-10-24), solo para el personal de Instrucción y solo si la página
   * tiene la pestaña: «Ver turnos» en la fila y la etiqueta «Ausente …» como acceso a esos días.
   * Sin ellos, la fila queda como siempre.
   */
  onVerTurnos?: (funcionario: Funcionario) => void;
  onVerAusenciaEnCobertura?: (
    funcionario: Funcionario,
    ausencia: AusenciaDelMaestro,
  ) => void;
};


/** El texto de la ausencia en la celda Estado. */
const textoAusencia = (ausencia: AusenciaDelMaestro): string =>
  `Ausente ${fechaCorta(ausencia.desde)}–${fechaCorta(ausencia.hasta)}`;

/**
 * LO QUE LAS CELDAS LEEN, POR CONTEXTO. TanStack monta cada celda como un componente: si las
 * columnas se armaran en cada render, un cambio de datos (llega el catálogo de jornadas) remontaría
 * todas las filas y el botón que se está pulsando perdería el clic y el foco. Las columnas son
 * fijas (`COLUMNAS`) y lo variable llega por aquí.
 */
type ContextoTabla = Omit<
  TablaPersonalProps,
  "personal" | "zonales" | "seleccionadoId" | "resaltadoId" | "mensajeVacio" | "cargando"
> & {
  nombreZonal: Map<number, string>;
};

const ContextoTablaPersonal = createContext<ContextoTabla | null>(null);

/** El contexto de la tabla; las celdas solo se pintan dentro de ella. */
const useContextoTabla = (): ContextoTabla => {
  const contexto = useContext(ContextoTablaPersonal);
  if (!contexto) throw new Error("Las celdas del maestro van dentro de TablaPersonal.");
  return contexto;
};

/** Zonal: una fuera del catálogo vigente también se ve como «—», no como un id. */
const CeldaZonal: FC<{ funcionario: Funcionario }> = ({ funcionario }) => {
  const { nombreZonal } = useContextoTabla();
  return funcionario.zonalId != null ? (nombreZonal.get(funcionario.zonalId) ?? "—") : "—";
};

/** Jornada laboral (2026-10-23): sin ella no se la convoca, y se dice. */
const CeldaJornada: FC<{ funcionario: Funcionario }> = ({ funcionario }) => {
  const { jornadas } = useJornadasLaborales();
  return (
    nombreDeJornada(funcionario.jornadaLaboralId, jornadas) ?? (
      <Badge variante="warning" title={AYUDA_SIN_JORNADA}>
        ⚠ Sin jornada
        <span className="sr-only">: {AYUDA_SIN_JORNADA}</span>
      </Badge>
    )
  );
};

/** Estado de la ficha y, debajo, la ausencia en curso o la próxima. */
const CeldaEstado: FC<{ funcionario: Funcionario }> = ({ funcionario }) => {
  const { ausencias, onVerAusenciaEnCobertura } = useContextoTabla();
  const ausencia = ausencias[funcionario.id];
  // Solo el personal de Instrucción tiene turnos en la cobertura.
  const conCobertura = funcionario.area === "INSTRUCCION";
  return (
    <>
      <StatusBadge estado={funcionario.activo ? "Activo" : "Inactivo"} />
      {ausencia && (
        <span className="mt-1 block">
          {conCobertura && onVerAusenciaEnCobertura ? (
            <Tooltip texto="Ver esos días en Cobertura por turnos">
              <button
                type="button"
                className="cursor-pointer"
                aria-label={`Ver la ausencia de ${nombreCompleto(funcionario)} en Cobertura por turnos`}
                onClick={() => onVerAusenciaEnCobertura(funcionario, ausencia)}
              >
                <Badge variante="warning">{textoAusencia(ausencia)}</Badge>
              </button>
            </Tooltip>
          ) : (
            <Badge variante="warning" title={NOMBRE_ESTADO_DISPONIBILIDAD[ausencia.estado]}>
              {textoAusencia(ausencia)}
            </Badge>
          )}
        </span>
      )}
    </>
  );
};

/** Las acciones de la fila, en el orden fijo: Editar · Ver turnos · Ausencias · estado · Eliminar. */
const CeldaAcciones: FC<{ funcionario: Funcionario }> = ({ funcionario }) => {
  const {
    puedeAdministrar,
    onEditar,
    onVerTurnos,
    onAusencias,
    onDarDeBaja,
    onReactivar,
    onEliminar,
  } = useContextoTabla();
  const nombre = nombreCompleto(funcionario);
  const acciones: AccionFila[] = [];
  if (puedeAdministrar) {
    acciones.push({
      icono: "editar",
      etiqueta: "Editar",
      nombreAccesible: `Editar ${nombre}`,
      onClick: () => onEditar(funcionario),
    });
  }
  if (funcionario.area === "INSTRUCCION" && onVerTurnos) {
    acciones.push({
      icono: "verTurnos",
      etiqueta: "Ver turnos",
      nombreAccesible: `Ver turnos de ${nombre}`,
      onClick: () => onVerTurnos(funcionario),
    });
  }
  acciones.push({
    icono: "ausencias",
    etiqueta: "Ausencias",
    nombreAccesible: `Ausencias de ${nombre}`,
    motivo: funcionario.activo
      ? null
      : "Una ficha inactiva no registra ausencias: actívela primero.",
    onClick: () => onAusencias(funcionario),
  });
  if (puedeAdministrar) {
    acciones.push(
      funcionario.activo
        ? {
            icono: "desactivar",
            etiqueta: "Desactivar",
            nombreAccesible: `Desactivar ${nombre}`,
            tono: "peligro",
            onClick: () => onDarDeBaja(funcionario),
          }
        : {
            icono: "activar",
            etiqueta: "Reactivar",
            nombreAccesible: `Reactivar ${nombre}`,
            tono: "exito",
            onClick: () => onReactivar(funcionario),
          },
    );
    // Al final, en peligro; apagado con el motivo del servidor (2026-11-06).
    acciones.push({
      icono: "eliminar",
      etiqueta: "Eliminar",
      nombreAccesible: `Eliminar ${nombre}`,
      peligro: true,
      motivo:
        funcionario.puedeEliminar === false
          ? (funcionario.motivoNoEliminable ??
            "Esta ficha tiene registros: desactívela en su lugar.")
          : null,
      onClick: () => onEliminar(funcionario),
    });
  }
  return <RowActions acciones={acciones} />;
};

/** Las columnas, fijas: lo variable lo leen las celdas del contexto. */
const COLUMNAS: ColumnDef<Funcionario>[] = [
  {
    id: "cedula",
    header: "Cédula",
    meta: { tipoCelda: "id" },
    cell: ({ row }) => <span className="app-id">{row.original.cedula}</span>,
  },
  {
    id: "nombre",
    header: "Apellidos y nombres",
    cell: ({ row }) => (
      <CeldaPersona nombre={nombreCompleto(row.original)} cargo={row.original.cargo}>
        <span className="font-semibold">{nombreCompleto(row.original)}</span>
      </CeldaPersona>
    ),
  },
  {
    id: "area",
    header: "Área",
    cell: ({ row }) => NOMBRE_AREA[row.original.area],
  },
  {
    id: "zonal",
    header: "Zonal",
    cell: ({ row }) => <CeldaZonal funcionario={row.original} />,
  },
  {
    id: "jornada",
    header: "Jornada",
    cell: ({ row }) => <CeldaJornada funcionario={row.original} />,
  },
  {
    id: "telefono",
    header: "Teléfono",
    meta: { tipoCelda: "numero" },
    cell: ({ row }) => row.original.telefono ?? "—",
  },
  {
    id: "correos",
    header: "Correos",
    cell: ({ row }) => (
      <>
        <span className="block">
          <span className="text-xs text-ayuda">Inst. </span>
          {row.original.correoInstitucional ?? "—"}
        </span>
        {row.original.correoPersonal && (
          <span className="block">
            <span className="text-xs text-ayuda">Pers. </span>
            {row.original.correoPersonal}
          </span>
        )}
      </>
    ),
  },
  {
    id: "estado",
    header: "Estado",
    cell: ({ row }) => <CeldaEstado funcionario={row.original} />,
  },
  {
    id: "acciones",
    header: "Acciones",
    meta: { claseCelda: "text-right", claseCabecera: "text-right" },
    cell: ({ row }) => <CeldaAcciones funcionario={row.original} />,
  },
];

const TablaPersonal: FC<TablaPersonalProps> = ({
  personal,
  zonales,
  seleccionadoId,
  resaltadoId = null,
  mensajeVacio,
  cargando = false,
  ...resto
}) => {
  const nombreZonal = new Map(
    zonales.map((zonal) => [
      zonal.id,
      zonal.activo === false ? `${zonal.nombre} (desactivada)` : zonal.nombre,
    ]),
  );

  return (
    <ContextoTablaPersonal.Provider value={{ ...resto, nombreZonal }}>
      <Table
        columnas={COLUMNAS}
        datos={personal}
        idFila={(funcionario) => String(funcionario.id)}
        etiqueta="Maestro de personal"
        acotada
        cargando={cargando}
        vacio={{ titulo: mensajeVacio, icono: "personal" }}
        claseFila={(funcionario) =>
          funcionario.id === resaltadoId
            ? "bg-exito-fondo transition-colors"
            : funcionario.id === seleccionadoId
              ? "bg-info-fondo"
              : undefined
        }
      />
    </ContextoTablaPersonal.Provider>
  );
};

export default TablaPersonal;
