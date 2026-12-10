/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Editar operativo
 * Archivo: EditarOperativoDrawer.tsx
 * Responsabilidad: El cajón «Editar operativo» completo —carga, borrador de personal, validación y
 *   guardado— para usarlo desde cualquier pantalla (Mis operativos y la Jornada del Día).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-16
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NACIÓ DENTRO DE `MisOperativosPage` Y SE EXTRAJO TAL CUAL (2026-11-16). La Jornada del Día
 * navegaba a Mis operativos con `?editar=<id>` solo para abrir este cajón; ahora lo monta en su
 * propia pantalla. Lo que hace es lo de siempre:
 *   - el operativo propio: `DrawerOperativo` en «editar», con el personal DIFERIDO (alta, baja,
 *     turno, trámite) que se aplica al «Guardar cambios» antes de los generales;
 *   - la patrulla propia (5/6): `CajonEditarPatrulla`, con su borrador;
 *   - el registro por zonas y el lote del 8: el registro completo (`editarPorZonas`, `editarPatrulla`);
 *   - el 409 de bloqueo optimista con «Recargar datos» y los demás errores, DENTRO del cajón.
 *
 * QUIÉN LO MONTA DECIDE QUÉ HACER AL GUARDAR (`onGuardado`): resaltar la fila, recargar su listado.
 * El aviso breve lo da el cajón, con los textos de siempre.
 *
 * SI EL LLAMADOR YA TIENE EL OPERATIVO (Mis operativos, con su lista), lo pasa y no se pide nada. Si
 * solo tiene el id (la Jornada), se pide `GET /operativos/:id` y, para un registro de varios códigos,
 * los del mismo día y formulario, de los que se queda con los de su `grupoRegistro`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FormikHelpers } from "formik";

import Alert from "../ui/Alert.tsx";
import Button from "../ui/Button.tsx";
import CajonEditarPatrulla from "./CajonEditarPatrulla.tsx";
import DrawerOperativo from "./DrawerOperativo.tsx";
import type { ExtrasDelEnvio } from "./FormOperativo.tsx";
import { useCatalogosFormulario } from "../../hooks/useCatalogosFormulario.ts";
import { useConfirmarLiberacion } from "../../hooks/useConfirmarLiberacion.tsx";
import type { GuardadoDelBorrador } from "../../hooks/useBorradorAporte.ts";
import { useUser } from "../../hooks/useUser.ts";
import type { Operativo, PersonaAsignada } from "../../interfaces/Operativo.ts";
import { nombreDePersona, type PersonaElegible } from "../../interfaces/Personal.ts";
import { OperativoService } from "../../services/operativo.service.ts";
import { PersonalService } from "../../services/personal.service.ts";
import { accesoAlOperativo } from "../../utils/accesoOperativo.util.ts";
import { textoPatrullaActualizada } from "../../utils/borradorPersonal.util.ts";
import { avisarCompartirRetirado } from "../../utils/compartirUnidad.util.ts";
import {
  cambioDeHorario,
  codigoDeTramite,
  hayCambiosDePersonal,
  reemplazoDelBorrador,
} from "../../utils/edicionOperativo.util.ts";
import {
  funcionarioDelRechazo,
  presentarError,
  varianteDeAviso,
  type AvisoTexto,
} from "../../utils/errorApi.util.ts";
import { mensaje, toast } from "../../utils/mensaje.ts";
import { AVISO_NOTA_PENDIENTE } from "../../utils/notasOperativo.util.ts";
import { conPersonaReemplazada } from "../../utils/personal.util.ts";
import { comoZonasDelRegistro } from "../../utils/registroPorZonas.util.ts";
import { macroSegunTipo } from "../../utils/tipoTransporte.util.ts";
import {
  camposCompartirParaEnvio,
  comoValoresDeFormulario,
  OPCION_ADICIONALES,
  type ValoresOperativo,
} from "../../utils/valoresOperativo.util.ts";

/** Tope de `PaginacionDto` en el servidor: un registro nunca tiene tantos códigos en un día. */
const TAMANIO_GRUPO = 200;

