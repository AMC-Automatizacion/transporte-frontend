/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Alta desde el directorio de Auth central
 * Archivo: DrawerFlujoAlta.tsx
 * Responsabilidad: Componer el cajón del alta con sus DOS pasos —buscar persona y completar ficha—.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-30
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ETAPA 3 · LOS DOS PASOS VIVEN AQUÍ. El BORRADOR vive en el estado de este componente y se pasa
 * como `initialValues` de Formik: al «← Atrás» / «Cambiar» no se pierde lo escrito, y al elegir
 * OTRA persona se reemplaza SOLO la identidad (cédula/apellidos/nombres/correo institucional)
 * conservando el resto.
 *
 * ETAPA 4 · TAMBIÉN LA EDICIÓN. Con `edicion`, el cajón abre directo en la ficha (sin stepper ni
 * paso 1), con la cédula en solo lectura y el pie reducido a Cancelar / Guardar cambios.
 *
 * REDISEÑO DEL 2026-10-08:
 *   · Título «Nuevo funcionario» con un subtítulo por paso; «Editar funcionario» en la edición.
 *   · Doble clic en una persona del paso 1 avanza al paso 2. La búsqueda se conserva al volver.
 *   · Los errores aparecen SOLO tras intentar guardar (`validateOnChange/Blur` se encienden con el
 *     primer intento). El pie resume: «N campos obligatorios» (ámbar) → «Falta: …» (rojo, tras
 *     intentar) → «Listo para guardar» (verde). Regla 6: el resumen es texto, el color acompaña.
 *   · El alta lleva `origen` («AUTH» | «MANUAL»): con AUTH el servidor toma el correo institucional
 *     de Auth central por la cédula.
 *   · Cerrar con cambios (✕, Cancelar, Escape o el velo) pide «¿Descartar los cambios?».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useRef, useState, type FC } from "react";
import {
  Form,
  Formik,
  useFormikContext,
  type FormikHelpers,
  type FormikProps,
} from "formik";

import DrawerLateral from "../common/DrawerLateral.tsx";
import ModalConfirmacion from "../common/ModalConfirmacion.tsx";
import Stepper from "../common/Stepper.tsx";
import PasoBuscarPersona from "./PasoBuscarPersona.tsx";
import PasoFichaFuncionario, {
  type ResumenAuth,
  type ValoresFichaAlta,
} from "./PasoFichaFuncionario.tsx";
import EnfocarPrimerError from "../forms/EnfocarPrimerError.tsx";
import { esquemaFuncionario } from "../../config/validationSchemas.ts";
import type { AreaPersonal, Zonal } from "../../interfaces/Formulario.ts";
import { partirNombre, type FilaDirectorio } from "../../interfaces/DirectorioAuth.ts";
import type { PropositoDirectorio } from "./propositoDirectorio.ts";

/**
 * Lo que la página devuelve tras intentar guardar: éxito con el nombre, o el fallo enrutado. Con
 * `ofrecerManual`, el aviso lleva la salida «Registro manual» (Auth no tiene a la persona o no
 * responde: 422 / 503).
 */
export type ResultadoGuardado =
  | { ok: true; nombre: string }
  | {
      ok: false;
      errorCedula?: string;
      aviso?: string;
      ofrecerManual?: boolean;
    };

/** De dónde sale la persona del alta. La edición no lo usa. */
export type OrigenAlta = "AUTH" | "MANUAL";

type DrawerFlujoAltaProps = {
  abierto: boolean;
  proposito: PropositoDirectorio;
  filas: FilaDirectorio[];
  disponible: boolean;
  motivo: string | null;
  cargando: boolean;
  onActualizar: () => void;
  onCerrar: () => void;
  /** Áreas y zonales para el paso 2. */
  areasQueGestiona: AreaPersonal[];
  zonales: Zonal[];
  /** Crea o actualiza la ficha; devuelve el resultado enrutado (éxito, error de cédula o aviso). */
  onGuardar: (
    valores: ValoresFichaAlta,
    opciones: { crearOtro: boolean; origen: OrigenAlta },
  ) => Promise<ResultadoGuardado>;
  /** EDICIÓN: abre directo en la ficha, sin stepper ni paso 1, con la cédula en solo lectura. */
  edicion?: boolean;
  valoresEdicion?: ValoresFichaAlta | null;
};

const PASOS = [
  { numero: 1, titulo: "Buscar persona" },
  { numero: 2, titulo: "Completar ficha" },
];

