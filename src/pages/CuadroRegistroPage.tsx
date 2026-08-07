/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: CuadroRegistroPage.tsx
 * Responsabilidad: Pantalla P-01. Registrar un operativo y ver el resultado inmediato.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TRES COSAS PUEDEN BLOQUEAR LA CAPTURA, Y CADA UNA SE EXPLICA DISTINTO:
 *
 *   · **No hay jornada abierta.** No es un error: nadie ha abierto el cuadro del día.
 *     Aviso informativo, no rojo.
 *   · **La ventana de carga venció** (RN-56). Aviso con la hora, y los campos
 *     deshabilitados: es el caso 9 del plan.
 *   · **El cuadro está cerrado** (RN-58). Lo dice el propio cuadro en `admiteEscritura`.
 *
 * Ninguno se descubre al guardar. Capturar un operativo completo para recibir un `423`
 * es exactamente lo que hace que la gente vuelva al WhatsApp.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * LO CAPTURADO NUNCA SE PIERDE. Un `409` de las reglas de descanso muestra el motivo del
 * servidor y deja el formulario intacto: la persona rechazada no entra, y todo lo demás
 * sigue escrito.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormikHelpers } from "formik";

import CamposCalculados from "../components/cuadro/CamposCalculados.tsx";
import FormularioOperativo from "../components/cuadro/FormularioOperativo.tsx";
import SelectorFormulario from "../components/cuadro/SelectorFormulario.tsx";
import {
  OPCION_ADICIONALES,
  type ValoresOperativo,
} from "../utils/valoresOperativo.util.ts";
import type { PersonaAgregada } from "../components/cuadro/SelectorPersonal.tsx";
import TablaOperativos from "../components/cuadro/TablaOperativos.tsx";
import ModalExito from "../components/common/ModalExito.tsx";
import { useCatalogosFormulario } from "../hooks/useCatalogosFormulario.ts";
import { useCuadroDiario } from "../hooks/useCuadroDiario.ts";
import { useFormulariosPermitidos } from "../hooks/useFormulariosPermitidos.ts";
import { useVentanaCarga } from "../hooks/useVentanaCarga.ts";
import type { Operativo } from "../interfaces/Operativo.ts";
import {
  nombreDePersona,
  type PersonaElegible,
} from "../interfaces/Personal.ts";
import { OperativoService } from "../services/operativo.service.ts";
import { PersonalService } from "../services/personal.service.ts";
import { claseDeAviso, presentarError } from "../utils/errorApi.util.ts";
import { DatetimeUtil } from "../utils/datetime.util.ts";