export type EditarOperativoDrawerProps = {
  /** El operativo que se edita. */
  operativoId: number;
  /** Cerrado no pinta nada. */
  abierto: boolean;
  /** Cierra y DESCARTA lo capturado; el cajón ya preguntó «¿Descartar cambios?» si hacía falta. */
  onClose: () => void;
  /**
   * Se guardó. Recibe el operativo (el de la fila que se editó) para resaltarlo y recargar. El aviso
   * breve ya salió.
   */
  onGuardado: (operativo: Operativo) => void | Promise<void>;
  /** El operativo, si el llamador ya lo tiene: entonces no se pide. */
  operativo?: Operativo;
  /** Los códigos del mismo registro (`grupoRegistro`), si el llamador ya los tiene. */
  grupo?: readonly Operativo[];
  /**
   * Bloqueo que decide la pantalla (ventana, cuadro, aprobación). Sin él rige el del servidor
   * (`admiteEdicion`). Bloqueado, el cajón se ve y «Guardar cambios» queda apagado.
   */
  bloqueado?: boolean;
  /** Aviso al principio del cuerpo: por qué no se puede guardar. */
  avisoContexto?: ReactNode;
  /**
   * Cada paso del personal que ya quedó guardado devuelve el operativo al día (el guardado diferido
   * no es una transacción): la pantalla lo empalma en su lista.
   */
  onOperativoAlDia?: (operativo: Operativo) => void;
};