const FICHA_VACIA: ValoresFichaAlta = {
  cedula: "",
  apellidos: "",
  nombres: "",
  telefono: "",
  correoInstitucional: "",
  correoPersonal: "",
  cargo: "",
  area: "",
  tipoContrato: "",
  zonalId: "",
};

const ID_FORM = "form-ficha-cajon";

/** Nombre visible de cada campo, para «Falta: …» del pie. */
const NOMBRE_CAMPO: Partial<Record<keyof ValoresFichaAlta, string>> = {
  cedula: "Cédula",
  apellidos: "Apellidos",
  nombres: "Nombres",
  tipoContrato: "Contrato",
  area: "Área",
  telefono: "Teléfono",
  correoPersonal: "Correo personal",
  correoInstitucional: "Correo institucional",
  cargo: "Cargo",
};

/** Estado del formulario que el pie (fuera de Formik) necesita para su resumen. */
type EstadoFicha = {
  /** Obligatorios aún vacíos (antes de intentar). */
  obligatoriosVacios: number;
  /** Campos con error, en el orden del formulario (tras intentar). */
  conError: string[];
  intentado: boolean;
  sucio: boolean;
};

const ESTADO_INICIAL: EstadoFicha = {
  obligatoriosVacios: 0,
  conError: [],
  intentado: false,
  sucio: false,
};

