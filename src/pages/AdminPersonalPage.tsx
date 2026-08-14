/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: AdminPersonalPage.tsx
 * Responsabilidad: Pantalla P-07. Mantener el maestro de personal y sus ausencias.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA ÚNICA PANTALLA QUE MUESTRA CÉDULAS Y TELÉFONOS.
 *
 * `FuncionarioResponseDto` es el único contrato del sistema que los devuelve, y su
 * controlador lleva `@Roles(ADMINISTRADOR)`. El resto del módulo trabaja con nombre y
 * área: `PersonaElegibleResponseDto` **no tiene** teléfono, y esa ausencia es lo que
 * impide que se filtre por descuido en una pantalla nueva (RN-34).
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * DAR DE BAJA NO BORRA, Y LA CONFIRMACIÓN LO DICE CON NÚMEROS. El histórico de quién
 * salió en cada operativo depende de la ficha, y la rotación del personal es mensual:
 * quien sale hoy puede reingresar el mes que viene con su historial intacto. La respuesta
 * del servidor trae cuántos operativos conserva, y se muestra.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import ModalConfirmacion from "../components/common/ModalConfirmacion.tsx";
import ModalExito from "../components/common/ModalExito.tsx";
import ModalFuncionario from "../components/personal/ModalFuncionario.tsx";
import PanelAusencias from "../components/personal/PanelAusencias.tsx";
import Paginacion from "../components/common/Paginacion.tsx";
import TablaPersonal from "../components/personal/TablaPersonal.tsx";
import type { AreaPersonal } from "../interfaces/Formulario.ts";
import type {
  CrearFuncionario,
  Disponibilidad,
  EstadoDisponibilidad,
  Funcionario,
  TipoContrato,
} from "../interfaces/Personal.ts";
import { PersonalService } from "../services/personal.service.ts";
import { claseDeAviso, presentarError } from "../utils/errorApi.util.ts";
import { DatetimeUtil } from "../utils/datetime.util.ts";
import { paginar } from "../utils/listadoOperativos.util.ts";
import {
  NOMBRE_AREA,
  NOMBRE_CONTRATO,
  filtrarPersonal,
  hayFiltrosDePersonal,
  nombreCompleto,
  type FiltrosPersonal,
} from "../utils/personal.util.ts";

type ValoresFuncionario = CrearFuncionario & { telefono: string; cargo: string };