/** El cajón, con el operativo ya en mano. Se monta por apertura: cada una nace limpia. */
const CajonEdicion = ({
  inicial,
  grupo,
  bloqueado: bloqueadoPorPantalla,
  avisoContexto: avisoDePantalla,
  onClose,
  onGuardado,
  onOperativoAlDia,
}: {
  inicial: Operativo;
  grupo: readonly Operativo[];
  bloqueado: boolean;
  avisoContexto?: ReactNode;
  onClose: () => void;
  onGuardado: (operativo: Operativo) => void | Promise<void>;
  onOperativoAlDia?: (operativo: Operativo) => void;
}) => {
  const { user } = useUser();
  /**
   * EDICIÓN DIFERIDA (2026-10-01). El personal del operativo PROPIO no se guarda al instante: los
   * cambios (alta/baja/turno) se acumulan en este borrador —`operativo.personal`— y se aplican al
   * pulsar «Guardar cambios». `personalOriginalRef` guarda el personal ORIGINAL del servidor (al
   * abrir o recargar) para calcular qué aplicar y saber si hay cambios pendientes.
   */
  const [operativo, setOperativo] = useState<Operativo>(inicial);
  const personalOriginalRef = useRef<PersonaAsignada[]>(inicial.personal);
  // Fase D: mensaje del servidor tras un 409 al guardar. Se muestra DENTRO del cajón, con
  // «Recargar datos», y conserva lo capturado (RN de bloqueo optimista). Nulo si no hay conflicto.
  const [conflictoEdicion, setConflictoEdicion] = useState<string | null>(null);
  /** Otro error del servidor al guardar: dentro del cajón, sobre el pie, sin cerrarlo. */
  const [errorEdicion, setErrorEdicion] = useState<AvisoTexto | null>(null);
  const [procesando, setProcesando] = useState(false);

  const [candidatos, setCandidatos] = useState<PersonaElegible[]>([]);
  const [cargandoPersonal, setCargandoPersonal] = useState(false);
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);
  /*
    A QUIÉN SE REFIERE EL RECHAZO (R2, 2026-10-16): el servidor nombra a la persona en
    `detalles.funcionarioId` y el motivo se pinta bajo SU horario dentro del cajón. Solo vale
    mientras `avisoPersonal` siga siendo ese texto: ningún otro aviso hereda el dueño.
  */
  const [rechazoDe, setRechazoDe] = useState<{ mensaje: string; id: number } | null>(null);
  const idPersonaRechazada =
    rechazoDe !== null && rechazoDe.mensaje === avisoPersonal ? rechazoDe.id : null;
  const avisarRechazoPersonal = (fallo: unknown) => {
    const texto = presentarError(fallo).mensaje;
    const id = funcionarioDelRechazo(fallo);
    setAvisoPersonal(texto);
    setRechazoDe(id === null ? null : { mensaje: texto, id });
  };

  const catalogos = useCatalogosFormulario(operativo.formulario.codigo);
  const { ejecutar: conLiberacion, modal: modalLiberacion } = useConfirmarLiberacion();

  /** ¿Patrulla propia (5/6)? Va a `CajonEditarPatrulla`. El 8 comparte lote pero no es patrulla. */
  const esPropio = accesoAlOperativo(operativo, user?.rolCodes ?? []) === "PROPIO";
  const editandoPatrulla = operativo.esLote && operativo.formulario.esPatrulla && esPropio;
  /*
    SOLO LECTURA SI NO ES DEL DEPARTAMENTO (2026-11-16). La Jornada puede abrir por `?editar=<id>`
    un operativo que no le toca: se ve, con el aviso, y «Guardar cambios» queda apagado. El servidor
    rechazaría el guardado igual (`exigirParticipacion`); aquí solo no se ofrece.
  */
  const bloqueado = bloqueadoPorPantalla || !esPropio;
  const avisoContexto =
    avisoDePantalla ??
    (esPropio ? undefined : (
      <Alert variante="info">
        Solo el departamento dueño del formulario edita el operativo.
      </Alert>
    ));
  /**
   * ¿Guardado DIFERIDO del personal? Solo el operativo PROPIO que no es patrulla con grupo (Form
   * 5/6), cuyo personal lleva el borrador de `CajonEditarPatrulla` (2026-10-31).
   */
  const edicionDiferida =
    !(operativo.formulario.esPatrulla && operativo.esLote) && esPropio;
  const personalSucio = edicionDiferida
    ? hayCambiosDePersonal(operativo.personal, personalOriginalRef.current)
    : false;

  /**
   * Al abrir se piden los puntos de **su** zonal. Sin esto el desplegable de punto nacería vacío y
   * quien edita vería desaparecer el punto que ya tenía elegido. Las zonales (varias, 2026-09-21),
   * no el operativo entero: al agregar personal el operativo cambia de identidad y volvería a pedir
   * los mismos puntos.
   */
  const cargarPuntosDeZonales = catalogos.cargarPuntosDeZonales;
  const zonalesKey = operativo.zonales.map((zonal) => zonal.id).join(",");
  useEffect(() => {
    const ids = zonalesKey ? zonalesKey.split(",").map(Number) : [];
    if (ids.length > 0) void cargarPuntosDeZonales(ids);
  }, [zonalesKey, cargarPuntosDeZonales]);

  /**
   * Los candidatos dependen del formulario **y del horario** del operativo (2026-08-11): sin el
   * horario el servidor solo descarta por área y ausencia y ofrecería a personas ocupadas. Al
   * cambiar el borrador la recarga es silenciosa; solo la primera vacía la lista.
   */
  const consultado = useRef(false);
  useEffect(() => {
    let vigente = true;
    if (!consultado.current) {
      consultado.current = true;
      setCandidatos([]);
      setCargandoPersonal(true);
    }
    const conHorario = Boolean(operativo.horaInicio) && Boolean(operativo.horaFin);
    PersonalService.consultarElegibles({
      formulario: operativo.formulario.codigo,
      inicio: operativo.cuadroFecha,
      ...(conHorario ? { horaInicio: operativo.horaInicio, horaFin: operativo.horaFin } : {}),
      // Al editar, sus propios códigos no cuentan en la ocupación del día (2026-10-31).
      excluirRegistro: operativo.grupoRegistro,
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
  }, [operativo]);

  const guardarEdicion = useCallback(
    async (
      valores: ValoresOperativo,
      ayudas: FormikHelpers<ValoresOperativo>,
      extras?: ExtrasDelEnvio,
    ) => {
      setProcesando(true);
      setConflictoEdicion(null);
      setErrorEdicion(null);

      // RN-66: el operativo conserva su ventana; la corrección edita zonal, punto, tipo,
      // instituciones y notas (los campos GENERALES), no el horario.
      const generales = {
        zonalesIds: valores.zonalesIds,
        puntoEncuentroId:
          valores.punto === OPCION_ADICIONALES || valores.punto === ""
            ? undefined
            : Number(valores.punto),
        puntoLibre: valores.punto === OPCION_ADICIONALES ? valores.puntoLibre : undefined,
        /*
          TIPO DE CONTROL — MISMA REGLA QUE EL ALTA (P-01), y se decide por el flag del catálogo
          `tipoControlMultiple`. En el form 8 (múltiple) viajan los ids en `tipoControlIds` y el
          «otro tipo» en `tipoLibre`; en el resto, el tipo único. OJO: la clave del contrato es
          `tipoControlIds` (NO `tiposControlIds`): un campo ajeno al DTO da 400.
        */
        tipoControlId:
          catalogos.catalogos?.tipoControlMultiple ||
          valores.tipoControl === OPCION_ADICIONALES ||
          valores.tipoControl === ""
            ? undefined
            : Number(valores.tipoControl),
        tipoControlIds: catalogos.catalogos?.tipoControlMultiple
          ? valores.tiposControlIds
          : undefined,
        tipoLibre: catalogos.catalogos?.tipoControlMultiple
          ? valores.tipoLibre.trim() || undefined
          : valores.tipoControl === OPCION_ADICIONALES
            ? valores.tipoLibre
            : undefined,
        institucionesIds: valores.institucionesIds,
        // Cómo se moviliza (2026-10-06): lo elige quien registra; por defecto, completo.
        tipoTransporte: valores.tipoTransporte ?? "COMPLETO",
        esMacrooperativo: macroSegunTipo(
          valores.tipoTransporte ?? "COMPLETO",
          valores.esMacrooperativo,
        ),
        observacionesNuevas:
          valores.observaciones.length > 0 ? valores.observaciones : undefined,
      };

      try {
        // REGISTRO POR ZONAS (2026-10-28): se guarda el registro COMPLETO con sus zonas.
        if (catalogos.catalogos?.cantidadPorZona && valores.zonas) {
          const hecho = await conLiberacion((confirmarLiberacion) =>
            OperativoService.editarPorZonas(operativo.grupoRegistro, {
              zonas: comoZonasDelRegistro(
                valores.zonas ?? [],
                Boolean(catalogos.catalogos?.tramitePorIdentificador),
              ),
              tipoTransporte: generales.tipoTransporte,
              esMacrooperativo: generales.esMacrooperativo,
              observacionesNuevas: generales.observacionesNuevas,
              ...(confirmarLiberacion ? { confirmarLiberacion } : {}),
            }),
          );
          if (hecho === null) return;
          toast.exito(`Operativo actualizado: ${hecho.length} identificadores al día.`);
          ayudas.resetForm();
          await onGuardado(operativo);
          return;
        }
        // PATRULLA (2026-09-18): editar los generales los aplica a TODOS los códigos del lote.
        if (operativo.esLote) {
          // Transporte requerido (2026-10-07): si cambia el tipo con transporte asignado, se pregunta.
          const hecho = await conLiberacion((confirmarLiberacion) =>
            OperativoService.editarPatrulla(operativo.grupoRegistro, {
              ...generales,
              ...(confirmarLiberacion ? { confirmarLiberacion } : {}),
            }),
          );
          if (hecho === null) return;
          toast.exito(textoPatrullaActualizada(hecho.map((codigo) => codigo.identificador)));
          ayudas.resetForm();
          await onGuardado(operativo);
          return;
        }

        // DIFERIDO (operativo propio): aplicar el borrador de personal acumulado ANTES de los
        // generales. Cada alta/baja/turno es su propia petición y NO son una transacción: si el
        // servidor rechaza una persona (descanso/cruce, RN-24/25), se detiene ahí, se avisa en el
        // bloque de personal y NO se tocan los generales; lo ya aplicado queda guardado y el cajón
        // sigue abierto para corregir. Se usa la `version` al día que devuelve cada respuesta.
        let versionVigente = operativo.version;
        if (edicionDiferida) {
          const original = personalOriginalRef.current;
          const idsActual = new Set(operativo.personal.map((persona) => persona.funcionarioId));
          const idsOriginal = new Set(original.map((persona) => persona.funcionarioId));
          const bajas = original.filter((persona) => !idsActual.has(persona.funcionarioId));
          const altas = operativo.personal.filter(
            (persona) => !idsOriginal.has(persona.funcionarioId),
          );
          const turnos = operativo.personal.filter((persona) => {
            const antes = original.find((otra) => otra.funcionarioId === persona.funcionarioId);
            return (
              antes !== undefined &&
              (antes.horaInicio !== persona.horaInicio || antes.horaFin !== persona.horaFin)
            );
          });
          // Trámites de Inspección (2026-10-07): de quien sigue y lo cambió, y de las altas que lo traen.
          const tramites = operativo.personal.filter((persona) => {
            const antes = original.find((otra) => otra.funcionarioId === persona.funcionarioId);
            return antes === undefined
              ? codigoDeTramite(persona) !== null
              : codigoDeTramite(antes) !== codigoDeTramite(persona);
          });

          let actual = operativo;
          const aplicado = (operativoAlDia: Operativo) => {
            actual = operativoAlDia;
            versionVigente = operativoAlDia.version;
            // Lo ya aplicado se consolida: la fila de la tabla y el «original» del borrador avanzan,
            // así un reintento tras un fallo no vuelve a aplicar lo que ya quedó guardado.
            personalOriginalRef.current = operativoAlDia.personal;
            onOperativoAlDia?.(operativoAlDia);
          };
          // Un turno que mueve la ventana de un operativo con transporte pide confirmar (2026-10-14).
          // Con «No», se detiene aquí: lo ya aplicado queda y el cajón sigue abierto.
          const turnoAplicado = async (
            funcionarioId: number,
            turno: { horaInicio: string; horaFin: string },
          ): Promise<boolean> => {
            const hecho = await conLiberacion((confirmarLiberacion) =>
              OperativoService.actualizarTurnoPersonal(
                actual.id,
                funcionarioId,
                turno,
                confirmarLiberacion,
              ),
            );
            if (hecho === null) return false;
            aplicado(hecho);
            return true;
          };

          try {
            // «REEMPLAZAR» (2026-10-28, formulario de una sola persona): una baja y un alta son un
            // cambio de ocupante, en UNA llamada que conserva el código y el turno; si el borrador
            // cambió el horario, se fija después, como cualquier turno.
            const reemplazo = reemplazoDelBorrador(
              bajas,
              altas,
              catalogos.catalogos?.elegirUnaArea ?? false,
            );
            if (reemplazo) {
              aplicado(
                await OperativoService.reemplazarPersonal(
                  actual.id,
                  reemplazo.entrante.funcionarioId,
                ),
              );
              if (
                reemplazo.entrante.horaInicio !== reemplazo.saliente.horaInicio ||
                reemplazo.entrante.horaFin !== reemplazo.saliente.horaFin
              ) {
                const conTurno = await turnoAplicado(reemplazo.entrante.funcionarioId, {
                  horaInicio: reemplazo.entrante.horaInicio,
                  horaFin: reemplazo.entrante.horaFin,
                });
                if (!conTurno) return;
              }
            } else {
              for (const baja of bajas) {
                aplicado(await OperativoService.retirarPersonal(actual.id, baja.funcionarioId));
              }
              for (const alta of altas) {
                aplicado(
                  await OperativoService.asignarPersonal(actual.id, {
                    funcionarioId: alta.funcionarioId,
                  }),
                );
                const conTurno = await turnoAplicado(alta.funcionarioId, {
                  horaInicio: alta.horaInicio,
                  horaFin: alta.horaFin,
                });
                if (!conTurno) return;
              }
            }
            for (const turno of turnos) {
              const conTurno = await turnoAplicado(turno.funcionarioId, {
                horaInicio: turno.horaInicio,
                horaFin: turno.horaFin,
              });
              if (!conTurno) return;
            }
            for (const conTramite of tramites) {
              aplicado(
                await OperativoService.fijarTramitePersonal(
                  actual.id,
                  conTramite.funcionarioId,
                  codigoDeTramite(conTramite),
                ),
              );
            }
          } catch (falloPersonal: unknown) {
            // Se detiene y se avisa en el bloque de personal; los generales no se tocan. El cajón
            // queda abierto con lo ya aplicado.
            avisarRechazoPersonal(falloPersonal);
            return;
          }
        }

        const editado = await conLiberacion((confirmarLiberacion) =>
          OperativoService.editar(operativo.id, {
            version: versionVigente,
            ...generales,
            // Compartir unidad (2026-10-19): solo lo que cambió respecto de lo guardado.
            ...camposCompartirParaEnvio(valores, comoValoresDeFormulario(operativo)),
            ...(confirmarLiberacion ? { confirmarLiberacion } : {}),
          }),
        );
        if (editado === null) return;
        avisarCompartirRetirado(editado, operativo.compartirCon?.identificador);

        // La nota escrita sin «Agregar» se sumó sola (2026-10-16): el aviso lo dice.
        toast.exito(`Operativo ${operativo.identificador} actualizado`, {
          texto: extras?.notaPendienteAgregada ? AVISO_NOTA_PENDIENTE : undefined,
        });
        ayudas.resetForm();
        await onGuardado(operativo);
      } catch (fallo: unknown) {
        const error = presentarError(fallo);
        // El cajón sigue abierto con lo escrito. Un 409 de bloqueo optimista se resuelve recargando,
        // así que su aviso lleva «Recargar datos» (Fase D); el resto va sobre el pie.
        if (error.estado === 409) {
          setConflictoEdicion(error.mensaje);
        } else {
          setErrorEdicion({ texto: error.mensaje, variante: varianteDeAviso(error.trato) });
        }
      } finally {
        setProcesando(false);
      }
    },
    [
      operativo,
      catalogos.catalogos?.cantidadPorZona,
      catalogos.catalogos?.tramitePorIdentificador,
      catalogos.catalogos?.tipoControlMultiple,
      catalogos.catalogos?.elegirUnaArea,
      edicionDiferida,
      conLiberacion,
      onGuardado,
      onOperativoAlDia,
    ],
  );

  /**
   * RECARGAR DATOS tras un 409 (Fase D). Vuelve a pedir el operativo y reinicia el cajón con la
   * versión al día —así el siguiente guardado lleva la `version` correcta—, sin cerrarlo.
   */
  const recargarEdicion = useCallback(async () => {
    setProcesando(true);
    try {
      const fresco = await OperativoService.obtener(operativo.id);
      setOperativo(fresco);
      onOperativoAlDia?.(fresco);
      personalOriginalRef.current = fresco.personal;
      setConflictoEdicion(null);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, {
        titulo: "No se pudo recargar el operativo",
        reintentar: () => void recargarEdicion(),
      });
    } finally {
      setProcesando(false);
    }
  }, [operativo.id, onOperativoAlDia]);

  /*
    EL PERSONAL DE LA EDICIÓN PROPIA VA AL BORRADOR: agregar, quitar, reemplazar y cambiar horas o
    trámite se acumulan en `operativo.personal` y se aplican al «Guardar cambios».
  */
  const reemplazarPersona = useCallback((salienteId: number, entrante: PersonaElegible) => {
    setAvisoPersonal(null);
    setOperativo((actual) => ({
      ...actual,
      personal: conPersonaReemplazada(actual.personal, salienteId, entrante),
    }));
  }, []);

  const agregarPersona = useCallback((persona: PersonaElegible) => {
    setAvisoPersonal(null);
    // El turno arranca heredando la ventana del operativo (lo mismo que hace el servidor).
    setOperativo((actual) => ({
      ...actual,
      personal: [
        ...actual.personal,
        {
          funcionarioId: persona.id,
          nombre: nombreDePersona(persona),
          area: persona.area,
          telefono: null,
          // El cargo del Maestro, hasta que el servidor confirme (2026-10-27).
          cargo: persona.cargo?.trim() || null,
          esResponsable: false,
          asignadoPorRol: actual.creadoPorRol,
          horaInicio: actual.horaInicio,
          horaFin: actual.horaFin,
        },
      ],
    }));
  }, []);

  const retirarPersona = useCallback((funcionarioId: number) => {
    setAvisoPersonal(null);
    setOperativo((actual) => ({
      ...actual,
      personal: actual.personal.filter((persona) => persona.funcionarioId !== funcionarioId),
    }));
  }, []);

  /** El trámite de Inspección de una persona (2026-10-07), en el borrador. */
  const cambiarTramiteEnEdicion = useCallback(
    (funcionarioId: number, codigoTramite: string | null) => {
      setAvisoPersonal(null);
      setOperativo((actual) => ({
        ...actual,
        personal: actual.personal.map((persona) =>
          persona.funcionarioId === funcionarioId
            ? {
                ...persona,
                tramiteInspeccion: codigoTramite
                  ? {
                      codigoTramite,
                      nroSitra: null,
                      predio: null,
                      zonal: null,
                      materia: null,
                      tipoTramite: null,
                    }
                  : null,
              }
            : persona,
        ),
      }));
    },
    [],
  );

  /** El turno de una persona, en el borrador. */
  const cambiarHorarioPersona = useCallback(
    (funcionarioId: number, horaInicio: string, horaFin: string) => {
      setAvisoPersonal(null);
      setOperativo((actual) => ({
        ...actual,
        personal: actual.personal.map((persona) =>
          persona.funcionarioId === funcionarioId ? { ...persona, horaInicio, horaFin } : persona,
        ),
      }));
    },
    [],
  );

  /** «Editar patrulla» que solo cambió el personal (2026-10-31): aviso con sus códigos. */
  const alGuardarPatrulla = useCallback(
    async ({ operativo: guardado }: GuardadoDelBorrador) => {
      toast.exito(
        textoPatrullaActualizada(guardado.identificadoresDelRegistro ?? [guardado.identificador]),
      );
      await onGuardado(guardado);
    },
    [onGuardado],
  );

  const alElegirZonales = (zonalesIds: number[]) => {
    void catalogos.cargarPuntosDeZonales(zonalesIds);
  };

  return (
    <>
      {editandoPatrulla ? (
        /*
          EDITAR PATRULLA (2026-10-31): el cajón estándar con el personal en borrador; se guarda junto
          con los datos comunes.
        */
        <CajonEditarPatrulla
          operativo={operativo}
          grupo={grupo}
          roles={user?.rolCodes ?? []}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalesElegidas={alElegirZonales}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          bloqueado={bloqueado}
          avisoContexto={avisoContexto}
          errorServidor={errorEdicion}
          conLiberacion={conLiberacion}
          onGuardarGenerales={guardarEdicion}
          onPersonalGuardado={(guardado) => void alGuardarPatrulla(guardado)}
          onCerrar={onClose}
          guardando={procesando}
        />
      ) : (
        <DrawerOperativo
          modo="editar"
          personalPendiente={personalSucio}
          horarioCambiado={
            edicionDiferida && cambioDeHorario(operativo.personal, personalOriginalRef.current)
          }
          mensajeDescarte={
            edicionDiferida
              ? undefined
              : "Se perderán los cambios en punto de encuentro, zonales, instituciones, tipo de control y las observaciones nuevas. El personal ya quedó guardado."
          }
          onCerrar={onClose}
          // Registro por zonas (2026-10-28): se edita el registro completo, con todas sus zonas.
          grupo={grupo as Operativo[]}
          errorServidor={errorEdicion}
          avisoContexto={
            <>
              {/*
                LA VENTANA O EL CUADRO SE CERRARON CON EL CAJÓN ABIERTO: el aviso dice por qué
                «Guardar cambios» quedó apagado (RN-56/RN-58), donde se está mirando.
              */}
              {avisoContexto}
              {/*
                CONFLICTO 409 (bloqueo optimista): otro guardó el operativo entre que se abrió el cajón
                y se pulsó «Guardar». El mensaje va tal cual (regla 7) y «Recargar datos» trae la
                versión al día SIN cerrar el cajón.
              */}
              {conflictoEdicion && (
                <Alert
                  variante="error"
                  accion={
                    <Button
                      variante="outline"
                      tamano="sm"
                      icono="actualizar"
                      deshabilitado={procesando}
                      onClick={() => void recargarEdicion()}
                    >
                      Recargar datos
                    </Button>
                  }
                >
                  {conflictoEdicion}
                </Alert>
              )}
            </>
          }
          operativo={operativo}
          catalogos={catalogos.catalogos}
          puntos={catalogos.puntos}
          cargandoPuntos={catalogos.cargandoPuntos}
          onZonalesElegidas={alElegirZonales}
          candidatos={candidatos}
          cargandoPersonal={cargandoPersonal}
          onAgregarPersona={agregarPersona}
          onRetirarPersona={retirarPersona}
          onReemplazarPersona={reemplazarPersona}
          // El turno de un asignado, en el borrador: se aplica al «Guardar cambios».
          onCambiarHorarioPersona={cambiarHorarioPersona}
          // TRÁMITE DE INSPECCIÓN (2026-10-07): solo en la edición diferida.
          onCambiarTramitePersona={edicionDiferida ? cambiarTramiteEnEdicion : undefined}
          avisoPersonal={avisoPersonal}
          idPersonaRechazada={idPersonaRechazada}
          bloqueado={bloqueado}
          // El lote del 8 (registro por zonas, copias): su personal no se toca al editar.
          personalBloqueado={operativo.esLote}
          guardando={procesando}
          onGuardar={guardarEdicion}
        />
      )}
      {/* Transporte requerido (2026-10-07): liberar el transporte al cambiar el tipo. */}
      {modalLiberacion}
    </>
  );
};