/** Informa al cajón del estado vivo de Formik, para el resumen del pie y el descarte. */
const ReporteEstado: FC<{
  obligatorios: (keyof ValoresFichaAlta)[];
  onEstado: (estado: EstadoFicha) => void;
}> = ({ obligatorios, onEstado }) => {
  const { values, errors, submitCount, dirty } =
    useFormikContext<ValoresFichaAlta>();
  const vacios = obligatorios.filter((campo) => !String(values[campo]).trim())
    .length;
  const conError = (Object.keys(NOMBRE_CAMPO) as (keyof ValoresFichaAlta)[])
    .filter((campo) => errors[campo])
    .map((campo) => NOMBRE_CAMPO[campo] as string);
  const clave = `${vacios}|${conError.join(",")}|${submitCount}|${dirty}`;

  useEffect(() => {
    onEstado({
      obligatoriosVacios: vacios,
      conError,
      intentado: submitCount > 0,
      sucio: dirty,
    });
    // `clave` resume todo lo que cambia el resumen: evita re-avisar en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return null;
};

const DrawerFlujoAlta: FC<DrawerFlujoAltaProps> = ({
  abierto,
  proposito,
  filas,
  disponible,
  motivo,
  cargando,
  onActualizar,
  onCerrar,
  areasQueGestiona,
  zonales,
  onGuardar,
  edicion = false,
  valoresEdicion = null,
}) => {
  const [paso, setPaso] = useState<1 | 2>(1);
  const [elegidaId, setElegidaId] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [modo, setModo] = useState<"auth" | "manual">("auth");
  const [resumen, setResumen] = useState<ResumenAuth | null>(null);
  const [valoresFicha, setValoresFicha] = useState<ValoresFichaAlta>(FICHA_VACIA);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; manual: boolean } | null>(
    null,
  );
  const [estado, setEstado] = useState<EstadoFicha>(ESTADO_INICIAL);
  const [confirmandoDescarte, setConfirmandoDescarte] = useState(false);

  // Distingue «Guardar ficha» de «Guardar y crear otro»: los dos disparan el mismo submit.
  const crearOtroRef = useRef(false);
  // Lee los valores vivos de Formik al «← Atrás» sin que el pie —fuera del formulario— dependa de él.
  const formikRef = useRef<FormikProps<ValoresFichaAlta>>(null);

  /** Reemplaza SOLO la identidad sobre el borrador previo. */
  const conIdentidadDe = (
    fila: FilaDirectorio,
    previa: ValoresFichaAlta,
  ): ValoresFichaAlta => {
    const { apellidos, nombres } = partirNombre(fila.nombre);
    return {
      ...previa,
      cedula: fila.cedula,
      apellidos,
      nombres,
      correoInstitucional: fila.correo,
    };
  };

  const reiniciar = () => {
    setPaso(1);
    setElegidaId(null);
    setBusqueda("");
    setModo("auth");
    setResumen(null);
    setValoresFicha(FICHA_VACIA);
    setAviso(null);
    setEstado(ESTADO_INICIAL);
    setConfirmandoDescarte(false);
  };

  const cerrarSinPreguntar = () => {
    reiniciar();
    onCerrar();
  };

  /**
   * Cerrar por ✕, Cancelar, Escape o el velo. Con algo capturado —ficha con cambios, o una
   * persona ya elegida en el paso 1— pregunta antes; si no, cierra.
   */
  const intentarCerrar = () => {
    if (guardando) return;
    // Edición: lo que diga Formik. Alta: ya hay una persona elegida o se está en la ficha.
    const hayCambios = edicion
      ? estado.sucio
      : paso === 2 || elegidaId != null;
    if (hayCambios) setConfirmandoDescarte(true);
    else cerrarSinPreguntar();
  };

  /*
    CIERRE ESTABLE. `usePanelAccesible` vuelve a montar el atrapado de foco cada vez que cambia su
    `onCerrar`, y este cajón se re-renderiza en cada tecla (el resumen del pie): con una función
    nueva por render, el foco saltaba al primer control y lo tecleado caía en otro campo.
  */
  const intentarCerrarRef = useRef(intentarCerrar);
  useEffect(() => {
    intentarCerrarRef.current = intentarCerrar;
  });
  const cerrarEstable = useCallback(() => intentarCerrarRef.current(), []);

  const avanzarCon = (fila: FilaDirectorio) => {
    setModo("auth");
    setResumen({
      nombre: fila.nombre,
      cedula: fila.cedula,
      correoInstitucional: fila.correo,
      dependencia: fila.dependencia,
    });
    setValoresFicha((previa) => conIdentidadDe(fila, previa));
    setAviso(null);
    setEstado(ESTADO_INICIAL);
    setPaso(2);
  };

  const continuar = () => {
    const fila = filas.find((f) => f.authId === elegidaId);
    if (fila) avanzarCon(fila);
  };

  const registroManual = () => {
    setModo("manual");
    setResumen(null);
    setAviso(null);
    setEstado(ESTADO_INICIAL);
    setPaso(2);
  };

  /** Vuelve al paso 1 conservando lo escrito (lo capturado de Formik) y la búsqueda. */
  const volverAlPaso1 = () => {
    const vivos = formikRef.current?.values;
    if (vivos) setValoresFicha(vivos);
    setAviso(null);
    setPaso(1);
  };

  const alGuardar = async (
    valores: ValoresFichaAlta,
    helpers: FormikHelpers<ValoresFichaAlta>,
  ) => {
    const crearOtro = crearOtroRef.current;
    setGuardando(true);
    setAviso(null);

    const resultado = await onGuardar(valores, {
      crearOtro,
      origen: modo === "auth" ? "AUTH" : "MANUAL",
    });

    setGuardando(false);

    if (resultado.ok) {
      if (crearOtro) {
        // «Guardar y crear otro»: la página muestra el aviso; aquí se vuelve al paso 1 sin selección.
        helpers.resetForm({ values: FICHA_VACIA });
        setValoresFicha(FICHA_VACIA);
        setElegidaId(null);
        setModo("auth");
        setResumen(null);
        setEstado(ESTADO_INICIAL);
        setPaso(1);
      } else {
        // La página cierra el cajón, avisa y resalta la fila.
        reiniciar();
        onCerrar();
      }
      return;
    }

    if (resultado.errorCedula) {
      // La cédula es un campo solo en el modo manual; en el de Auth, el 409 va al aviso.
      if (modo === "manual") helpers.setFieldError("cedula", resultado.errorCedula);
      else setAviso({ texto: resultado.errorCedula, manual: false });
    } else if (resultado.aviso) {
      setAviso({ texto: resultado.aviso, manual: Boolean(resultado.ofrecerManual) });
    }
  };

  const obligatorios: (keyof ValoresFichaAlta)[] =
    modo === "manual" && !edicion
      ? ["cedula", "apellidos", "nombres", "tipoContrato", "area"]
      : ["apellidos", "nombres", "tipoContrato", "area"];

  const alEstado = useCallback((nuevo: EstadoFicha) => setEstado(nuevo), []);

  /** El resumen del pie, en palabras (regla 6). */
  const resumenPie = !estado.intentado ? (
    estado.obligatoriosVacios > 0 ? (
      <span className="text-sm text-warning">
        {estado.obligatoriosVacios === 1
          ? "1 campo obligatorio"
          : `${estado.obligatoriosVacios} campos obligatorios`}
      </span>
    ) : (
      <span className="text-sm text-success">Listo para guardar</span>
    )
  ) : estado.conError.length > 0 ? (
    <span
      className="text-sm text-error"
      role="status"
    >
      Falta: {estado.conError.join(", ")}
    </span>
  ) : (
    <span
      className="text-sm text-success"
      role="status"
    >
      Listo para guardar
    </span>
  );

  const textoGuardando = (
    <>
      <span
        className="loading loading-spinner loading-sm"
        aria-hidden="true"
      />
      Guardando…
    </>
  );

  const pie = edicion ? (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="mr-auto">{resumenPie}</span>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={intentarCerrar}
        disabled={guardando}
      >
        Cancelar
      </button>
      <button
        type="submit"
        form={ID_FORM}
        className="btn btn-primary"
        onClick={() => {
          crearOtroRef.current = false;
        }}
        disabled={guardando}
      >
        {guardando ? textoGuardando : "Guardar cambios"}
      </button>
    </div>
  ) : paso === 1 ? (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        className="link link-primary self-center text-sm"
        onClick={registroManual}
      >
        ¿No aparece? Registro manual
      </button>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={intentarCerrar}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={elegidaId == null}
          onClick={continuar}
        >
          Continuar →
        </button>
      </div>
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        className="btn btn-ghost"
        onClick={volverAlPaso1}
        disabled={guardando}
      >
        ← Atrás
      </button>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {resumenPie}
        <button
          type="submit"
          form={ID_FORM}
          className="btn btn-outline btn-primary"
          onClick={() => {
            crearOtroRef.current = true;
          }}
          disabled={guardando}
        >
          Guardar y crear otro
        </button>
        <button
          type="submit"
          form={ID_FORM}
          className="btn btn-primary"
          onClick={() => {
            crearOtroRef.current = false;
          }}
          disabled={guardando}
        >
          {guardando ? textoGuardando : "Guardar ficha"}
        </button>
      </div>
    </div>
  );

  // El formulario de la ficha (paso 2) sirve al ALTA y a la EDICIÓN.
  const formularioFicha = (
    <Formik<ValoresFichaAlta>
      innerRef={formikRef}
      initialValues={edicion ? (valoresEdicion ?? FICHA_VACIA) : valoresFicha}
      enableReinitialize
      validationSchema={esquemaFuncionario}
      // Errores SOLO tras intentar guardar: hasta entonces no se valida al teclear ni al salir.
      validateOnChange={estado.intentado}
      validateOnBlur={estado.intentado}
      onSubmit={alGuardar}
    >
      <Form
        id={ID_FORM}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
        noValidate
      >
        <EnfocarPrimerError />
        <ReporteEstado
          obligatorios={obligatorios}
          onEstado={alEstado}
        />
        {aviso && (
          <div
            className="alert alert-error"
            role="alert"
          >
            <div className="flex flex-col gap-1">
              <span>{aviso.texto}</span>
              {aviso.manual && (
                <button
                  type="button"
                  className="link link-primary self-start text-sm"
                  onClick={registroManual}
                >
                  Registro manual
                </button>
              )}
            </div>
          </div>
        )}
        <PasoFichaFuncionario
          modo={edicion ? "edicion" : modo}
          resumen={edicion ? null : resumen}
          areasQueGestiona={areasQueGestiona}
          zonales={zonales}
          onCambiar={volverAlPaso1}
        />
      </Form>
    </Formik>
  );

  const subtitulo = edicion
    ? undefined
    : paso === 1
      ? "Busque a la persona en Auth central"
      : "Complete los datos del cuadro";

  return (
    <>
      <DrawerLateral
        abierto={abierto}
        titulo={edicion ? "Editar funcionario" : proposito.antetitulo}
        subtitulo={subtitulo}
        onCerrar={guardando ? undefined : cerrarEstable}
        pie={pie}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          {!edicion && (
            <Stepper
              pasos={PASOS}
              actual={paso}
              completados={paso === 2 ? [1] : []}
            />
          )}

          {edicion ? (
            formularioFicha
          ) : paso === 1 ? (
            <PasoBuscarPersona
              proposito={proposito}
              filas={filas}
              disponible={disponible}
              motivo={motivo}
              cargando={cargando}
              onActualizar={onActualizar}
              elegidaId={elegidaId}
              onSeleccionar={(fila) => setElegidaId(fila.authId)}
              onAvanzar={avanzarCon}
              onRegistroManual={registroManual}
              busqueda={busqueda}
              onBuscar={setBusqueda}
            />
          ) : (
            formularioFicha
          )}
        </div>
      </DrawerLateral>

      <ModalConfirmacion
        abierto={confirmandoDescarte}
        titulo="¿Descartar los cambios?"
        mensaje="Lo que capturó en la ficha se perderá."
        textoSi="Descartar"
        textoNo="Seguir editando"
        onConfirmar={cerrarSinPreguntar}
        onCancelar={() => setConfirmandoDescarte(false)}
      />
    </>
  );
};

export default DrawerFlujoAlta;
