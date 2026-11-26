/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: OrdenesServicioPage.tsx
 * Responsabilidad: Pantalla P-05. Emitir las órdenes de la jornada, y comprobar qué dicen.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EMITIR ES UN ACTO DE LA DIRECCIÓN, Y ES LA SALIDA DEL SISTEMA.
 *
 * Una orden emitida se entrega a una persona: ya no se puede recoger. Reemitir no borra
 * la anterior —la marca no vigente y la conserva—, así que el error no se deshace, se
 * documenta. Por eso la emisión pasa por confirmación y por eso, antes de emitir, la
 * pantalla muestra **qué va a decir cada hoja**.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * DE DÓNDE SALE LA LISTA DE OPERATIVOS. El plan asigna a este módulo dos endpoints de
 * órdenes y ninguno que enumere operativos. La lista se toma de `GET /matriz/:fecha`, que
 * ya se consume en P-04, es exclusivo del `DIRECTOR` y trae de cada fila justo lo que hace
 * falta: su identificador, su personal —para el caso 4— y el estado del cuadro. Pedirla
 * por `GET /operativos` habría traído lo mismo con un contrato más y sin el estado.
 *
 * PLANTILLA VISUAL (2026-10-24). El encabezado es `EncabezadoPagina`: el antetítulo es el módulo,
 * el perfil de la sesión va como chip (decía «Dirección» fijo), los chips van en el orden de todas
 * las pantallas —código · fecha en palabras · semana · estado— y la «Fecha del cuadro» y «Editar
 * plantilla» pasan a la derecha. La tabla va en `PanelTabla`: «Emitir pendientes» sigue en la
 * cabecera azul, y el avance («X de Y con todas sus órdenes vigentes») y los distintivos por estado
 * bajan a la barra blanca. Cada fila dice su identificador en monoespaciada, a la izquierda, y sus
 * acciones son botones de icono con su tooltip (`BotonIcono`).
 *
 * LAS ÓRDENES DE UN OPERATIVO, EN UN CAJÓN (2026-11-09). «Ver órdenes» (o «Revisar y emitir») ya no
 * pinta un panel debajo de la tabla, que obligaba a bajar y la sacaba de la vista: abre
 * `CajonOrdenesOperativo` a la derecha, con la lista de hojas y, en el MISMO cajón, el documento de
 * cada una. La fila elegida queda resaltada mientras el cajón está abierto. Mismos datos y endpoints.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormikHelpers } from "formik";
import { useNavigate, useSearchParams } from "react-router-dom";

import MensajeModal from "../components/common/MensajeModal.tsx";
import DrawerOperativo from "../components/cuadro/DrawerOperativo.tsx";
import AvisoEnLinea from "../components/common/AvisoEnLinea.tsx";
import { BotonIcono } from "../components/common/AccionesFila.tsx";
import Boton from "../components/common/Boton.tsx";
import EncabezadoPagina from "../components/common/EncabezadoPagina.tsx";
import PanelTabla from "../components/common/PanelTabla.tsx";
import { useRolesDeSesion } from "../hooks/useRolesDeSesion.ts";
import { ROLES_QUE_EMITEN_ORDENES } from "../config/ordenesServicio.ts";
import { macroSegunTipo } from "../utils/tipoTransporte.util.ts";
import { MS_RESALTADO } from "../utils/listadoOperativos.util.ts";
import type { PersonaAgregada } from "../components/cuadro/SelectorPersonal.tsx";
import CajonOrdenesOperativo from "../components/ordenes/CajonOrdenesOperativo.tsx";
import FirmarOrdenesModal from "../components/ordenes/FirmarOrdenesModal.tsx";
import ModalEnviarCorreo from "../components/ordenes/ModalEnviarCorreo.tsx";
import { cantidadPorEnviar } from "../utils/correoOrdenes.util.ts";
import { useFirmaOrdenes } from "../hooks/useFirmaOrdenes.ts";
import { usePermiso } from "../hooks/usePermiso.ts";
import { useUser } from "../hooks/useUser.ts";
import EditorPlantillaOrden from "../components/ordenes/EditorPlantillaOrden.tsx";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import type { Operativo } from "../interfaces/Operativo.ts";
import {
  nombreDePersona,
  type PersonaElegible,
} from "../interfaces/Personal.ts";
import { OperativoService } from "../services/operativo.service.ts";
import { PersonalService } from "../services/personal.service.ts";
import {
  OPCION_ADICIONALES,
  type ValoresOperativo,
} from "../utils/valoresOperativo.util.ts";
import StatusBadge from "../components/common/StatusBadge.tsx";
import { nombreEstadoCuadro } from "../interfaces/CuadroDiario.ts";
import type {
  Matriz,
  OrdenPendienteDeFirma,
  OrdenFirmadaParaCorreo,
  EstadoCorreo,
  OrdenServicio,
  SinFormatoOrden,
} from "../interfaces/Documento.ts";
import { DocumentoService } from "../services/documento.service.ts";
import { avisoDeFallo, presentarError, varianteDeAviso, type AvisoTexto } from "../utils/errorApi.util.ts";
import { turnoDePrimera } from "../utils/personal.util.ts";
import { fechaDeJornadaPorDefecto } from "../utils/jornada.util.ts";
import { fechaEnPalabras, horarioLegible } from "../utils/texto.util.ts";
import {
  motivoParaNoEmitir,
  operativosDeLaMatriz,
  contarEstados,
  partesResumenCabecera,
  resumenEstado,
  textoSinFormato,
  type OperativoEmisible,
  motivoParaNoFirmar,
} from "../utils/ordenes.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";