const CuadroRegistroPage = () => {
  /**
   * La jornada que se registra es **la de hoy**, en hora local.
   *
   * `DatetimeUtil.formatDate` usa `date-fns`, que formatea en el huso del navegador. Con
   * `toISOString()` la fecha se desplazaría al día siguiente a partir de las 19H00 en
   * Quito, y el operativo entraría en el cuadro equivocado.
   */
  const fecha = useMemo(() => DatetimeUtil.formatDate(new Date()), []);

  const { cuadro, cargando: cargandoCuadro, puedeEscribir, sinJornada } =
    useCuadroDiario(fecha);
  const ventana = useVentanaCarga();
  const { formularios, cargando: cargandoFormularios } =
    useFormulariosPermitidos();

  const [codigoElegido, setCodigoElegido] = useState<string | null>(null);
  const catalogos = useCatalogosFormulario(codigoElegido);

  const [candidatos, setCandidatos] = useState<PersonaElegible[]>([]);
  const [cargandoPersonal, setCargandoPersonal] = useState(false);
  const [personalAgregado, setPersonalAgregado] = useState<PersonaAgregada[]>(
    [],
  );
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);

  const [registrados, setRegistrados] = useState<Operativo[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [avisoGeneral, setAvisoGeneral] = useState<{
    texto: string;
    clase: string;
  } | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const formularioElegido = useMemo(
    () => formularios.find((formulario) => formulario.codigo === codigoElegido),
    [formularios, codigoElegido],
  );

  /** El primero propio se elige solo: ahorra un clic en el noventa por ciento de los días. */
  useEffect(() => {
    if (codigoElegido || formularios.length === 0) return;

    const primero = formularios.find(
      (formulario) => formulario.acceso === "ESCRITURA",
    );
    if (primero) setCodigoElegido(primero.codigo);
  }, [formularios, codigoElegido]);

  /** El personal elegible depende del formulario y de la fecha. */
  useEffect(() => {
    if (!codigoElegido) {
      setCandidatos([]);
      return;
    }

    let vigente = true;
    setCargandoPersonal(true);

    PersonalService.consultarElegibles({ formulario: codigoElegido, inicio: fecha })
      .then((personas) => {
        if (vigente) setCandidatos(personas);
      })
      .catch((fallo: unknown) => {
        if (vigente) setCandidatos([]);
        if (vigente) {
          const error = presentarError(fallo);
          setAvisoGeneral({
            texto: error.mensaje,
            clase: claseDeAviso(error.trato),
          });
        }
      })
      .finally(() => {
        if (vigente) setCargandoPersonal(false);
      });

    return () => {
      vigente = false;
    };
  }, [codigoElegido, fecha]);

  const bloqueado =
    !puedeEscribir || !ventana.puedeEscribir || cargandoCuadro || sinJornada;

  const agregarPersona = useCallback((persona: PersonaElegible) => {
    setAvisoPersonal(null);
    setPersonalAgregado((actuales) => [
      ...actuales,
      {
        funcionarioId: persona.id,
        nombre: nombreDePersona(persona),
        // El teléfono lo resuelve el servidor al asignar (RN-34): aquí todavía no se
        // conoce, y **no se inventa**.
        telefono: null,
      },
    ]);
  }, []);

  const retirarPersona = useCallback((funcionarioId: number) => {
    setPersonalAgregado((actuales) =>
      actuales.filter((persona) => persona.funcionarioId !== funcionarioId),
    );
  }, []);

  const registrar = useCallback(
    async (
      valores: ValoresOperativo,
      ayudas: FormikHelpers<ValoresOperativo>,
    ) => {
      setGuardando(true);
      setAvisoGeneral(null);
      setAvisoPersonal(null);

      try {
        const operativo = await OperativoService.registrar({
          cuadroFecha: fecha,
          formularioCodigo: valores.formularioCodigo,
          horaInicio: valores.horaInicio,
          horaFin: valores.horaFin,
          zonalesIds: valores.zonalId === "" ? [] : [valores.zonalId],
          puntoEncuentroId:
            valores.punto === OPCION_ADICIONALES
              ? undefined
              : Number(valores.punto),
          puntoLibre:
            valores.punto === OPCION_ADICIONALES
              ? valores.puntoLibre
              : undefined,
          tipoControlId:
            valores.tipoControl === OPCION_ADICIONALES
              ? undefined
              : Number(valores.tipoControl),
          tipoLibre:
            valores.tipoControl === OPCION_ADICIONALES
              ? valores.tipoLibre
              : undefined,
          institucionesIds: valores.institucionesIds,
          observaciones: valores.observaciones || undefined,
        });

        // El personal se asigna después: cada persona tiene su propio veredicto, y una
        // rechazada no debe impedir que entren las demás.
        let ultimo = operativo;
        for (const persona of personalAgregado) {
          try {
            // `personalAgregado` son `PersonaAgregada`, que ya guardan el identificador
            // resuelto: no son los candidatos del servidor.
            ultimo = await OperativoService.asignarPersonal(operativo.id, {
              funcionarioId: persona.funcionarioId,
            });
          } catch (fallo: unknown) {
            const error = presentarError(fallo);
            setAvisoPersonal(error.mensaje);
          }
        }

        setRegistrados((actuales) => [ultimo, ...actuales]);
        setExito(`Operativo ${ultimo.identificador} registrado.`);

        // Se limpia todo **salvo el formulario elegido**: quien registra suele encadenar
        // varios del mismo. Volver a elegirlo cada vez cuesta un clic por operativo.
        ayudas.resetForm();
        setPersonalAgregado([]);
        catalogos.limpiarPuntos();
      } catch (fallo: unknown) {
        const error = presentarError(fallo);
        setAvisoGeneral({
          texto: error.mensaje,
          clase: claseDeAviso(error.trato),
        });
        // `conservaCaptura` es cierto en todos los casos: no se limpia nada.
      } finally {
        setGuardando(false);
      }
    },
    [fecha, personalAgregado, catalogos],
  );

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">Registro de operativo</h1>
        <CamposCalculados
          cuadro={cuadro}
          cargando={cargandoCuadro}
        />
      </header>

      {sinJornada && (
        <div className="alert alert-info">
          <span>
            No hay una jornada abierta para el {fecha}. El administrador debe
            abrir el cuadro del día antes de registrar operativos.
          </span>
        </div>
      )}

      {/* Caso 9 del plan: la ventana cerrada se avisa ANTES de capturar, con su hora. */}
      {!ventana.cargando && !ventana.puedeEscribir && (
        <div className="alert alert-info">
          <span>
            {ventana.mensaje}
            {ventana.horaCierre && ` Su ventana cierra a las ${ventana.horaCierre}.`}
          </span>
        </div>
      )}

      {cuadro && !cuadro.admiteEscritura && (
        <div className="alert alert-warning">
          <span>
            El cuadro del {cuadro.fecha} fue cerrado por la Dirección y no admite
            modificaciones.
          </span>
        </div>
      )}

      {avisoGeneral && (
        <div
          className={`alert ${avisoGeneral.clase}`}
          role="alert"
        >
          <span>{avisoGeneral.texto}</span>
        </div>
      )}

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <h2 className="card-title text-base">Formulario</h2>

          {cargandoFormularios ? (
            <span className="badge badge-ghost badge-sm">
              Cargando formularios…
            </span>
          ) : (
            <SelectorFormulario
              formularios={formularios}
              seleccionado={codigoElegido}
              onSeleccionar={setCodigoElegido}
              deshabilitado={bloqueado}
            />
          )}

          {formularioElegido && (
            <>
              {/* Caso 2 del plan: la barra toma el color que entrega el servidor. */}
              <div
                aria-hidden="true"
                className="h-1.5 w-full rounded"
                style={{ backgroundColor: formularioElegido.colorFondo }}
              />

              {/* Caso 6 del plan: el aviso del condicionante nocturno. */}
              {formularioElegido.condicionanteNocturno && (
                <p className="text-xs text-gray-500">
                  Este formulario exige conductor obligatorio si el horario entra
                  en la franja nocturna. La DAF lo asignará antes del cierre.
                </p>
              )}

              <FormularioOperativo
                formularioCodigo={formularioElegido.codigo}
                catalogos={catalogos.catalogos}
                puntos={catalogos.puntos}
                cargandoPuntos={catalogos.cargandoPuntos}
                onZonalElegida={(zonalId) => {
                  if (zonalId === null) {
                    catalogos.limpiarPuntos();
                    return;
                  }
                  void catalogos.cargarPuntosDeZonal(zonalId);
                }}
                candidatos={candidatos}
                cargandoPersonal={cargandoPersonal}
                personalAgregado={personalAgregado}
                onAgregarPersona={agregarPersona}
                onRetirarPersona={retirarPersona}
                avisoPersonal={avisoPersonal}
                bloqueado={bloqueado}
                guardando={guardando}
                onGuardar={registrar}
              />
            </>
          )}
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="card-title text-base">Registrados en esta sesión</h2>
          <TablaOperativos operativos={registrados} />
        </div>
      </div>

      {exito && (
        <ModalExito
          abierto
          mensaje={exito}
          onClose={() => setExito(null)}
        />
      )}
    </section>
  );
};

export default CuadroRegistroPage;