/**
 * «Editar operativo». Con `operativo` (y `grupo`) lo abre al instante; con solo el id, lo pide y,
 * si es un registro de varios códigos, pide también sus códigos.
 */
const EditarOperativoDrawer = ({
  operativoId,
  abierto,
  onClose,
  onGuardado,
  operativo: dado,
  grupo: grupoDado,
  bloqueado,
  avisoContexto,
  onOperativoAlDia,
}: EditarOperativoDrawerProps) => {
  const [pedido, setPedido] = useState<{
    id: number;
    operativo: Operativo;
    grupo: Operativo[];
  } | null>(null);

  const necesitaPedir = abierto && !(dado && dado.id === operativoId);

  useEffect(() => {
    if (!necesitaPedir) return undefined;
    let vigente = true;
    void (async () => {
      try {
        const operativo = await OperativoService.obtener(operativoId);
        // Un registro de varios códigos (patrulla, zonas, lote del 8): los del mismo día y
        // formulario, y de ellos los de su `grupoRegistro`.
        let grupo: Operativo[] = [operativo];
        if (operativo.esLote) {
          const respuesta = await OperativoService.consultar({
            fecha: operativo.cuadroFecha,
            formulario: operativo.formulario.codigo,
            tamanio: TAMANIO_GRUPO,
          });
          const delRegistro = respuesta.datos.filter(
            (codigo) => codigo.grupoRegistro === operativo.grupoRegistro,
          );
          if (delRegistro.length > 0) grupo = delRegistro;
        }
        if (vigente) setPedido({ id: operativoId, operativo, grupo });
      } catch (fallo: unknown) {
        if (!vigente) return;
        void mensaje.errorDe(fallo, { titulo: "No se pudo abrir el operativo" });
        onClose();
      }
    })();
    return () => {
      vigente = false;
    };
  }, [necesitaPedir, operativoId, onClose]);

  const operativo = dado && dado.id === operativoId ? dado : pedido?.id === operativoId ? pedido.operativo : null;
  const grupo = useMemo<readonly Operativo[]>(
    () =>
      grupoDado ??
      (pedido?.id === operativoId ? pedido.grupo : operativo ? [operativo] : []),
    [grupoDado, pedido, operativoId, operativo],
  );

  if (!abierto || !operativo) return null;

  return (
    <CajonEdicion
      key={operativo.id}
      inicial={operativo}
      grupo={grupo}
      bloqueado={bloqueado ?? operativo.admiteEdicion === false}
      avisoContexto={avisoContexto}
      onClose={onClose}
      onGuardado={onGuardado}
      onOperativoAlDia={onOperativoAlDia}
    />
  );
};

export default EditarOperativoDrawer;
