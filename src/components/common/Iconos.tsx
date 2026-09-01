import {
  faBars,
  faBell,
  faFileLines,
  faFileImport,
  faCircleQuestion,
  faFolderOpen,
  faEnvelope,
  faTimeline,
  faClock,
  faEye,
  faBan,
  faFileCircleCheck,
  faPaperPlane,
  faCircleXmark,
  faRotateLeft,
  type IconDefinition,
  faEllipsisVertical,
  faListCheck,
  faClipboardCheck,
  faPaperclip,
  faCirclePlay,
  faCircleStop,
  faShare,
  faArrowLeft,
  faChartSimple,
  faTableList,
  faTrashCan,
  faPenToSquare,
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { FC } from "react";

const iconoMap: Record<string, IconDefinition> = {
  menu: faBars,
  subMenu: faEllipsisVertical,
  notificaciones: faBell,
  expediente: faFileLines,
  recepcion: faFileImport,
  documentacion: faFolderOpen,
  notificacion: faEnvelope,
  sinIcono: faCircleQuestion,
  lineaDeTiempo: faTimeline,
  reloj: faClock,
  mirar: faEye,
  rechazar: faBan,
  dictamen: faFileCircleCheck,
  revisar: faListCheck,
  escritos: faPaperclip,
  providencia: faClipboardCheck,
  enviarExpediente: faPaperPlane,
  cerrar: faCircleXmark,
  devolver: faRotateLeft,
  revisaradjuntos: faClipboardCheck,
  acto_inicio: faCirclePlay,
  apertura: faCircleStop,
  enviarParaDictamen: faShare,
  return: faArrowLeft,
  estadisticas: faChartSimple,
  // P-13. Figura propia: un icono repetido no informa (regla 13).
  jornada: faTableList,
  /*
   * SE LLAMA `eliminar` PORQUE ESO ES LO QUE HACE, y el nombre y el rótulo tienen que
   * decir lo mismo. Baja de operativo (PV-10) y baja de una ausencia: las dos **borran la
   * fila**, y la de operativo solo conserva la traza cuando ya hay una orden emitida.
   *
   * NO se usa en P-11, donde el botón sigue diciendo «Retirar»: retirar una
   * correspondencia de rol **no la borra**, y la propia pantalla lo explica encima de la
   * tabla. Un tacho de basura ahí prometería algo que no ocurre.
   *
   * La misma figura para las dos bajas no incumple «un icono repetido no informa»: no son
   * doce entradas distintas, es la misma acción en dos sitios.
   *
   * ═══════════════════════════════════════════════════════════════════════════════
   * TERCER USO DESDE EL 2026-09-01: «Dar de baja» de P-07, POR PETICIÓN DEL NEGOCIO.
   *
   * Y es el que no cumple la regla de arriba, así que conviene que conste. La baja de un
   * funcionario es **lógica**: la ficha se conserva porque el histórico de quién salió en
   * cada operativo depende de ella, y `fk_asignacion_funcionario` es `RESTRICT`, de modo
   * que la base ni siquiera admitiría borrarla.
   *
   * El tacho promete allí un borrado que no ocurre. Se pone porque se pidió, y queda
   * escrito para que quien lo lea mañana sepa que la excepción es consciente y no una
   * erosión de la regla. Lo que sostiene el significado es el rótulo, que sigue diciendo
   * «Dar de baja» y no «Eliminar» — el icono acompaña, nunca sustituye (regla 13).
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  eliminar: faTrashCan,
  /*
   * Las otras dos acciones de la fila de P-07. Van con figura propia y no compartiendo
   * una: «un icono repetido no informa» (regla 13), y tres botones donde solo uno lleva
   * icono se lee como un descuido, no como una jerarquía.
   */
  editar: faPenToSquare,
  ausencias: faCalendarDays,
};

type Props = {
  nombre: string | undefined;
  estilo?: string;
};

const Iconos: FC<Props> = ({ nombre, estilo }) => {
  // const nombreIcono = nombre || "sinIcono";

  const icono = iconoMap[nombre ?? "sinIcono"] ?? iconoMap["sinIcono"];

  return (
    <span>
      <FontAwesomeIcon
        icon={icono}
        className={estilo ?? ""}
      />
    </span>
  );
};

export default Iconos;