const OrdenesServicioPage = () => {
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA JORNADA QUE SE PROPONE ES LA DE MAÑANA, como en las demás pantallas. RN-01.
   *
   * ES EL FLUJO NORMAL DE ESTA PANTALLA: la Dirección consolida la matriz de la jornada
   * siguiente, cierra el cuadro y **emite las órdenes de esa misma jornada**. Proponer hoy
   * dejaba delante un cuadro ya ejecutado, sobre el que no hay nada que emitir.
   *
   * EL ADICIONAL DE URGENCIA ES EL CASO QUE NO ENCAJA, y conviene saberlo. RN-62 dice que
   * se dispone «el mismo día en que se ejecuta», y el adicional entra siempre en la jornada
   * de su operativo padre, no en la que muestre este selector. Para disponer uno hay que
   * **retroceder un día** y elegir el operativo de hoy; si no, colgará de un operativo de
   * mañana y será un adicional de mañana.
   *
   * Decidido así el 2026-08-21, sabiendo lo anterior. Si la urgencia se vuelve frecuente,
   * lo que corresponde no es mover este valor por defecto sino dar al adicional su propia
   * vía, con su propia fecha.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  // Para devolver el foco a «Editar plantilla» al salir del editor a pantalla completa (E15).
  const editarPlantillaRef = useRef<HTMLButtonElement>(null);
  // `?fecha=AAAA-MM-DD` la fija quien llega desde la matriz (cuadro recién cerrado → «Ver órdenes»).
  const [parametros] = useSearchParams();
  const [fecha, setFecha] = useState(() => {
    const pedida = parametros.get("fecha");
    return pedida && /^\d{4}-\d{2}-\d{2}$/.test(pedida) ? pedida : fechaDeJornadaPorDefecto();
  });

  const [matriz, setMatriz] = useState<Matriz | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinJornada, setSinJornada] = useState(false);

  const [seleccionado, setSeleccionado] = useState<OperativoEmisible | null>(
    null,
  );
  const [emitidas, setEmitidas] = useState<OrdenServicio[]>([]);
  const [cargandoEmitidas, setCargandoEmitidas] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [confirmandoTodas, setConfirmandoTodas] = useState(false);
  /**
   * FIRMA EN LOTE (2026-11-11). Las órdenes de la jornada que el Director puede firmar ahora (del
   * servidor), los operativos DESMARCADOS en la columna de casillas (por omisión, todos marcados), el
   * filtro «Pendientes de firma», las órdenes del modal abierto (`null` = cerrado), el lote cuyo
   * avance se ve y la orden con que abre el cajón al pulsar «Ver documento» en el avance.
   */
  const firma = useFirmaOrdenes();
  const [pendientesFirma, setPendientesFirma] = useState<OrdenPendienteDeFirma[]>([]);
  const [desmarcados, setDesmarcados] = useState<ReadonlySet<number>>(() => new Set());
  const [soloPendientesFirma, setSoloPendientesFirma] = useState(false);
  const [aFirmar, setAFirmar] = useState<number[] | null>(null);
  // MODAL ÚNICO (2026-11-23): quién firma, si puede ir a asignar transporte y a dónde.
  const { user } = useUser();
  const puedeAsignarTransporte = usePermiso("transporte:asignar");
  const navegar = useNavigate();
  const [codigoInicial, setCodigoInicial] = useState<string | null>(null);
  /** Sube al firmar desde el cajón: relee solo las pendientes de firma. */
  const [recargaFirma, setRecargaFirma] = useState(0);
  // ENVÍO POR CORREO (2026-11-12): las firmadas de la jornada con sus correos, el estado del servicio
  // y qué se abre en el modal (todas, o las de un operativo desde su cajón).
  const [firmadasCorreo, setFirmadasCorreo] = useState<OrdenFirmadaParaCorreo[]>([]);
  const [estadoCorreo, setEstadoCorreo] = useState<EstadoCorreo | null>(null);
  /** «todas», las de un operativo, o las que se acaban de firmar (2026-11-23). */
  const [aEnviar, setAEnviar] = useState<"todas" | number | number[] | null>(null);
  const [recargaCorreo, setRecargaCorreo] = useState(0);
  const [plantillaAbierta, setPlantillaAbierta] = useState(false);
  /**
   * Sube al VOLVER del editor de plantilla (bug H35, 2026-10-05): guardar la plantilla puede pasar
   * borradores a Vigente en el servidor, y la lista en memoria seguía mostrando los faltantes viejos.
   * Re-pide las órdenes de la jornada y, con él, el estado de la plantilla propia.
   */
  const [recargaOrdenes, setRecargaOrdenes] = useState(0);
  /**
   * ¿A la plantilla PROPIA le faltan datos generales? (punto 5). `null` mientras no se sabe o si
   * falló la consulta: el aviso es una ayuda, no bloquea la página.
   */
  const [formatosIncompletos, setFormatosIncompletos] = useState<string[] | null>(
    null,
  );

  /**
   * ESTADO DE EMISIÓN POR OPERATIVO (2026-10-01). La matriz no dice cuántas hojas de cada
   * operativo están emitidas, así que para pintar el chip «Emitidas N/N» / «Pendiente» por fila
   * y contar los pendientes se consulta `GET /operativos/:id/ordenes-servicio` de cada uno con el
   * MISMO endpoint que el panel (no hay uno masivo). Se refresca al emitir/reemitir.
   */
  const [ordenesPorOperativo, setOrdenesPorOperativo] = useState<
    Record<number, OrdenServicio[]>
  >({});

  // Los operativos cuya orden NO se generó al emitir en bloque: se muestran para revisarlos y
  // reenviarlos uno a uno. `reintentandoId` es el que se está reenviando en este momento.
  const [fallidas, setFallidas] = useState<OperativoEmisible[]>([]);
  const [reintentandoId, setReintentandoId] = useState<number | null>(null);
  const [emitiendo, setEmitiendo] = useState(false);

  /** El error de CARGA de la matriz; los de las acciones son mensajes estándar o van en su cajón. */
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL ADICIONAL DE LA DIRECCIÓN VIVE AQUÍ, Y NO EN P-02. 2026-08-20.
   *
   * P-02 es «Mis operativos»: la usan los tres roles departamentales sobre lo suyo, y
   * mientras el cuadro siga abierto. Pero la urgencia llega **después** —cuadro armado,
   * matriz consolidada, cuadro cerrado— y entonces el único perfil que puede disponer un
   * adicional es la Dirección, porque RN-58 exige su autorización y ella es la autorización.
   *
   * Ésta es su pantalla, y además es donde tendrá que **emitir la orden del adicional
   * inmediatamente después**: crear y emitir sin cambiar de sitio es el flujo real de una
   * urgencia. Por eso la lista se recarga al guardar y el adicional aparece ya emisible.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  const [creandoAdicional, setCreandoAdicional] = useState<Operativo | null>(
    null,
  );
  const [abriendoAdicional, setAbriendoAdicional] = useState(false);
  /** Error del servidor al registrar el adicional: se muestra dentro de su cajón. */
  const [errorAdicional, setErrorAdicional] = useState<AvisoTexto | null>(null);
  /**
   * Aviso breve tras registrar un adicional o emitir órdenes (abajo a la derecha, desaparece
   * solo). La emisión también va por aquí desde el 2026-10-15: `ModalExito` se retiró.
   */
  /** El adicional recién registrado: su fila se resalta unos segundos. */
  const [resaltadoId, setResaltadoId] = useState<number | null>(null);
  useEffect(() => {
    if (resaltadoId === null) return undefined;
    const apagar = window.setTimeout(() => setResaltadoId(null), MS_RESALTADO);
    return () => window.clearTimeout(apagar);
  }, [resaltadoId]);
  const [personalAdicional, setPersonalAdicional] = useState<PersonaAgregada[]>(
    [],
  );
  const [candidatos, setCandidatos] = useState<PersonaElegible[]>([]);
  const [cargandoPersonal, setCargandoPersonal] = useState(false);
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);

  /**
   * Fija el horario propio de una persona del adicional (2026-09-08, RN-66). Obligatorio: el
   * adicional no tiene horario propio y el servidor toma su ventana de las de su gente.
   * Espeja `cambiarHorarioPersona` de P-01.
   */
  const cambiarHorarioAdicional = useCallback(
    (funcionarioId: number, horaInicio: string, horaFin: string) => {
      setPersonalAdicional((actuales) =>
        actuales.map((persona) =>
          persona.funcionarioId === funcionarioId
            ? {
                ...persona,
                horaInicio: horaInicio || undefined,
                horaFin: horaFin || undefined,
              }
            : persona,
        ),
      );
    },
    [],
  );

  const cargar = useCallback(async () => {
    setCargando(true);
    setSinJornada(false);
    setSeleccionado(null);
    setEmitidas([]);

    try {
      setMatriz(await DocumentoService.consultarMatriz(fecha));
      setAviso(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setMatriz(null);

      if (error.estado === 404) {
        setSinJornada(true);
      } else {
        setAviso({ texto: error.mensaje, variante: varianteDeAviso(error.trato) });
      }
    } finally {
      setCargando(false);
    }
  }, [fecha]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cuadroCerrado = matriz?.cabecera.estado === "CERRADO";
  const operativos = useMemo(() => operativosDeLaMatriz(matriz), [matriz]);

  // Los operativos sobre los que HOY se puede emitir (con personal y cuadro cerrado): son los
  // que abarca el botón «Emitir todas». Se calcula con el MISMO `motivoParaNoEmitir` que cada
  // fila, para que lo que el botón hace coincida con lo que las filas ofrecen.
  const emisibles = useMemo(
    () =>
      operativos.filter(
        (operativo) => motivoParaNoEmitir(operativo, cuadroCerrado) === null,
      ),
    [operativos, cuadroCerrado],
  );

  // FIRMA EN LOTE (2026-11-11): las pendientes de la jornada, que da el servidor. Al cambiar de
  // jornada vuelven a marcarse todos los operativos.
  useEffect(() => {
    let vigente = true;
    DocumentoService.pendientesDeFirma(fecha)
      .then((lista) => {
        if (vigente) setPendientesFirma(lista);
      })
      .catch(() => {
        if (vigente) setPendientesFirma([]);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, recargaOrdenes, recargaFirma]);
  useEffect(() => {
    setDesmarcados(new Set());
    setSoloPendientesFirma(false);
  }, [fecha]);

  // ENVÍO POR CORREO (2026-11-12): las firmadas cambian al firmar, al emitir y al enviar.
  useEffect(() => {
    let vigente = true;
    DocumentoService.firmadasParaCorreo(fecha)
      .then((lista) => {
        if (vigente) setFirmadasCorreo(lista);
      })
      .catch(() => {
        if (vigente) setFirmadasCorreo([]);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, recargaOrdenes, recargaFirma, recargaCorreo]);
  useEffect(() => {
    let vigente = true;
    DocumentoService.estadoCorreo()
      .then((estado) => {
        if (vigente) setEstadoCorreo(estado);
      })
      .catch(() => {
        if (vigente) setEstadoCorreo(null);
      });
    return () => {
      vigente = false;
    };
  }, []);
  const porEnviarCorreo = cantidadPorEnviar(firmadasCorreo);
  /** Por qué no se puede abrir el envío, o `null`. Con un operativo, solo sus firmadas. */
  const motivoEnviarCorreo = (operativoId?: number): string | null => {
    if (estadoCorreo && !estadoCorreo.habilitado) return estadoCorreo.motivo;
    const firmadas =
      operativoId === undefined
        ? firmadasCorreo
        : firmadasCorreo.filter((orden) => orden.operativoId === operativoId);
    return firmadas.length === 0 ? "No hay órdenes firmadas para enviar" : null;
  };

  /** Cuántas pendientes de firma tiene cada operativo. */
  const pendientesPorOperativo = useMemo(() => {
    const cuenta = new Map<number, number>();
    for (const orden of pendientesFirma) {
      cuenta.set(orden.operativoId, (cuenta.get(orden.operativoId) ?? 0) + 1);
    }
    return cuenta;
  }, [pendientesFirma]);
  /** Las de los operativos marcados: son las N de «Firmar pendientes (N)». */
  const marcadasFirma = useMemo(
    () => pendientesFirma.filter((orden) => !desmarcados.has(orden.operativoId)),
    [pendientesFirma, desmarcados],
  );
  const operativosConPendientes = [...pendientesPorOperativo.keys()];
  const todosMarcados =
    operativosConPendientes.length > 0 &&
    operativosConPendientes.every((id) => !desmarcados.has(id));
  const algunoMarcado = operativosConPendientes.some((id) => !desmarcados.has(id));
  const marcarOperativo = (operativoId: number, marcado: boolean) =>
    setDesmarcados((previos) => {
      const siguientes = new Set(previos);
      if (marcado) siguientes.delete(operativoId);
      else siguientes.add(operativoId);
      return siguientes;
    });
  const motivoFirmarPendientes =
    marcadasFirma.length === 0
      ? "No hay órdenes pendientes de firma"
      : motivoParaNoFirmar(firma.estado, marcadasFirma.length);
  /** Al terminar de firmar: relee la tabla, las pendientes, las firmadas y el cajón abierto. */
  const alTerminarFirma = (huboFirmas: boolean) => {
    if (!huboFirmas) return;
    setRecargaOrdenes((valor) => valor + 1);
    if (seleccionado) void cargarEmitidas(seleccionado.id);
  };
  const irAAsignarTransporte = puedeAsignarTransporte
    ? () => navegar(`/home/cuadro/transporte?fecha=${fecha}`)
    : undefined;
  /** Las firmadas que se ofrecen por correo: todas, las de un operativo o las recién firmadas. */
  const ordenesAEnviar =
    aEnviar === null
      ? []
      : aEnviar === "todas"
        ? firmadasCorreo
        : Array.isArray(aEnviar)
          ? firmadasCorreo.filter((orden) => aEnviar.includes(orden.ordenId))
          : firmadasCorreo.filter((orden) => orden.operativoId === aEnviar);
  const operativosVisibles = soloPendientesFirma
    ? operativos.filter((operativo) => pendientesPorOperativo.has(operativo.id))
    : operativos;

  // Al cambiar la jornada se pide el estado de órdenes de CADA operativo (una por una, con el
  // endpoint de siempre), para los chips de la tabla y el conteo de pendientes.
  useEffect(() => {
    if (operativos.length === 0) {
      setOrdenesPorOperativo({});
      return;
    }

    let vigente = true;
    void Promise.all(
      operativos.map((operativo) =>
        DocumentoService.consultarOrdenesDeOperativo(operativo.id)
          .then((ordenes) => [operativo.id, ordenes] as const)
          .catch(() => [operativo.id, [] as OrdenServicio[]] as const),
      ),
    ).then((pares) => {
      if (vigente) setOrdenesPorOperativo(Object.fromEntries(pares));
    });

    return () => {
      vigente = false;
    };
    // `recargaOrdenes` re-pide la lista al volver del editor de plantilla (H35).
  }, [operativos, recargaOrdenes]);

  // LOS TRES FORMATOS (2026-10-27): si a alguno le faltan datos generales —o aún no se guardó—, la
  // página lo avisa nombrándolo, con un acceso directo al editor. Un fallo aquí no bloquea nada:
  // simplemente no se muestra el aviso.
  useEffect(() => {
    let vigente = true;
    DocumentoService.listarPlantillas()
      .then((formatos) => {
        if (!vigente) return;
        setFormatosIncompletos(
          formatos
            .filter((formato) => {
              const dg = formato.datosGenerales;
              return (
                !formato.configurado ||
                [
                  dg.direccionResponsable,
                  dg.numeroMemorando,
                  dg.fechaMemorando,
                  dg.designado,
                  dg.firmante,
                  dg.firmanteCargo,
                  dg.firmanteDependencia,
                ].some((valor) => (valor ?? "").trim() === "")
              );
            })
            .map((formato) => formato.nombre),
        );
      })
      .catch(() => {
        if (vigente) setFormatosIncompletos(null);
      });
    return () => {
      vigente = false;
    };
  }, [recargaOrdenes]);

  /** Las hojas VIGENTES ya emitidas de un operativo (una reemisión deja las viejas no vigentes). */
  const vigentesDe = useCallback(
    (operativoId: number) =>
      (ordenesPorOperativo[operativoId] ?? []).filter((orden) => orden.vigente),
    [ordenesPorOperativo],
  );

  /** ¿Están emitidas TODAS las hojas del operativo? (la emisión es todo-o-nada por operativo). */
  const estaEmitido = useCallback(
    (operativo: OperativoEmisible) =>
      operativo.personal.length > 0 &&
      vigentesDe(operativo.id).length >= operativo.personal.length,
    [vigentesDe],
  );

  // Pendientes = emisibles SIN ninguna hoja vigente. Es lo que abarca «Emitir pendientes».
  const pendientes = useMemo(
    () => emisibles.filter((operativo) => vigentesDe(operativo.id).length === 0),
    [emisibles, vigentesDe],
  );

  // «X de Y con TODAS sus órdenes vigentes» (A2): X = operativos cuyas hojas están TODAS vigentes y
  // sin borradores (completas). Un operativo con alguna hoja en borrador NO cuenta como completo.
  const conOrdenes = useMemo(
    () =>
      operativos.filter((operativo) => {
        const vg = vigentesDe(operativo.id);
        // Estado único (A2): una hoja es borrador por su `estado`, no por contar sus faltantes.
        const borradores = vg.filter((o) => o.estado === "BORRADOR").length;
        return (
          operativo.personal.length > 0 &&
          vg.length >= operativo.personal.length &&
          borradores === 0
        );
      }).length,
    [operativos, vigentesDe],
  );

  // Resumen de la jornada por ESTADO (punto 10): sin los que estén en 0 (nunca «0 vigente»).
  const partesCabecera = useMemo(
    () =>
      partesResumenCabecera(
        contarEstados(ordenesPorOperativo, pendientes.length),
      ),
    [ordenesPorOperativo, pendientes.length],
  );

  /**
   * Si el operativo abierto tiene órdenes VIGENTES de OTRO Director, reemitir no es de quien mira
   * (punto 8): el motivo, con el nombre del dueño, o `null` si se puede.
   */
  const reemisionAjena = useMemo(() => {
    const ajena = emitidas.find((orden) => orden.vigente && !orden.esPropia);
    return ajena
      ? `Estas órdenes las generó ${ajena.directorNombre ?? "otro Director"}: solo él puede reemitirlas.`
      : null;
  }, [emitidas]);

  // ─────────────────── El adicional de la Dirección ───────────────────

  const catalogos = useCatalogosFormulario(
    creandoAdicional?.formulario.codigo ?? null,
  );

  // Varias zonales (2026-09-21): la clave estable evita re-pedir los puntos en cada render.
  const zonalesDelAdicionalKey = (creandoAdicional?.zonales ?? [])
    .map((zonal) => zonal.id)
    .join(",");
  const cargarPuntosDeZonales = catalogos.cargarPuntosDeZonales;

  useEffect(() => {
    const ids = zonalesDelAdicionalKey
      ? zonalesDelAdicionalKey.split(",").map(Number)
      : [];
    if (ids.length > 0) void cargarPuntosDeZonales(ids);
  }, [zonalesDelAdicionalKey, cargarPuntosDeZonales]);

  useEffect(() => {
    if (!creandoAdicional) {
      setCandidatos([]);
      return;
    }

    let vigente = true;
    setCargandoPersonal(true);

    // RN-66: sin horario. El adicional ya no tiene uno único; los elegibles se piden por
    // área y ausencia, y el cruce por hora lo valida el servidor por persona al registrar.
    PersonalService.consultarElegibles({
      formulario: creandoAdicional.formulario.codigo,
      inicio: fecha,
    })
      .then((personas) => {
        if (vigente) setCandidatos(personas);
      })
      .catch(() => {
        if (vigente) setCandidatos([]);
      })
      .finally(() => {
        if (vigente) setCargandoPersonal(false);
      });

    return () => {
      vigente = false;
    };
  }, [creandoAdicional, fecha]);

  /**
   * Abre el panel con la ficha COMPLETA del operativo padre.
   *
   * La matriz trae de cada fila lo justo para emitir; el formulario del adicional necesita
   * zonal, punto, tipo e instituciones, que solo vienen en `GET /operativos/:id`. La
   * Dirección ya está autorizada ahí: figura entre los roles que ven la jornada entera.
   */
  // Frena el doble clic mientras se pide el operativo: el botón no se deshabilita (ver la fila).
  const abriendoAdicionalRef = useRef(false);
  const abrirAdicional = useCallback(async (operativoId: number) => {
    if (abriendoAdicionalRef.current) return;
    abriendoAdicionalRef.current = true;
    setAbriendoAdicional(true);
    setAvisoPersonal(null);
    setPersonalAdicional([]);
    setErrorAdicional(null);

    try {
      setCreandoAdicional(await OperativoService.obtener(operativoId));
      setSeleccionado(null);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo abrir el adicional" });
    } finally {
      abriendoAdicionalRef.current = false;
      setAbriendoAdicional(false);
    }
  }, []);

  const cerrarAdicional = useCallback(() => {
    setCreandoAdicional(null);
    setPersonalAdicional([]);
    setErrorAdicional(null);
  }, []);

  const guardarAdicional = useCallback(
    async (
      valores: ValoresOperativo,
      ayudas: FormikHelpers<ValoresOperativo>,
    ) => {
      if (!creandoAdicional) return;

      setEmitiendo(true);
      setErrorAdicional(null);

      try {
        // La jornada y el formulario los hereda del padre y no viajan: el servidor
        // responde 400 si se envían. Ver `CrearAdicional`.
        const adicional = await OperativoService.crearAdicional(
          creandoAdicional.id,
          {
            // RN-66: el adicional no manda su horario; el servidor lo deriva de las personas.
            zonalesIds: valores.zonalesIds,
            puntoEncuentroId:
              valores.punto === OPCION_ADICIONALES || valores.punto === ""
                ? undefined
                : Number(valores.punto),
            puntoLibre:
              valores.punto === OPCION_ADICIONALES
                ? valores.puntoLibre
                : undefined,
            tipoControlId:
              valores.tipoControl === OPCION_ADICIONALES ||
              valores.tipoControl === ""
                ? undefined
                : Number(valores.tipoControl),
            tipoLibre:
              valores.tipoControl === OPCION_ADICIONALES
                ? valores.tipoLibre
                : undefined,
            institucionesIds: valores.institucionesIds,
            // Cómo se moviliza (2026-10-06): lo elige quien registra; por defecto, completo.
            tipoTransporte: valores.tipoTransporte ?? "COMPLETO",
            esMacrooperativo: macroSegunTipo(
              valores.tipoTransporte ?? "COMPLETO",
              valores.esMacrooperativo,
            ),
            // Cada persona lleva su horario, OBLIGATORIO (2026-09-08, RN-66): el adicional no
            // tiene horario propio; el servidor toma su ventana de las de su gente.
            personal: personalAdicional.map((persona) => ({
              funcionarioId: persona.funcionarioId,
              horaInicio: persona.horaInicio || undefined,
              horaFin: persona.horaFin || undefined,
            })),
            observaciones: valores.observaciones || undefined,
          },
        );

        /*
          AVISO BREVE Y FILA RESALTADA (2026-10-08), en lugar del `ModalExito`: el cajón se cierra,
          la tabla se recarga y la fila nueva se marca unos segundos, lista para emitir su orden.
        */
        toast.exito(
          `Operativo adicional ${adicional.identificador} registrado.` +
            (cuadroCerrado
              ? " Vuelva a descargar la matriz para que la incluya."
              : "") +
            // A esta hora la ventana de la DAF también cerró, así que si no heredó
            // transporte no hay quien se lo asigne hoy. Hay que decirlo.
            (adicional.estadoTransporte === "ASIGNADO"
              ? " Heredó el conductor y la placa del operativo original."
              : " NO heredó transporte: queda pendiente de la DAF.") +
            " Ya puede emitir su orden de servicio.",
        );

        cerrarAdicional();
        ayudas.resetForm();
        await cargar();
        setResaltadoId(adicional.id);
      } catch (fallo: unknown) {
        // El cajón sigue abierto con lo capturado: un rechazo se corrige y se reintenta
        // sin volver a escribirlo todo, que es lo que importa cuando hay prisa. El error se
        // muestra DENTRO del cajón, sobre su pie (2026-10-08).
        setErrorAdicional(avisoDeFallo(fallo));
      } finally {
        setEmitiendo(false);
      }
    },
    [creandoAdicional, personalAdicional, cuadroCerrado, cargar, cerrarAdicional],
  );

  /** Lo ya emitido para el operativo elegido, para no reemitir a ciegas. */
  const cargarEmitidas = useCallback(async (operativoId: number) => {
    setCargandoEmitidas(true);

    try {
      const ordenes =
        await DocumentoService.consultarOrdenesDeOperativo(operativoId);
      setEmitidas(ordenes);
      setOrdenesPorOperativo((previo) => ({ ...previo, [operativoId]: ordenes }));
    } catch {
      // Que no haya emisiones previas no es un fallo del que haya que informar: la vista
      // previa simplemente queda vacía hasta que se emita.
      setEmitidas([]);
    } finally {
      setCargandoEmitidas(false);
    }
  }, []);

  const elegir = useCallback(
    (operativo: OperativoEmisible) => {
      setSeleccionado(operativo);
      setCodigoInicial(null);
      void cargarEmitidas(operativo.id);
    },
    [cargarEmitidas],
  );

  const emitir = useCallback(async () => {
    if (!seleccionado) return;

    setEmitiendo(true);

    try {
      const { ordenes: nuevas, sinFormato } =
        await DocumentoService.emitirOrdenes(seleccionado.id);
      setEmitidas(nuevas);
      setOrdenesPorOperativo((previo) => ({
        ...previo,
        [seleccionado.id]: nuevas,
      }));
      setConfirmando(false);
      setResaltadoId(seleccionado.id);
      // Las recién emitidas pueden firmarse: se re-piden las pendientes de firma.
      setRecargaFirma((valor) => valor + 1);
      // B4: cuántas hojas quedaron en BORRADOR por datos faltantes (no consumen número).
      const borradores = nuevas.filter(
        (orden) => orden.faltantes.length > 0,
      ).length;
      // Un HITO (M7): modal de éxito; con alguien sin formato (2026-10-27), advertencia con el aviso.
      const resumen = `Se ${nuevas.length === 1 ? "emitió" : "emitieron"} ${nuevas.length} ${
        nuevas.length === 1 ? "orden" : "órdenes"
      }, una por funcionario.${
        borradores > 0
          ? ` ${borradores} ${
              borradores === 1 ? "quedó" : "quedaron"
            } en borrador por datos faltantes.`
          : ""
      }`;
      if (sinFormato.length > 0) {
        void mensaje.advertencia({
          titulo: `Órdenes de ${seleccionado.identificador} con avisos`,
          mensaje: `${resumen} ${textoSinFormato(sinFormato)}`,
        });
      } else {
        void mensaje.exito({
          titulo: `${nuevas.length === 1 ? "Orden emitida" : "Órdenes emitidas"} para ${seleccionado.identificador}`,
          mensaje: resumen,
          textoPrincipal: "Aceptar",
        });
      }
      // Si falla, lanza: el error queda en el modal de la confirmación.
    } finally {
      setEmitiendo(false);
    }
  }, [seleccionado]);

  /**
   * EMITE LAS ÓRDENES DE TODA LA JORNADA CON UN SOLO CLIC. 2026-09-23.
   *
   * El servidor no tiene endpoint masivo: se emite operativo por operativo con el mismo
   * `POST /operativos/:id/ordenes-servicio`, de uno en uno, así cada fallo se atribuye a SU
   * operativo y los demás se emiten igual (una emisión defectuosa no aborta el resto). Abarca
   * solo los EMISIBLES —la misma vara que cada fila—; los demás ya salen apagados con su motivo.
   */
  const emitirPendientes = useCallback(async () => {
    // El modal sigue abierto con «Procesando…» hasta que termina la última.
    setEmitiendo(true);
    setFallidas([]);

    let operativosOk = 0;
    let ordenesTotales = 0;
    let borradoresTotales = 0;
    const noGeneradas: OperativoEmisible[] = [];
    const nuevasPorOperativo: Record<number, OrdenServicio[]> = {};
    const sinFormatoTotales: SinFormatoOrden[] = [];

    for (const operativo of pendientes) {
      try {
        const { ordenes: nuevas, sinFormato } =
          await DocumentoService.emitirOrdenes(operativo.id);
        sinFormatoTotales.push(...sinFormato);
        operativosOk += 1;
        ordenesTotales += nuevas.length;
        borradoresTotales += nuevas.filter(
          (orden) => orden.faltantes.length > 0,
        ).length;
        nuevasPorOperativo[operativo.id] = nuevas;
      } catch {
        // No se aborta el resto: la que falla se aparta para revisarla y reenviarla.
        noGeneradas.push(operativo);
      }
    }

    setEmitiendo(false);
    setConfirmandoTodas(false);
    setFallidas(noGeneradas);
    // Refresca el estado de las filas emitidas sin re-pedir toda la jornada.
    setOrdenesPorOperativo((previo) => ({ ...previo, ...nuevasPorOperativo }));
    // Las recién emitidas pueden firmarse: se re-piden las pendientes de firma.
    if (operativosOk > 0) setRecargaFirma((valor) => valor + 1);

    // Si hay un operativo abierto en la vista previa, se refresca lo suyo para verlo emitido.
    if (seleccionado && nuevasPorOperativo[seleccionado.id]) {
      setEmitidas(nuevasPorOperativo[seleccionado.id]);
    }

    if (noGeneradas.length === 0 && sinFormatoTotales.length > 0) {
      // Alguien quedó sin orden por falta de formato (2026-10-27): advertencia con el aviso.
      void mensaje.advertencia({
        titulo: "Órdenes emitidas con avisos",
        mensaje: `Se emitieron ${ordenesTotales} ${
          ordenesTotales === 1 ? "orden" : "órdenes"
        } de ${operativosOk} ${
          operativosOk === 1 ? "operativo" : "operativos"
        }. ${textoSinFormato(sinFormatoTotales)}`,
      });
    } else if (noGeneradas.length === 0) {
      // Un HITO (M7): modal de éxito.
      void mensaje.exito({
        titulo: "Órdenes emitidas",
        mensaje: `Se emitieron ${ordenesTotales} ${
          ordenesTotales === 1 ? "orden" : "órdenes"
        } de ${operativosOk} ${
          operativosOk === 1 ? "operativo" : "operativos"
        } pendientes, una por funcionario.${
          borradoresTotales > 0
            ? ` ${borradoresTotales} ${
                borradoresTotales === 1 ? "hoja quedó" : "hojas quedaron"
              } en borrador por datos faltantes.`
            : ""
        }`,
        textoPrincipal: "Aceptar",
      });
    } else {
      // Emisión PARCIAL: no es un error (lo emitido quedó emitido), es una advertencia. El detalle
      // —cuáles y con su botón de reenviar— vive en el panel «Órdenes no generadas».
      void mensaje.advertencia({
        titulo: "Emisión parcial",
        mensaje: `Se emitieron ${operativosOk} de ${pendientes.length} operativos. Las ${noGeneradas.length} no generadas aparecen abajo para revisarlas y reenviarlas.`,
      });
    }
  }, [pendientes, seleccionado]);

  /** Reenvía SOLO la orden de un operativo que falló; si sale, desaparece de la lista. */
  const reintentar = useCallback(
    async (operativo: OperativoEmisible) => {
      setReintentandoId(operativo.id);

      try {
        const { ordenes: nuevas, sinFormato } =
          await DocumentoService.emitirOrdenes(operativo.id);
        setFallidas((actuales) =>
          actuales.filter((otro) => otro.id !== operativo.id),
        );
        setOrdenesPorOperativo((previo) => ({
          ...previo,
          [operativo.id]: nuevas,
        }));
        // Si es el que está abierto en la vista previa, se refleja lo recién emitido.
        if (seleccionado?.id === operativo.id) setEmitidas(nuevas);
        setResaltadoId(operativo.id);
        setRecargaFirma((valor) => valor + 1);
        if (sinFormato.length > 0) {
          toast.advertencia(`Órdenes de ${operativo.identificador} con avisos`, {
            texto: textoSinFormato(sinFormato),
          });
        } else {
          toast.exito(
            `Se emitió la orden de ${operativo.identificador}, una por funcionario.`,
          );
        }
      } catch (fallo: unknown) {
        void mensaje.errorDe(fallo, {
          titulo: `No se pudo emitir ${operativo.identificador}`,
        });
      } finally {
        setReintentandoId(null);
      }
    },
    [seleccionado],
  );

  const cabecera = matriz?.cabecera;
  const estado = cabecera ? nombreEstadoCuadro[cabecera.estado] : null;
  const { rolDePantalla } = useRolesDeSesion();

  // EDITAR PLANTILLA: vista a pantalla completa DENTRO del layout (ya no un modal). Reemplaza la
  // página mientras se edita; «← Órdenes de servicio» vuelve (con confirmación si hay cambios).
  if (plantillaAbierta) {
    return (
      <section className="app-page-shell">
        <EditorPlantillaOrden
          onVolver={() => {
            setPlantillaAbierta(false);
            // H35: guardar la plantilla pudo promover borradores en el servidor; se re-piden las
            // órdenes de la jornada y las del operativo abierto para no mostrar faltantes viejos.
            setRecargaOrdenes((valor) => valor + 1);
            if (seleccionado) void cargarEmitidas(seleccionado.id);
            // Devuelve el foco al disparador una vez remontada la página (E15). Si se llegó desde el
            // cajón de órdenes («Completar en la plantilla»), el cajón vuelve a abrirse y el foco
            // es suyo: no se lleva a un botón que queda bajo el velo.
            if (!seleccionado) {
              requestAnimationFrame(() => editarPlantillaRef.current?.focus());
            }
          }}
        />
      </section>
    );
  }

  return (
    <section className="app-page-shell">
      <EncabezadoPagina
        modulo="Cuadro de Colores"
        titulo="Órdenes de servicio"
        subtitulo="Emita la orden de servicio de cada operativo del cuadro."
        perfil={rolDePantalla(ROLES_QUE_EMITEN_ORDENES)}
        chips={
          cabecera && (
            <>
              <span className="badge badge-ghost badge-sm">
                {cabecera.ordenTrabajo}
              </span>
              <span className="badge badge-ghost badge-sm">
                {fechaEnPalabras(cabecera.fecha)}
              </span>
              <span className="badge badge-ghost badge-sm">
                Semana {cabecera.nroSemana} de {cabecera.anioSemana}
              </span>
              <StatusBadge estado={estado ?? ""} />
            </>
          )
        }
        contexto={
          <>
            <div className="form-control">
              <label
                className="label"
                htmlFor="fechaOrdenes"
              >
                <span className="text-app-label text-xs uppercase tracking-[0.12em]">
                  Fecha del cuadro
                </span>
              </label>
              <input
                id="fechaOrdenes"
                type="date"
                className="input input-bordered input-sm"
                value={fecha}
                onChange={(evento) => setFecha(evento.target.value)}
              />
            </div>
            {/*
              «Editar plantilla» abre la plantilla DEL DIRECTOR EN SESIÓN (2026-10-05): cada Director
              tiene la suya y sus órdenes se generan con ella. Vive en el encabezado de la página.
            */}
            <Boton
              ref={editarPlantillaRef}
              variante="secundario"
              tamano="md"
              icono="editar"
              onClick={() => setPlantillaAbierta(true)}
            >
              Editar plantilla
            </Boton>
          </>
        }
      />

      {/* Un formato con datos generales vacíos → sus órdenes no se pueden emitir en firme. */}
      {formatosIncompletos !== null && formatosIncompletos.length > 0 && (
        <AvisoEnLinea
          variante="advertencia"
          accion={
            <Boton variante="secundario" tamano="sm" onClick={() => setPlantillaAbierta(true)}>
              Editar plantilla
            </Boton>
          }
        >
          {formatosIncompletos.length === 1
            ? `Complete los datos del formato ${formatosIncompletos[0]} para emitir sus órdenes.`
            : `Complete los datos de los formatos ${formatosIncompletos.join(", ")} para emitir sus órdenes.`}
        </AvisoEnLinea>
      )}

      {sinJornada && (
        <AvisoEnLinea variante="info">
          No hay una jornada abierta para el {fecha}. El administrador debe
          abrir el cuadro del día.
        </AvisoEnLinea>
      )}

      {/*
        El flujo aprobado es cerrar el cuadro y después emitir (FASE5 §6.1 y §7). Mientras
        no esté cerrado se explica, y los botones quedan deshabilitados con el motivo.
      */}
      {matriz && !cuadroCerrado && (
        <AvisoEnLinea variante="advertencia">
          El cuadro del {fecha} todavía está {estado?.toLowerCase()}. Las
          órdenes se emiten una vez cerrado, desde la Matriz Consolidada.
        </AvisoEnLinea>
      )}

      {aviso && (
        <AvisoEnLinea
          variante={aviso.variante}
          titulo="No se pudo cargar la jornada"
          accion={
            <Boton tamano="sm" onClick={() => void cargar()}>
              Reintentar
            </Boton>
          }
        >
          {aviso.texto}
        </AvisoEnLinea>
      )}

      {/*
        EL ADICIONAL, EN EL CAJÓN ÚNICO (2026-10-08). Hasta entonces se insertaba aquí, encima de la
        tabla, y la empujaba hacia abajo. Ahora es `DrawerOperativo` en modo «adicional», el mismo que Mis
        operativos: la tabla no se mueve y el cajón se cierra con ✕, Cancelar, Escape o el velo.

        SE DICE QUE ESTO ES UNA EXCEPCIÓN, y se dice antes de capturar: escribir sobre un cuadro
        que ya se cerró y se distribuyó no puede parecer rutinario. RN-58 lo admite porque quien lo
        hace es la Dirección; el aviso va al principio del cuerpo del cajón.
      */}
      {creandoAdicional && (
        <DrawerOperativo
          modo="adicional"
          key={creandoAdicional.id}
          errorServidor={errorAdicional}
          onCerrar={cerrarAdicional}
          avisoContexto={
            cuadroCerrado ? (
              <AvisoEnLinea variante="advertencia">
                El cuadro del {fecha} está <strong>cerrado</strong> y su matriz ya
                se consolidó. Un adicional dispuesto ahora se suma a la jornada
                bajo su autorización (RN-58), queda registrado en la auditoría, y
                la matriz que ya se distribuyó dejará de coincidir: vuelva a
                descargarla al terminar.
              </AvisoEnLinea>
            ) : null
          }
          origen={creandoAdicional}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalesElegidas={(zonalesIds) => {
            void catalogos.cargarPuntosDeZonales(zonalesIds);
          }}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          personalAgregado={personalAdicional}
          // Sin llamada al servidor: el adicional todavía no existe. Entran con él.
          onAgregarPersona={(persona) =>
            setPersonalAdicional((actuales) =>
              actuales.some(
                (agregada) => agregada.funcionarioId === persona.id,
              )
                ? actuales
                : [
                    ...actuales,
                    {
                      funcionarioId: persona.id,
                      nombre: nombreDePersona(persona),
                      // RN-34: el teléfono lo resuelve el servidor al asignar.
                      telefono: null,
                      // DEFAULT-FROM-FIRST (RN-66): el horario arranca copiando el de la
                      // primera persona; la primera queda vacía y hay que llenarla.
                      ...turnoDePrimera(actuales),
                    },
                  ],
            )
          }
          onRetirarPersona={(funcionarioId) =>
            setPersonalAdicional((actuales) =>
              actuales.filter(
                (agregada) => agregada.funcionarioId !== funcionarioId,
              ),
            )
          }
          onCambiarHorarioPersona={cambiarHorarioAdicional}
          avisoPersonal={avisoPersonal}
          // La Dirección no la bloquea el cuadro cerrado: es su autorización.
          bloqueado={false}
          ventanaCerrada={false}
          guardando={emitiendo}
          onGuardar={guardarAdicional}
        />
      )}

      <PanelTabla
        titulo="Operativos de la jornada"
        acciones={
          <>
          {/*
            FIRMAR PENDIENTES (2026-11-11; reemplaza a «Firmar todas»). Las órdenes pendientes de firma
            de los operativos MARCADOS, en un lote que el servidor firma en segundo plano. Siempre
            visible: con N = 0, apagado con «No hay órdenes pendientes de firma»; también con el motivo
            si el Director no tiene firma activa en Auth o si ya hay un lote firmándose.
          */}
          <Boton
            variante="secundario"
            tamano="md"
            icono="firmar"
            motivoDeshabilitado={motivoFirmarPendientes}
            onClick={() => setAFirmar(marcadasFirma.map((orden) => orden.ordenId))}
          >
            {`Firmar pendientes (${marcadasFirma.length})`}
          </Boton>
          {/*
            ENVIAR POR CORREO (2026-11-12). Las órdenes FIRMADAS de la jornada, cada una al correo de la
            ficha de su funcionario que el Director elija. N = las que aún no se entregaron.
          */}
          <Boton
            variante="secundario"
            tamano="md"
            icono="correo"
            motivoDeshabilitado={motivoEnviarCorreo()}
            onClick={() => setAEnviar("todas")}
          >
            {`Enviar por correo (${porEnviarCorreo})`}
          </Boton>
          {/*
            EMITIR PENDIENTES. Abarca solo los operativos emisibles SIN órdenes vigentes; se OCULTA
            cuando no queda ninguno (N=0). Emite de uno en uno (no hay endpoint masivo).
          */}
          {pendientes.length > 0 && (
            <Boton
              variante="primario"
              tamano="md"
              cargando={emitiendo}
              title={`Emitir las órdenes de los ${pendientes.length} operativos pendientes.`}
              onClick={() => setConfirmandoTodas(true)}
            >
              {emitiendo ? "Emitiendo…" : `Emitir pendientes (${pendientes.length})`}
            </Boton>
          )}
          </>
        }
        filtros={
          /* El avance y los distintivos por estado, en la barra blanca (plantilla visual). */
          (operativos.length > 0 || partesCabecera.length > 0) && (
            <>
              {/* Solo los operativos con alguna orden pendiente de firma (2026-11-11). */}
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={soloPendientesFirma}
                  onChange={(evento) => setSoloPendientesFirma(evento.target.checked)}
                />
                {`Pendientes de firma (${pendientesFirma.length})`}
              </label>
              {operativos.length > 0 && (
                <span className="text-xs text-app-muted">
                  {conOrdenes} de {operativos.length} con todas sus órdenes
                  vigentes
                </span>
              )}
              {partesCabecera.length > 0 && (
                <div
                  className="flex flex-wrap gap-1"
                  aria-label="Resumen de la jornada por estado"
                >
                  {partesCabecera.map((parte) => (
                    <span
                      key={parte.clave}
                      className={`badge badge-sm whitespace-nowrap ${parte.clase}`}
                    >
                      {parte.texto}
                    </span>
                  ))}
                </div>
              )}
            </>
          )
        }
      >
        <div className="app-data-table-shell overflow-x-auto">
          <table className="app-data-table table table-sm table-zebra">
            <thead>
              <tr className="app-data-table-header-row text-xs uppercase tracking-[0.16em] text-app-label">
                {/* Casillas de la firma en lote: marcar o desmarcar todos los que tienen pendientes. */}
                <th scope="col" className="w-8">
                  {operativosConPendientes.length > 0 && (
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      aria-label="Marcar o desmarcar todos para firmar"
                      checked={todosMarcados}
                      ref={(casilla) => {
                        if (casilla) casilla.indeterminate = algunoMarcado && !todosMarcados;
                      }}
                      onChange={(evento) =>
                        setDesmarcados(
                          evento.target.checked ? new Set() : new Set(operativosConPendientes),
                        )
                      }
                    />
                  )}
                </th>
                <th scope="col">Identificador</th>
                <th scope="col">Formulario</th>
                <th scope="col">Horario</th>
                <th scope="col">Personal</th>
                <th scope="col">Órdenes</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {operativosVisibles.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-6 text-center text-sm text-app-muted"
                  >
                    {cargando
                      ? "Cargando la jornada…"
                      : soloPendientesFirma && operativos.length > 0
                        ? "No hay órdenes pendientes de firma."
                        : "No hay operativos registrados en esta fecha."}
                  </td>
                </tr>
              ) : (
                operativosVisibles.map((operativo) => {
                  const motivo = motivoParaNoEmitir(operativo, cuadroCerrado);
                  const porFirmar = pendientesPorOperativo.get(operativo.id) ?? 0;
                  const emitido = estaEmitido(operativo);
                  const hojas = operativo.personal.length;
                  // ESTADO ÚNICO por operativo: la MISMA función que pinta el chip del panel
                  // (nunca «0 vigente» ni «0 borrador»; las reemplazadas no cuentan).
                  const resumen = resumenEstado(vigentesDe(operativo.id), hojas);
                  const abierta = operativo.id === seleccionado?.id;

                  return (
                    <tr
                      key={operativo.id}
                      // La fila abierta se resalta: fondo azul claro + borde izquierdo (regla 6).
                      // El adicional recién registrado se resalta unos segundos (`bg-primary/10`).
                      data-resaltado={
                        operativo.id === resaltadoId || undefined
                      }
                      className={
                        abierta
                          ? "border-l-4 border-primary bg-primary/5"
                          : operativo.id === resaltadoId
                            ? "bg-primary/10 transition-colors"
                            : "transition-colors hover:bg-primary/5"
                      }
                    >
                      <td className="px-3 py-1 align-top">
                        {porFirmar > 0 && (
                          <input
                            type="checkbox"
                            className="checkbox checkbox-sm"
                            aria-label={`Firmar las ${porFirmar} pendientes de ${operativo.identificador}`}
                            title={`${porFirmar} ${porFirmar === 1 ? "orden pendiente" : "órdenes pendientes"} de firma`}
                            checked={!desmarcados.has(operativo.id)}
                            onChange={(evento) =>
                              marcarOperativo(operativo.id, evento.target.checked)
                            }
                          />
                        )}
                      </td>
                      <td className="px-3 py-1 align-top">
                        {/* El identificador, en monoespaciada y a la izquierda (plantilla visual). */}
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span className="font-mono font-semibold">
                            {operativo.identificador}
                          </span>
                          {/* «Adicional» es un chip junto al identificador (regla 6). */}
                          {operativo.origen && (
                            <span className="badge badge-outline badge-xs whitespace-nowrap">
                              Adicional de {operativo.origen}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-1 align-top">
                        {operativo.formulario}
                      </td>
                      <td className="px-3 py-1 align-top whitespace-nowrap">
                        {horarioLegible(operativo.horario)}
                      </td>
                      <td className="px-3 py-1 align-top">
                        {hojas > 0
                          ? operativo.personal.join(", ")
                          : "Sin personal"}
                      </td>
                      <td className="px-3 py-1 align-top">
                        <span
                          className={`badge badge-sm whitespace-nowrap ${resumen.clase}`}
                        >
                          {resumen.texto}
                        </span>
                      </td>
                      <td className="px-3 py-1 align-top">
                        {/*
                          UN SOLO BOTÓN, que abre el cajón de las órdenes del operativo: «Ver
                          órdenes de X» (ojo, ya emitida) o «Revisar y emitir» (pendiente,
                          apagado con su motivo, regla 6). De icono, con su nombre —o el motivo—
                          en el tooltip y en `aria-label`. «Mostrando» se retiró el 2026-11-09:
                          con el cajón abierto la fila queda bajo el velo; se cierra en el cajón.
                        */}
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <BotonIcono
                          icono={emitido ? "ver" : "ordenes"}
                          rotulo={emitido ? "Ver órdenes de" : "Revisar y emitir"}
                          tooltip={emitido ? "Ver órdenes" : undefined}
                          nombre={operativo.identificador}
                          variante={emitido ? "secundario" : "primario"}
                          motivo={emitido ? null : motivo}
                          procesando={emitiendo}
                          onClick={() => elegir(operativo)}
                        />
                        {/*
                          «+ ADICIONAL» · LA URGENCIA (2026-08-20; a la columna Acción el 2026-10-08,
                          junto a «Ver órdenes», como en Mis operativos). Abre el cajón del
                          adicional. Se ofrece aunque el cuadro esté cerrado (RN-58, es la
                          Dirección); NO sobre un adicional ni en formularios que no los admiten
                          (RN-61, dato del servidor). NO se deshabilita mientras carga el
                          operativo: un botón deshabilitado pierde el foco, y al cerrar el cajón
                          el foco tiene que volver aquí; el doble clic lo frena `abrirAdicional`.
                          El `aria-busy` de mientras se trae el operativo va en el `<span>` que lo
                          envuelve: `BotonIcono` no lo recibe.
                        */}
                        {!operativo.esAdicional &&
                          operativo.admiteAdicionales && (
                            <span aria-busy={abriendoAdicional || undefined}>
                              <BotonIcono
                                icono="agregar"
                                rotulo="Agregar adicional"
                                nombre={operativo.identificador}
                                variante="acento"
                                procesando={emitiendo}
                                alinear="fin"
                                onClick={() => void abrirAdicional(operativo.id)}
                              />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </PanelTabla>

      {/*
        ÓRDENES NO GENERADAS. Aparece solo si alguna falló al emitir en bloque. Cada una lleva
        su mensaje «Orden no generada» —texto, no solo color (regla 6)— y un botón para
        REENVIAR solo esa; al salir bien, desaparece de la lista.
      */}
      {fallidas.length > 0 && (
        <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-lg backdrop-blur-[2px]">
          <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
              Órdenes no generadas ({fallidas.length})
            </h2>
          </div>

          <div className="app-data-panel-body flex flex-col gap-2 px-2 pb-4 pt-2 md:px-4">
            {fallidas.map((operativo) => (
              <div
                key={operativo.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-base-300 p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {operativo.identificador}
                    </span>
                    <span className="badge badge-error badge-sm">
                      Orden no generada
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-app-muted">
                    {operativo.formulario}
                  </p>
                </div>

                <Boton
                  variante="secundario"
                  tamano="sm"
                  icono="actualizar"
                  cargando={reintentandoId === operativo.id}
                  deshabilitado={reintentandoId !== null || emitiendo}
                  onClick={() => void reintentar(operativo)}
                >
                  {reintentandoId === operativo.id ? "Reenviando…" : "Reintentar"}
                </Boton>
              </div>
            ))}
          </div>
        </div>
      )}

      {/*
        LAS ÓRDENES DEL OPERATIVO ELEGIDO, EN EL CAJÓN (2026-11-09; antes, un panel bajo la tabla).
        El chip de estado del panel se retiró: la fila ya lo dice en la columna «Órdenes» y el cajón
        cuenta las vigentes en su subtítulo. Regla 6: la acción apagada lleva su motivo, y solo el
        Director que generó las órdenes las reemite.
      */}
      {seleccionado && (
        <CajonOrdenesOperativo
          key={`${seleccionado.id}-${codigoInicial ?? ""}`}
          operativo={seleccionado}
          codigoInicial={codigoInicial}
          ordenes={emitidas}
          cargando={cargandoEmitidas && emitidas.length === 0}
          textoAccion={
            emitidas.length > 0
              ? "Reemitir órdenes"
              : `Emitir órdenes (${seleccionado.personal.length})`
          }
          motivoAccion={
            reemisionAjena ??
            (cuadroCerrado ? null : "Disponible cuando el cuadro esté cerrado.")
          }
          emitiendo={emitiendo}
          onAccion={() => setConfirmando(true)}
          onEditarPlantilla={() => setPlantillaAbierta(true)}
          onFirmadas={async () => {
            setRecargaFirma((valor) => valor + 1);
            await cargarEmitidas(seleccionado.id);
          }}
          motivoEnviarCorreo={motivoEnviarCorreo(seleccionado.id)}
          onEnviarCorreo={() => setAEnviar(seleccionado.id)}
          fecha={fecha}
          pendientesFirma={pendientesFirma}
          firmante={user?.usuFullName ?? ""}
          onAsignarTransporte={irAAsignarTransporte}
          onEnviarCorreoOrdenes={(ids) => setAEnviar(ids)}
          onCerrar={() => {
            setSeleccionado(null);
            setCodigoInicial(null);
          }}
        />
      )}

      {aFirmar !== null && (
        <FirmarOrdenesModal
          fecha={fecha}
          ordenes={pendientesFirma.filter((orden) => aFirmar.includes(orden.ordenId))}
          firmante={user?.usuFullName ?? ""}
          onCerrar={(huboFirmas) => {
            setAFirmar(null);
            alTerminarFirma(huboFirmas);
          }}
          onVerDocumento={(orden) => {
            const operativo = operativos.find((o) => o.id === orden.operativoId);
            setAFirmar(null);
            if (!operativo) return;
            elegir(operativo);
            setCodigoInicial(orden.codigo);
          }}
          onAsignarTransporte={irAAsignarTransporte}
          onEnviarCorreo={(ids) => setAEnviar(ids)}
        />
      )}

      {/* Con las recién firmadas espera a releerlas: el modal toma su selección al abrirse. */}
      {aEnviar !== null && ordenesAEnviar.length > 0 && (
        <ModalEnviarCorreo
          ordenes={ordenesAEnviar}
          simulado={estadoCorreo?.simulado ?? false}
          onEnviado={() => setRecargaCorreo((valor) => valor + 1)}
          onCerrar={() => setAEnviar(null)}
        />
      )}

      <MensajeModal
        abierto={confirmando}
        variante="advertencia"
        titulo={
          emitidas.length > 0
            ? "¿Reemitir las órdenes?"
            : "¿Emitir las órdenes de servicio?"
        }
        mensaje={
          seleccionado
            ? emitidas.length > 0
              ? "Se genera una versión nueva con la plantilla y los datos actuales. La anterior queda como «Reemplazada»."
              : `Se emitirá una orden por cada una de las ${seleccionado.personal.length} personas de ${seleccionado.identificador}.`
            : ""
        }
        textoPrincipal={emitidas.length > 0 ? "Sí, reemitir" : "Sí, emitir"}
        tituloError="No se pudieron emitir las órdenes"
        onPrincipal={emitir}
        onSecundario={() => setConfirmando(false)}
      />

      <MensajeModal
        abierto={confirmandoTodas}
        variante="advertencia"
        titulo="¿Emitir las órdenes pendientes?"
        mensaje={`Se emitirán las órdenes de ${pendientes.length} ${
          pendientes.length === 1 ? "operativo" : "operativos"
        } pendientes, una por cada funcionario asignado.`}
        textoPrincipal="Sí, emitir pendientes"
        onPrincipal={emitirPendientes}
        onSecundario={() => setConfirmandoTodas(false)}
      />
    </section>
  );
};

export default OrdenesServicioPage;