const AdminPersonalPage = () => {
  const hoy = useMemo(() => DatetimeUtil.formatDate(new Date()), []);

  const [personal, setPersonal] = useState<Funcionario[]>([]);
  const [cargando, setCargando] = useState(true);

  /** Ausencias por funcionario. La clave presente significa «ya consultado». */
  const [ausencias, setAusencias] = useState<Record<number, Disponibilidad[]>>(
    {},
  );

  const [filtros, setFiltros] = useState<FiltrosPersonal>({});
  const [pagina, setPagina] = useState(0);
  const [tamanio, setTamanio] = useState(10);

  const [editando, setEditando] = useState<Funcionario | null>(null);
  const [creando, setCreando] = useState(false);
  const [enAusencias, setEnAusencias] = useState<Funcionario | null>(null);
  const [porDarDeBaja, setPorDarDeBaja] = useState<Funcionario | null>(null);
  const [procesando, setProcesando] = useState(false);

  const [avisoFicha, setAvisoFicha] = useState<string | null>(null);
  const [avisoAusencia, setAvisoAusencia] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; clase: string } | null>(
    null,
  );
  const [exito, setExito] = useState<string | null>(null);

  /** Siempre con inactivos: el caso 4 pide mostrarlos atenuados, no esconderlos. */
  const cargar = useCallback(async () => {
    setCargando(true);

    try {
      setPersonal(await PersonalService.listar(true));
      setAviso(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setPersonal([]);
      setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const coincidentes = useMemo(
    () => filtrarPersonal(personal, filtros),
    [personal, filtros],
  );

  const pagina0 = useMemo(
    () => paginar(coincidentes, pagina, tamanio),
    [coincidentes, pagina, tamanio],
  );

  useEffect(() => {
    if (pagina0.pagina !== pagina) setPagina(pagina0.pagina);
  }, [pagina0.pagina, pagina]);

  /**
   * Ausencias de las fichas que están a la vista, y solo de esas.
   *
   * El contrato entrega los periodos **por funcionario**: no hay endpoint que devuelva
   * las de la institución. Pedirlas para las cincuenta y dos fichas del maestro sería
   * cincuenta y dos peticiones para pintar diez distintivos. Se piden las de la página
   * actual y se recuerdan, así que paginar hacia atrás no vuelve a preguntar. Ver PV-35.
   */
  const visibles = pagina0.filas;

  useEffect(() => {
    const pendientes = visibles.filter(
      (funcionario) => !(funcionario.id in ausencias),
    );
    if (pendientes.length === 0) return;

    let vigente = true;

    void Promise.all(
      pendientes.map(async (funcionario) => {
        try {
          return [
            funcionario.id,
            await PersonalService.listarAusencias(funcionario.id),
          ] as const;
        } catch {
          // Un fallo aquí no puede tumbar el maestro: la fila queda sin distintivo de
          // situación, que es menos malo que una pantalla en blanco.
          return [funcionario.id, [] as Disponibilidad[]] as const;
        }
      }),
    ).then((resultados) => {
      if (!vigente) return;
      setAusencias((actuales) => ({
        ...actuales,
        ...Object.fromEntries(resultados),
      }));
    });

    return () => {
      vigente = false;
    };
  }, [visibles, ausencias]);

  const refrescarAusencias = useCallback(async (funcionarioId: number) => {
    const suyas = await PersonalService.listarAusencias(funcionarioId);
    setAusencias((actuales) => ({ ...actuales, [funcionarioId]: suyas }));
    return suyas;
  }, []);

  const guardarFicha = useCallback(
    async (valores: ValoresFuncionario) => {
      setProcesando(true);
      setAvisoFicha(null);

      try {
        if (editando) {
          await PersonalService.actualizar(editando.id, {
            apellidos: valores.apellidos,
            nombres: valores.nombres,
            telefono: valores.telefono || undefined,
            cargo: valores.cargo || undefined,
            area: valores.area,
            tipoContrato: valores.tipoContrato,
            direccion: valores.direccion,
          });
          setExito(`Ficha de ${valores.apellidos} ${valores.nombres} actualizada.`);
        } else {
          await PersonalService.crear({
            cedula: valores.cedula,
            apellidos: valores.apellidos,
            nombres: valores.nombres,
            telefono: valores.telefono || undefined,
            cargo: valores.cargo || undefined,
            area: valores.area,
            tipoContrato: valores.tipoContrato,
            direccion: valores.direccion,
          });
          setExito(
            `${valores.apellidos} ${valores.nombres} se agregó al maestro. Ya se ofrece en los desplegables de personal.`,
          );
        }

        setEditando(null);
        setCreando(false);
        await cargar();
      } catch (fallo: unknown) {
        // El mensaje del servidor nombra a quién pertenece la cédula repetida, o qué
        // tiene de malo el dato. Se muestra tal cual, dentro del modal, sin perder lo
        // capturado.
        setAvisoFicha(presentarError(fallo).mensaje);
      } finally {
        setProcesando(false);
      }
    },
    [editando, cargar],
  );

  const registrarAusencia = useCallback(
    async (valores: {
      estado: EstadoDisponibilidad;
      desde: string;
      hasta: string;
      motivo: string;
    }) => {
      if (!enAusencias) return;

      setProcesando(true);
      setAvisoAusencia(null);

      try {
        await PersonalService.registrarAusencia(enAusencias.id, {
          estado: valores.estado,
          desde: valores.desde,
          hasta: valores.hasta,
          motivo: valores.motivo || undefined,
        });
        await refrescarAusencias(enAusencias.id);
        setExito(
          `Ausencia registrada. ${nombreCompleto(enAusencias)} deja de ofrecerse del ${valores.desde} al ${valores.hasta}.`,
        );
      } catch (fallo: unknown) {
        // INV-14: el solape lo detecta el servidor, que conoce los demás periodos.
        setAvisoAusencia(presentarError(fallo).mensaje);
      } finally {
        setProcesando(false);
      }
    },
    [enAusencias, refrescarAusencias],
  );

  const retirarAusencia = useCallback(
    async (periodoId: number) => {
      if (!enAusencias) return;

      setProcesando(true);
      setAvisoAusencia(null);

      try {
        await PersonalService.retirarAusencia(enAusencias.id, periodoId);
        await refrescarAusencias(enAusencias.id);
      } catch (fallo: unknown) {
        setAvisoAusencia(presentarError(fallo).mensaje);
      } finally {
        setProcesando(false);
      }
    },
    [enAusencias, refrescarAusencias],
  );

  const darDeBaja = useCallback(async () => {
    if (!porDarDeBaja) return;

    setProcesando(true);
    setAviso(null);

    try {
      const baja = await PersonalService.desactivar(porDarDeBaja.id);
      setPorDarDeBaja(null);
      // El servidor redacta cuántos operativos conserva la ficha. Se muestra tal cual.
      setExito(baja.mensaje);
      await cargar();
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setPorDarDeBaja(null);
      setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
    } finally {
      setProcesando(false);
    }
  }, [porDarDeBaja, cargar]);

  const filtrando = hayFiltrosDePersonal(filtros);

  return (
    <section className="app-page-shell">
      <header className="flex flex-col gap-1">
        <p className="page-heading-kicker text-sm font-semibold uppercase tracking-[0.18em]">
          Administración
        </p>
        <h1 className="page-heading-title text-2xl font-semibold">
          Personal y disponibilidad
        </h1>
        <p className="page-heading-subtitle text-sm">
          Maestro de funcionarios de la AMC. Es la única pantalla que muestra
          cédulas y teléfonos.
        </p>
      </header>

      {aviso && (
        <div
          className={`alert ${aviso.clase}`}
          role="alert"
        >
          <span>{aviso.texto}</span>
        </div>
      )}

      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="app-section-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary/95">
            Maestro de personal
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-ghost badge-sm">
              {cargando
                ? "Cargando…"
                : `${coincidentes.length} de ${personal.length} registros`}
            </span>
            <button
              type="button"
              className="btn btn-sm app-modules-panel-action"
              onClick={() => {
                setCreando(true);
                setEditando(null);
                setAvisoFicha(null);
              }}
            >
              Nuevo funcionario
            </button>
          </div>
        </div>

        <div className="app-data-panel-body flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              className="input input-bordered input-sm w-full sm:max-w-xs"
              placeholder="Buscar por cédula, nombre o cargo…"
              aria-label="Buscar en el maestro"
              value={filtros.busqueda ?? ""}
              onChange={(evento) => {
                setFiltros((actuales) => ({
                  ...actuales,
                  busqueda: evento.target.value,
                }));
                setPagina(0);
              }}
            />

            <select
              className="select select-bordered select-sm"
              aria-label="Filtrar por área"
              value={filtros.area ?? ""}
              onChange={(evento) => {
                setFiltros((actuales) => ({
                  ...actuales,
                  area: evento.target.value as AreaPersonal | "",
                }));
                setPagina(0);
              }}
            >
              <option value="">Todas las áreas</option>
              {Object.entries(NOMBRE_AREA).map(([valor, nombre]) => (
                <option
                  key={valor}
                  value={valor}
                >
                  {nombre}
                </option>
              ))}
            </select>

            <select
              className="select select-bordered select-sm"
              aria-label="Filtrar por contrato"
              value={filtros.contrato ?? ""}
              onChange={(evento) => {
                setFiltros((actuales) => ({
                  ...actuales,
                  contrato: evento.target.value as TipoContrato | "",
                }));
                setPagina(0);
              }}
            >
              <option value="">Todo contrato</option>
              {Object.entries(NOMBRE_CONTRATO).map(([valor, nombre]) => (
                <option
                  key={valor}
                  value={valor}
                >
                  {nombre}
                </option>
              ))}
            </select>

            <select
              className="select select-bordered select-sm"
              aria-label="Filtrar por estado"
              value={filtros.estado ?? ""}
              onChange={(evento) => {
                setFiltros((actuales) => ({
                  ...actuales,
                  estado: evento.target.value as "" | "activos" | "inactivos",
                }));
                setPagina(0);
              }}
            >
              <option value="">Activos e inactivos</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
            </select>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setFiltros({});
                setPagina(0);
              }}
              disabled={!filtrando}
            >
              Limpiar filtros
            </button>
          </div>

          <TablaPersonal
            personal={visibles}
            ausencias={ausencias}
            hoy={hoy}
            seleccionadoId={enAusencias?.id ?? null}
            onSeleccionar={(funcionario) => {
              setEnAusencias(funcionario);
              setAvisoAusencia(null);
              void refrescarAusencias(funcionario.id);
            }}
            onEditar={(funcionario) => {
              setEditando(funcionario);
              setCreando(false);
              setAvisoFicha(null);
            }}
            onDarDeBaja={setPorDarDeBaja}
            mensajeVacio={
              cargando
                ? "Cargando el maestro…"
                : filtrando
                  ? "Ningún funcionario coincide con el filtro."
                  : "El maestro está vacío. Registre el primer funcionario."
            }
          />

          {coincidentes.length > 0 && (
            <Paginacion
              page={pagina0.pagina}
              pageSize={tamanio}
              total={pagina0.total}
              onPage={setPagina}
              onPageSize={setTamanio}
              etiqueta="funcionarios"
            />
          )}
        </div>
      </div>

      {enAusencias && (
        <PanelAusencias
          funcionario={enAusencias}
          ausencias={ausencias[enAusencias.id] ?? []}
          cargando={!(enAusencias.id in ausencias)}
          guardando={procesando}
          hoy={hoy}
          aviso={avisoAusencia}
          onRegistrar={(valores) => void registrarAusencia(valores)}
          onRetirar={(periodoId) => void retirarAusencia(periodoId)}
          onCerrar={() => setEnAusencias(null)}
        />
      )}

      <ModalFuncionario
        abierto={creando || editando !== null}
        funcionario={editando}
        guardando={procesando}
        aviso={avisoFicha}
        onGuardar={(valores) => void guardarFicha(valores)}
        onCancelar={() => {
          setCreando(false);
          setEditando(null);
          setAvisoFicha(null);
        }}
      />

      {/* Caso 5: la confirmación advierte que la baja es lógica. */}
      <ModalConfirmacion
        abierto={porDarDeBaja !== null}
        titulo="¿Dar de baja a este funcionario?"
        mensaje={
          porDarDeBaja
            ? `${nombreCompleto(porDarDeBaja)} dejará de ofrecerse en los desplegables de personal. La ficha NO se borra: el histórico de los operativos en que participó depende de ella, y si reingresa se reactiva con su historial intacto.`
            : ""
        }
        textoSi="Sí, dar de baja"
        textoNo="Cancelar"
        procesando={procesando}
        onConfirmar={() => void darDeBaja()}
        onCancelar={() => setPorDarDeBaja(null)}
      />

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

export default AdminPersonalPage;
