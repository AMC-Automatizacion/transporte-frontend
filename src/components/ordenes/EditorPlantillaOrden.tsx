/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: EditorPlantillaOrden.tsx
 * Responsabilidad: Editar los TRES formatos de la orden de servicio (uno por departamento) a
 *                  pantalla completa, con la vista previa EN VIVO del PDF real a la derecha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-01
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA EL MODAL (`ModalPlantillaOrden`). Ya no es un modal 7xl: es una VISTA a pantalla
 * completa dentro del layout, con barra «← Órdenes de servicio», que la Dirección abre desde el
 * encabezado de la página (la plantilla es GLOBAL, no de un operativo).
 *
 * LA VISTA PREVIA ES EL PDF REAL y se actualiza SOLA al editar (debounce ~400 ms). No hay botón
 * «Previsualizar». El PDF lo genera el servidor (`POST /plantilla-orden/previsualizar`), así que
 * cada actualización es una generación completa: se DESCARTAN las respuestas obsoletas con un
 * contador de petición (la última gana), para que una respuesta lenta no pise a una más nueva.
 *
 * Los `{{tokens}}` se insertan con la barra «Insertar dato», en la posición del cursor del textarea
 * activo. Separa TÍTULO (corto) y ETIQUETA (la columna izquierda de la tabla), que antes se mezclaban
 * en un solo campo y salían truncados. «Se aplica a las órdenes que se emitan DESPUÉS de guardar.»
 *
 * LA ETIQUETA SOLO APLICA A «Texto» Y «Lista» (2026-10-02). Es el rótulo de la columna izquierda de
 * la tabla de dos columnas, y solo esos dos tipos la usan: «Campos» saca su columna izquierda de cada
 * línea («Etiqueta: valor») y «Tabla de operativos» es a todo el ancho. Por eso el campo Etiqueta se
 * oculta —y se vacía— en esos dos tipos, cada tipo lleva su propia ayuda bajo el contenido.
 *
 * CARGA, VISTA PREVIA Y ERRORES (2026-10-05). Los datos generales se cargan como VALOR de los campos
 * (el placeholder es solo un ejemplo) y, si vienen vacíos, se prellenan con valores reales. La vista
 * previa se genera al ABRIR y luego en vivo; es GENÉRICA (D17: sin selector «con los datos de»; los
 * datos de la orden salen como marcadores grises). Si la vista previa falla, el aviso va DENTRO de su
 * panel con «Reintentar» y no bloquea el editor; el banner rojo global queda solo para cargar o
 * guardar la plantilla, diciendo QUÉ falló y con su código de seguimiento.
 *
 * UN FORMATO POR DEPARTAMENTO (2026-10-27). Arriba, las pestañas DMIT · Instrucción / DMIP · Unidad
 * de Operativos / DMIP · Inspecciones Técnicas y Generales: cada una con sus datos generales, su tabla
 * de control, sus apartados y su versión. La vista previa es la del formato elegido. Cambiar de
 * pestaña con cambios sin guardar pregunta «¿Descartar cambios?». Guardar uno no toca los otros.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `HeaderPage` con la versión y el firmante en chips, las
 * pestañas con `Tabs`, cada bloque en una `Card`, los campos con `Field` (+ `Input`, `Select`,
 * `Textarea`), los interruptores con `Toggle`, las casillas con `Checkbox`, el modo de la vista previa
 * con `SegmentedControl`, los avisos con `Alert` y las confirmaciones con `ConfirmDialog`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FC,
} from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Checkbox from "../ui/Checkbox.tsx";
import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import Field from "../ui/Field.tsx";
import HeaderPage from "../ui/HeaderPage.tsx";
import Input from "../ui/Input.tsx";
import SegmentedControl from "../ui/SegmentedControl.tsx";
import Select from "../ui/Select.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import Tabs from "../ui/Tabs.tsx";
import Textarea from "../ui/Textarea.tsx";
import Toggle from "../ui/Toggle.tsx";
import Tooltip from "../ui/Tooltip.tsx";
import VisorPdf from "./VisorPdf.tsx";
import type {
  Apartado,
  ConfiguracionPlantilla,
  DatosGeneralesPlantilla,
  DepartamentoFormato,
  ModoVistaPrevia,
  TipoApartado,
} from "../../interfaces/Documento.ts";
import {
  COLUMNAS_APARTADO4,
  CONFIGURACION_POR_DEFECTO,
  MOTIVO_TABLA_CONTROL_APAGADA,
  alternarColumna,
  cambiosDePlantilla,
  conLetraDensa,
  configuracionDeEditor,
  idsRepetidos,
  motivoNoDesmarcar,
  usarFuncionarios,
  verificarApartado4SinSentido,
} from "../../utils/plantillaOrden.util.ts";
import { FORMATOS_ORDEN } from "../../utils/ordenes.util.ts";
import { DocumentoService } from "../../services/documento.service.ts";
import { esCancelacion, presentarError } from "../../utils/errorApi.util.ts";
import { useUser } from "../../hooks/useUser.ts";

type EditorPlantillaOrdenProps = {
  onVolver: () => void;
};

type CampoTextoProps = {
  etiqueta: string;
  ayuda?: string;
  valor: string;
  onCambio: (valor: string) => void;
  placeholder?: string;
  maxLength?: number;
  /** «date» conserva la cadena AAAA-MM-DD (regla 12). */
  tipo?: "text" | "date";
};

/** Un campo de texto del editor: rótulo arriba, el control y la ayuda debajo. */
const CampoTexto: FC<CampoTextoProps> = ({
  etiqueta,
  ayuda,
  valor,
  onCambio,
  placeholder,
  maxLength,
  tipo = "text",
}) => (
  <Field etiqueta={etiqueta} ayuda={ayuda}>
    <Input
      compacto
      type={tipo}
      value={valor}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onCambio(e.target.value)}
    />
  </Field>
);

/** Un fallo listo para mostrar: el texto del servidor (regla 7) y su código de seguimiento. */
type Fallo = { mensaje: string; seguimiento: string };

const aFallo = (fallo: unknown): Fallo => {
  const presentado = presentarError(fallo);
  return {
    mensaje: presentado.mensaje,
    seguimiento: presentado.correlacionId ?? presentado.codigo,
  };
};

/**
 * Los tokens que salen de los DATOS GENERALES de la plantilla, con su nombre legible. El chip de
 * «datos sin completar» evalúa SOLO estos (D17): los de la orden —fecha de emisión, destinatario…—
 * se llenan en cada orden y en la vista previa salen como marcadores grises de ejemplo. Desde el
 * 2026-10-08 incluye la tabla de control («elaborado por» y siglas), que también es de la plantilla.
 */
const TOKENS_DATOS_GENERALES: {
  codigo: keyof DatosGeneralesPlantilla;
  nombre: string;
}[] = [
  { codigo: "direccionResponsable", nombre: "Dirección responsable" },
  { codigo: "numeroMemorando", nombre: "N.º de memorando" },
  { codigo: "fechaMemorando", nombre: "Fecha del memorando" },
  { codigo: "designado", nombre: "Funcionario designado" },
  { codigo: "firmante", nombre: "Firmante" },
  { codigo: "firmanteCargo", nombre: "Cargo del firmante" },
  { codigo: "firmanteDependencia", nombre: "Dependencia del firmante" },
  { codigo: "elaboradoPor", nombre: "Elaborado por" },
  { codigo: "siglasUnidad", nombre: "Siglas de la unidad" },
];

/**
 * Van SIEMPRE en el documento, aunque no se citen: el firmante y su cargo/dependencia (bloque
 * «Atentamente») y la tabla de control del final (2026-10-08).
 */
const SIEMPRE_EN_EL_DOCUMENTO = new Set<keyof DatosGeneralesPlantilla>([
  "firmante",
  "firmanteCargo",
  "firmanteDependencia",
  "elaboradoPor",
  "siglasUnidad",
]);

/** Las siglas de la unidad se imprimen en mayúsculas y no pasan de 20 caracteres (como el servidor). */
const MAX_SIGLAS_UNIDAD = 20;

const TIPOS: { valor: TipoApartado; nombre: string }[] = [
  { valor: "texto", nombre: "Texto (párrafo)" },
  { valor: "lista", nombre: "Lista (viñetas)" },
  { valor: "campos", nombre: "Campos (Etiqueta: valor)" },
  { valor: "operativos", nombre: "Tabla de operativos" },
];

/** Tokens disponibles: nombre legible para el chip + el código que se inserta como `{{código}}`. */
const TOKENS: { codigo: string; nombre: string }[] = [
  { codigo: "nombre", nombre: "Nombre" },
  { codigo: "cargo", nombre: "Cargo" },
  { codigo: "dependencia", nombre: "Dependencia" },
  { codigo: "fechaEmision", nombre: "Fecha de emisión" },
  { codigo: "ciudadFecha", nombre: "Ciudad y fecha" },
  { codigo: "direccionResponsable", nombre: "Dirección responsable" },
  { codigo: "numeroMemorando", nombre: "N.º memorando" },
  { codigo: "fechaMemorando", nombre: "Fecha del memorando" },
  { codigo: "designado", nombre: "Funcionario designado" },
  { codigo: "numeroOrden", nombre: "N.º orden" },
  { codigo: "firmante", nombre: "Firmante" },
  { codigo: "elaboradoPor", nombre: "Elaborado por" },
  { codigo: "siglasUnidad", nombre: "Siglas unidad" },
  // El funcionario de la orden, el mismo de PARA (2026-11-11). Nunca nombra a otra persona (RN-49).
  { codigo: "funcionarios", nombre: "Funcionarios del operativo" },
  // Trámite de Inspección del inspector (2026-10-07): la copia guardada al registrar el operativo.
  // Quien no lo tiene ve `[Etiqueta]`, pero su orden no queda en borrador por eso.
  { codigo: "tramiteCodigo", nombre: "Trámite de Inspección" },
  { codigo: "tramiteSitra", nombre: "N.º SITRA del trámite" },
  { codigo: "tramitePredio", nombre: "Predio del trámite" },
  { codigo: "tramiteZonal", nombre: "Zonal del trámite" },
  { codigo: "tramiteMateria", nombre: "Materia del trámite" },
];

/** Ayuda del textarea según el tipo de apartado. La tabla de operativos no lleva contenido. */
const AYUDA_CONTENIDO: Record<Exclude<TipoApartado, "operativos">, string> = {
  campos: "Una línea por fila: «Etiqueta: valor». Cada línea da su propia columna izquierda.",
  texto: "Cada salto de línea es un párrafo. Use **texto** para negrita.",
  lista: "Una línea por viñeta.",
};

/** Datos generales por omisión mientras no se cargan: la dirección responsable ya viene sugerida. */
const DATOS_GENERALES_VACIOS: DatosGeneralesPlantilla = {
  direccionResponsable: "",
  numeroMemorando: "",
  fechaMemorando: "",
  designado: "",
  firmante: "",
  firmanteCargo: "",
  firmanteDependencia: "",
  accion: "Elaborado por",
  elaboradoPor: "",
  siglasUnidad: "",
};

/**
 * Solo «Texto» y «Lista» usan la ETIQUETA de la columna izquierda de la tabla de dos columnas.
 * «Campos» la saca de cada línea y «Tabla de operativos» ocupa todo el ancho (2026-10-02).
 */
const usaEtiqueta = (tipo: TipoApartado): boolean =>
  tipo === "texto" || tipo === "lista";

/** Ordinales para el título sugerido del apartado nuevo. */
const ORDINALES = [
  "PRIMERO",
  "SEGUNDO",
  "TERCERO",
  "CUARTO",
  "QUINTO",
  "SEXTO",
  "SÉPTIMO",
  "OCTAVO",
  "NOVENO",
  "DÉCIMO",
];

const sonIguales = (a: Apartado[], b: Apartado[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const sonIgualesDatos = (
  a: DatosGeneralesPlantilla,
  b: DatosGeneralesPlantilla,
): boolean => JSON.stringify(a) === JSON.stringify(b);

const EditorPlantillaOrden: FC<EditorPlantillaOrdenProps> = ({ onVolver }) => {
  const { user } = useUser();
  // F23: el firmante es el Director en sesión; se muestra en la barra para que quede claro.
  const esDirector = user?.rolCodes.includes("DIRECTOR") ?? false;
  // El FORMATO que se edita (2026-10-27): la primera pestaña al abrir.
  const [departamento, setDepartamento] = useState<DepartamentoFormato>(
    FORMATOS_ORDEN[0].departamento,
  );
  // La pestaña elegida mientras hay cambios sin guardar: espera a «Descartar».
  const [pestanaPendiente, setPestanaPendiente] =
    useState<DepartamentoFormato | null>(null);
  const [apartados, setApartados] = useState<Apartado[]>([]);
  const [original, setOriginal] = useState<Apartado[]>([]);
  // Versión del formato elegido: sube en cada «Guardar plantilla» (0 = aún sin configurar).
  const [version, setVersion] = useState<number | null>(null);
  // Datos generales del Director (2026-10-02): se cargan y guardan con la plantilla; «original» es lo
  // que vino del servidor, para detectar cambios y para no marcar «cambios sin guardar» falsos.
  const [datosGenerales, setDatosGenerales] =
    useState<DatosGeneralesPlantilla>(DATOS_GENERALES_VACIOS);
  const [datosGeneralesOriginal, setDatosGeneralesOriginal] =
    useState<DatosGeneralesPlantilla>(DATOS_GENERALES_VACIOS);
  // ARMADO DEL DOCUMENTO (2026-11-11): encabezado, tabla de control, columnas del Apartado Cuarto e
  // IDS abajo. Se guarda con la versión, como los apartados.
  const [configuracion, setConfiguracion] =
    useState<ConfiguracionPlantilla>(CONFIGURACION_POR_DEFECTO);
  const [configuracionOriginal, setConfiguracionOriginal] =
    useState<ConfiguracionPlantilla>(CONFIGURACION_POR_DEFECTO);
  const [modoVista, setModoVista] = useState<ModoVistaPrevia>("marcadores");
  const [confirmandoGuardar, setConfirmandoGuardar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  // Errores SEPARADOS por lo que falló: cargar y guardar van al banner global; la vista previa, a su
  // propio panel (no bloquea el editor).
  const [errorCarga, setErrorCarga] = useState<Fallo | null>(null);
  const [errorGuardar, setErrorGuardar] = useState<Fallo | null>(null);
  const [errorPreview, setErrorPreview] = useState<Fallo | null>(null);
  // Contadores para «Reintentar»: al subir, vuelven a disparar la carga o la vista previa.
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [intentoPreview, setIntentoPreview] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(0);
  const [vistaPrevia, setVistaPrevia] = useState<Blob | null>(null);
  const [actualizando, setActualizando] = useState(false);
  const [deshacer, setDeshacer] = useState<{
    apartado: Apartado;
    indice: number;
  } | null>(null);
  const [confirmandoSalir, setConfirmandoSalir] = useState(false);

  // El textarea con el foco, para insertar el token en su cursor (o al final si no hay foco).
  const textareaActivo = useRef<{ indice: number; el: HTMLTextAreaElement } | null>(
    null,
  );
  // La última petición de vista previa gana: una respuesta vieja no pisa a una nueva.
  const peticionPreview = useRef(0);
  const tituloRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let vigente = true;
    void (async () => {
      setCargando(true);
      setErrorCarga(null);
      try {
        const plantilla = await DocumentoService.obtenerPlantilla(departamento);
        if (vigente) {
          setApartados(plantilla.apartados);
          setOriginal(plantilla.apartados);
          setVersion(plantilla.version ?? null);
          const armado = configuracionDeEditor(plantilla.configuracion);
          setConfiguracion(armado);
          setConfiguracionOriginal(armado);
          // El FIRMANTE y el funcionario designado se SUGIEREN con el Director en sesión cuando el
          // servidor los trae vacíos (editables). Se siembran como valor inicial Y como «original»
          // para que la sugerencia no cuente como un cambio sin guardar; si el usuario la edita o la
          // borra, ahí sí hay cambio. No pisan un valor ya guardado.
          const dg = plantilla.datosGenerales;
          // La sugerencia sale de la FICHA del Director en sesión (servidor); si no la hay, el
          // nombre de la sesión. Solo rellena lo VACÍO, con valor real (no placeholder).
          const sugerencia = plantilla.sugerenciaFirmante ?? null;
          const vacio = (valor: string): boolean => valor.trim() === "";
          const firmante = vacio(dg.firmante)
            ? sugerencia?.nombre || user?.usuFullName || dg.firmante
            : dg.firmante;
          const firmanteCargo =
            vacio(dg.firmanteCargo) && sugerencia?.cargo
              ? sugerencia.cargo
              : dg.firmanteCargo;
          const firmanteDependencia =
            vacio(dg.firmanteDependencia) && sugerencia?.dependencia
              ? sugerencia.dependencia
              : dg.firmanteDependencia;
          // El designado se propone como «<firmante> (<cargo>)» (item 5): quien valida suele ser el
          // propio firmante. Si no hay cargo todavía, va solo el nombre.
          const designado =
            vacio(dg.designado) && !vacio(firmante)
              ? !vacio(firmanteCargo)
                ? `${firmante} (${firmanteCargo})`
                : firmante
              : dg.designado;
          // Con los valores por omisión debajo: un servidor sin la tabla de control no deja campos
          // indefinidos en el formulario.
          const sembrado: DatosGeneralesPlantilla = {
            ...DATOS_GENERALES_VACIOS,
            ...dg,
            firmante,
            firmanteCargo,
            firmanteDependencia,
            designado,
          };
          setDatosGenerales(sembrado);
          setDatosGeneralesOriginal(sembrado);
        }
      } catch (fallo: unknown) {
        // Nunca campos vacíos sin aviso: el banner dice que NO se pudo cargar, con «Reintentar».
        if (vigente) setErrorCarga(aFallo(fallo));
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    tituloRef.current?.focus();
    return () => {
      vigente = false;
    };
    // Al montar, en cada «Reintentar» y al cambiar de formato: el nombre del Director en sesión es
    // estable mientras el editor está abierto, así que la sugerencia del firmante no re-dispara la carga.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentoCarga, departamento]);

  const hayCambios = useMemo(
    () =>
      !cargando &&
      (!sonIguales(apartados, original) ||
        !sonIgualesDatos(datosGenerales, datosGeneralesOriginal) ||
        JSON.stringify(configuracion) !== JSON.stringify(configuracionOriginal)),
    [
      apartados,
      original,
      datosGenerales,
      datosGeneralesOriginal,
      configuracion,
      configuracionOriginal,
      cargando,
    ],
  );

  // CLAVE ESTABLE DEL BORRADOR (2026-10-05): la vista previa depende SOLO del contenido (apartados +
  // datos generales), no de la identidad de los objetos. Con la pantalla quieta la clave no cambia y
  // no se regenera nada; un re-render (contexto, padre) tampoco dispara peticiones.
  const claveBorrador = useMemo(
    () => JSON.stringify({ apartados, datosGenerales, configuracion, modoVista }),
    [apartados, datosGenerales, configuracion, modoVista],
  );

  // VISTA PREVIA: se genera al ABRIR (en cuanto termina la carga) y luego EN VIVO con debounce
  // ~400 ms. Cada petición ABORTA la anterior (AbortController) y se descartan respuestas viejas por
  // el contador; un aborto NO es un error y no se avisa. No se pide si la plantilla no cargó: se
  // previsualizaría algo que no es la plantilla real.
  useEffect(() => {
    if (cargando || errorCarga) return;
    const id = (peticionPreview.current += 1);
    const controlador = new AbortController();
    setActualizando(true);
    setErrorPreview(null);
    const borrador = JSON.parse(claveBorrador) as {
      apartados: Apartado[];
      datosGenerales: DatosGeneralesPlantilla;
      configuracion: ConfiguracionPlantilla;
      modoVista: ModoVistaPrevia;
    };
    const temporizador = setTimeout(() => {
      void DocumentoService.previsualizarPlantilla(
        departamento,
        borrador.apartados,
        borrador.datosGenerales,
        controlador.signal,
        { configuracion: borrador.configuracion, modo: borrador.modoVista },
      )
        .then((pdf) => {
          if (id === peticionPreview.current) {
            setVistaPrevia(pdf);
            setActualizando(false);
          }
        })
        .catch((fallo: unknown) => {
          if (esCancelacion(fallo)) return;
          if (id === peticionPreview.current) {
            setErrorPreview(aFallo(fallo));
            setActualizando(false);
          }
        });
    }, 400);
    return () => {
      clearTimeout(temporizador);
      controlador.abort();
    };
  }, [claveBorrador, cargando, errorCarga, intentoPreview, departamento]);

  /**
   * Datos GENERALES sin completar (D17): los que están vacíos y el documento usa —porque la
   * plantilla los cita o porque van siempre en la firma—. No incluye datos de la orden.
   */
  const tokensSinCompletar = useMemo(() => {
    const usados = new Set<string>();
    const regex = /\{\{\s*(\w+)\s*\}\}/g;
    for (const apartado of apartados) {
      for (const texto of [apartado.titulo, apartado.etiqueta ?? "", apartado.contenido]) {
        let coincidencia: RegExpExecArray | null;
        regex.lastIndex = 0;
        while ((coincidencia = regex.exec(texto)) !== null) {
          usados.add(coincidencia[1]);
        }
      }
    }
    return TOKENS_DATOS_GENERALES.filter(
      ({ codigo }) =>
        (usados.has(codigo) || SIEMPRE_EN_EL_DOCUMENTO.has(codigo)) &&
        datosGenerales[codigo].trim() === "",
    ).map(({ nombre }) => nombre);
  }, [apartados, datosGenerales]);

  const editar = (indice: number, cambio: Partial<Apartado>): void =>
    setApartados((actual) =>
      actual.map((a, i) => (i === indice ? { ...a, ...cambio } : a)),
    );

  /** Cambia el armado del documento (2026-11-11). */
  const editarArmado = (cambio: Partial<ConfiguracionPlantilla>): void =>
    setConfiguracion((actual) => ({ ...actual, ...cambio }));

  /** «Cancelar»: descarta los cambios de ESTA pestaña y vuelve a lo guardado. */
  const descartarCambios = (): void => {
    setApartados(original);
    setDatosGenerales(datosGeneralesOriginal);
    setConfiguracion(configuracionOriginal);
    setDeshacer(null);
  };

  const listaDeCambios = useMemo(
    () =>
      confirmandoGuardar
        ? cambiosDePlantilla(
            {
              apartados: original,
              datosGenerales: datosGeneralesOriginal,
              configuracion: configuracionOriginal,
            },
            { apartados, datosGenerales, configuracion },
          )
        : [],
    [
      confirmandoGuardar,
      original,
      datosGeneralesOriginal,
      configuracionOriginal,
      apartados,
      datosGenerales,
      configuracion,
    ],
  );

  /** Cambia un campo de los datos generales de la plantilla (Director). */
  const editarDato = (cambio: Partial<DatosGeneralesPlantilla>): void =>
    setDatosGenerales((actual) => ({ ...actual, ...cambio }));

  const mover = (indice: number, direccion: -1 | 1): void => {
    const destino = indice + direccion;
    if (destino < 0 || destino >= apartados.length) return;
    setApartados((actual) => {
      const copia = [...actual];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });
    setAbierto(destino);
  };

  const duplicar = (indice: number): void =>
    setApartados((actual) => {
      const copia = [...actual];
      copia.splice(indice + 1, 0, {
        ...actual[indice],
        id: `nuevo-${Date.now()}`,
      });
      return copia;
    });

  const eliminar = (indice: number): void => {
    setDeshacer({ apartado: apartados[indice], indice });
    setApartados((actual) => actual.filter((_, i) => i !== indice));
    setAbierto(null);
  };

  const restaurarEliminado = (): void => {
    if (!deshacer) return;
    setApartados((actual) => {
      const copia = [...actual];
      copia.splice(deshacer.indice, 0, deshacer.apartado);
      return copia;
    });
    setAbierto(deshacer.indice);
    setDeshacer(null);
  };

  const anadir = (): void => {
    const ordinal = ORDINALES[apartados.length] ?? `${apartados.length + 1}.º`;
    setApartados((actual) => [
      ...actual,
      {
        id: `nuevo-${Date.now()}`,
        titulo: `APARTADO ${ordinal}`,
        etiqueta: "",
        tipo: "texto",
        contenido: "",
      },
    ]);
    setAbierto(apartados.length);
  };

  /** Inserta `{{código}}` en el cursor del textarea activo, o al final del apartado abierto. */
  const insertarToken = (codigo: string): void => {
    const token = `{{${codigo}}}`;
    const activo = textareaActivo.current;
    if (activo && activo.el.isConnected) {
      const el = activo.el;
      const ini = el.selectionStart ?? el.value.length;
      const fin = el.selectionEnd ?? el.value.length;
      const { indice } = activo;
      setApartados((actual) =>
        actual.map((a, i) =>
          i === indice
            ? {
                ...a,
                contenido: a.contenido.slice(0, ini) + token + a.contenido.slice(fin),
              }
            : a,
        ),
      );
      requestAnimationFrame(() => {
        el.focus();
        const pos = ini + token.length;
        el.setSelectionRange(pos, pos);
      });
      return;
    }
    const indice = abierto ?? 0;
    if (apartados[indice] === undefined) return;
    editar(indice, { contenido: apartados[indice].contenido + token });
  };

  const guardar = async (): Promise<void> => {
    setGuardando(true);
    setErrorGuardar(null);
    try {
      const guardada = await DocumentoService.guardarPlantilla(
        departamento,
        apartados,
        datosGenerales,
        configuracion,
      );
      setApartados(guardada.apartados);
      setOriginal(guardada.apartados);
      setVersion(guardada.version ?? null);
      setDatosGenerales(guardada.datosGenerales);
      setDatosGeneralesOriginal(guardada.datosGenerales);
      const armado = configuracionDeEditor(guardada.configuracion ?? configuracion);
      setConfiguracion(armado);
      setConfiguracionOriginal(armado);
      onVolver();
    } catch (fallo: unknown) {
      setErrorGuardar(aFallo(fallo));
    } finally {
      setGuardando(false);
    }
  };

  /** Cambia de formato; con cambios sin guardar, primero pregunta. */
  const elegirFormato = (destino: DepartamentoFormato): void => {
    if (destino === departamento) return;
    if (hayCambios) {
      setPestanaPendiente(destino);
      return;
    }
    setDepartamento(destino);
  };

  const nombreDelFormato =
    FORMATOS_ORDEN.find((formato) => formato.departamento === departamento)
      ?.nombre ?? "";

  const intentarSalir = (): void => {
    if (hayCambios) {
      setConfirmandoSalir(true);
      return;
    }
    onVolver();
  };

  return (
    <section className="flex flex-col gap-3">
      {/* BARRA SUPERIOR: volver, el encabezado con su versión y las acciones de guardado. */}
      <Button
        variante="ghost"
        tamano="sm"
        icono="atras"
        className="self-start"
        onClick={intentarSalir}
        deshabilitado={guardando}
      >
        Órdenes de servicio
      </Button>
      <HeaderPage
        kicker="Cuadro de Colores"
        titulo="Plantilla de la orden de servicio"
        refTitulo={tituloRef}
        subtitulo={`Formato de ${nombreDelFormato}: lo usan las órdenes del personal de esa área. Guardar lo aplica a sus borradores; las órdenes vigentes no cambian.`}
        chips={
          (version !== null || user) && (
            <>
              {version !== null && <Badge variante="ghost">Versión {version}</Badge>}
              {user && (
                <Badge variante="outline">
                  Firmará: {user.usuFullName}
                  {esDirector ? " · Director" : ` · ${user.rolName}`}
                </Badge>
              )}
            </>
          )
        }
        acciones={
          <>
            <span
              role="status"
              className={`text-xs ${hayCambios ? "text-aviso-texto" : "text-app-muted"}`}
            >
              {hayCambios ? "Cambios sin guardar" : "Sin cambios"}
            </span>
            {/* «Cancelar» descarta los cambios de esta pestaña (2026-11-11); se sale con «← Órdenes». */}
            <Button
              variante="outline"
              onClick={descartarCambios}
              deshabilitado={guardando}
              motivoDeshabilitado={hayCambios ? null : "No hay cambios que descartar."}
            >
              Cancelar
            </Button>
            {/* Sin plantilla cargada no se guarda: pisaría la real con campos vacíos. Sin cambios, tampoco. */}
            <Button
              variante="primary"
              onClick={() => setConfirmandoGuardar(true)}
              cargando={guardando}
              deshabilitado={cargando || errorCarga !== null}
              motivoDeshabilitado={hayCambios ? null : "Sin cambios."}
            >
              {guardando ? "Guardando…" : "Guardar plantilla"}
            </Button>
          </>
        }
      />

      {/* LOS TRES FORMATOS (2026-10-27): la vista previa y lo que se guarda son del elegido. */}
      <Tabs
        etiqueta="Formato de la orden"
        pestanas={FORMATOS_ORDEN.map((formato) => ({
          id: formato.departamento,
          titulo: formato.nombre,
          // Punto naranja en la pestaña con cambios sin guardar (solo puede ser la activa).
          marca:
            hayCambios && formato.departamento === departamento
              ? "Cambios sin guardar"
              : undefined,
        }))}
        activa={departamento}
        onElegir={elegirFormato}
      />

      {/*
        BANNER GLOBAL: solo para cargar o guardar la plantilla, diciendo QUÉ falló, con el mensaje del
        servidor tal cual (regla 7), su código de seguimiento y «Reintentar». La vista previa tiene su
        propio aviso en su panel.
      */}
      {errorCarga && (
        <Alert
          variante="error"
          titulo="No se pudo cargar la plantilla"
          accion={{ texto: "Reintentar", onClick: () => setIntentoCarga((valor) => valor + 1) }}
        >
          <span className="flex flex-col gap-0.5">
            <span>{errorCarga.mensaje}</span>
            <span className="text-xs">Código de seguimiento: {errorCarga.seguimiento}</span>
          </span>
        </Alert>
      )}
      {errorGuardar && (
        <Alert
          variante="error"
          titulo="No se pudo guardar la plantilla"
          accion={
            <Button
              variante="outline"
              tamano="sm"
              icono="actualizar"
              onClick={() => void guardar()}
              deshabilitado={guardando}
            >
              Reintentar
            </Button>
          }
        >
          <span className="flex flex-col gap-0.5">
            <span>{errorGuardar.mensaje}</span>
            <span className="text-xs">Código de seguimiento: {errorGuardar.seguimiento}</span>
          </span>
        </Alert>
      )}

      {deshacer && (
        <Alert
          variante="warning"
          accion={
            <span className="flex gap-2">
              <Button variante="outline" tamano="sm" icono="activar" onClick={restaurarEliminado}>
                Deshacer
              </Button>
              <Button
                variante="ghost"
                tamano="sm"
                cuadrado
                icono="cerrar"
                etiqueta="Descartar el aviso"
                onClick={() => setDeshacer(null)}
              />
            </span>
          }
        >
          Se eliminó «{deshacer.apartado.titulo}».
        </Alert>
      )}

      {cargando ? (
        <Skeleton filas={6} etiqueta="Cargando la plantilla…" />
      ) : (
        <>
          {/*
            DATOS GENERALES DEL DIRECTOR (2026-10-02). Solo el Director; se guardan con la plantilla y
            los comparten TODAS las órdenes. Alimentan {{direccionResponsable}}, {{numeroMemorando}},
            {{fechaMemorando}}, {{designado}} y el FIRMANTE del bloque «Atentamente» (origen
            'plantilla'): no se piden por orden.
          */}
          {/*
            ENCABEZADO (2026-11-11): PARA y ASUNTO bajo «Ciudad y fecha». Apagado, el PDF va directo a
            la tabla ORDEN DE SERVICIO Nro.
          */}
          {esDirector && (
            <Card titulo="Encabezado">
              <Toggle
                etiqueta="Mostrar PARA y ASUNTO"
                descripcion={
                  configuracion.mostrarEncabezado
                    ? "El documento lleva PARA (nombre, cargo y dependencia) y ASUNTO."
                    : "De «Ciudad y fecha» se pasa directo a la tabla ORDEN DE SERVICIO Nro."
                }
                checked={configuracion.mostrarEncabezado}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  editarArmado({ mostrarEncabezado: e.target.checked })
                }
              />
            </Card>
          )}

          {esDirector && (
            <Card titulo="Datos generales" rejilla>
              <CampoTexto
                etiqueta="Dirección/Unidad responsable de la ejecución"
                ayuda="Dirección o unidad responsable de la ejecución."
                valor={datosGenerales.direccionResponsable}
                onCambio={(valor) => editarDato({ direccionResponsable: valor })}
                placeholder="Dirección Metropolitana de Inspección"
              />
              <CampoTexto
                etiqueta="N.º de memorando de designación"
                ayuda="Memorando que designa al funcionario."
                valor={datosGenerales.numeroMemorando}
                onCambio={(valor) => editarDato({ numeroMemorando: valor })}
                placeholder="GADDMQ-AMC-DMIP-2026-9379-M"
              />
              {/* type=date conserva la cadena AAAA-MM-DD (regla 12); NO se convierte a Date. */}
              <CampoTexto
                etiqueta="Fecha del memorando"
                ayuda="Se imprime como «17 de junio de 2026»."
                tipo="date"
                valor={datosGenerales.fechaMemorando}
                onCambio={(valor) => editarDato({ fechaMemorando: valor })}
              />
              <CampoTexto
                etiqueta="Funcionario designado (nombre y cargo)"
                ayuda="Va después de «asignó al». Se sugiere «firmante (cargo)»; editable."
                valor={datosGenerales.designado}
                onCambio={(valor) => editarDato({ designado: valor })}
                placeholder="Mgs. Nombres Apellidos (Cargo)"
              />
              <CampoTexto
                etiqueta="Firmante (título, nombres y apellidos)"
                ayuda="Firma el documento. Se sugiere el Director en sesión; editable."
                valor={datosGenerales.firmante}
                onCambio={(valor) => editarDato({ firmante: valor })}
                placeholder="Mgs. Nombres Apellidos"
              />
              <CampoTexto
                etiqueta="Cargo del firmante"
                ayuda="Cargo que consta bajo la firma."
                valor={datosGenerales.firmanteCargo}
                onCambio={(valor) => editarDato({ firmanteCargo: valor })}
                placeholder="Funcionario Directivo 9"
              />
              <CampoTexto
                etiqueta="Dependencia del firmante"
                ayuda="Se imprime en mayúsculas bajo la firma."
                valor={datosGenerales.firmanteDependencia}
                onCambio={(valor) => editarDato({ firmanteDependencia: valor })}
                placeholder="Dirección Metropolitana de Inspección"
              />
            </Card>
          )}

          {/*
            TABLA DE CONTROL (2026-10-08). La fila del final de cada orden: «<acción>: <elaborado
            por>» | siglas de la unidad | fecha de emisión. Antes «elaborado por» se pedía por día y
            las siglas eran un parámetro global; ahora las fija el Director aquí, versionadas con su
            plantilla. La fecha la pone el servidor. Solo el Director.
          */}
          {esDirector && (
            <Card titulo="Tabla de control">
              <Toggle
                etiqueta="Imprimir tabla de control"
                descripcion={
                  configuracion.mostrarTablaControl
                    ? "Se imprime al final de cada orden. La fecha se completa sola."
                    : "No se imprime. Quién elabora se sigue guardando con la plantilla."
                }
                checked={configuracion.mostrarTablaControl}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  editarArmado({ mostrarTablaControl: e.target.checked })
                }
              />
              {/* Apagada: los campos conservan su valor, se ven apagados y dicen el motivo (2026-11-11). */}
              <Tooltip
                texto={configuracion.mostrarTablaControl ? null : MOTIVO_TABLA_CONTROL_APAGADA}
                bloque
              >
                <fieldset
                  disabled={!configuracion.mostrarTablaControl}
                  aria-disabled={!configuracion.mostrarTablaControl || undefined}
                  className={`grid w-full grid-cols-1 gap-3 sm:grid-cols-2${
                    configuracion.mostrarTablaControl ? "" : " text-app-disabled"
                  }`}
                  data-tabla-control
                >
                  <CampoTexto
                    etiqueta="Acción"
                    ayuda="Va antes del nombre: «Elaborado por: Nombre»."
                    valor={datosGenerales.accion}
                    maxLength={60}
                    onCambio={(valor) => editarDato({ accion: valor })}
                    placeholder="Elaborado por"
                  />
                  <CampoTexto
                    etiqueta="Elaborado por"
                    ayuda="Quién elabora las órdenes."
                    valor={datosGenerales.elaboradoPor}
                    maxLength={200}
                    onCambio={(valor) => editarDato({ elaboradoPor: valor })}
                    placeholder="Nombres Apellidos"
                  />
                  <CampoTexto
                    etiqueta="Siglas Unidad"
                    ayuda={`En mayúsculas, hasta ${MAX_SIGLAS_UNIDAD} caracteres.`}
                    valor={datosGenerales.siglasUnidad}
                    maxLength={MAX_SIGLAS_UNIDAD}
                    onCambio={(valor) =>
                      editarDato({
                        siglasUnidad: valor.toUpperCase().slice(0, MAX_SIGLAS_UNIDAD),
                      })
                    }
                    placeholder="DMI"
                  />
                </fieldset>
              </Tooltip>
            </Card>
          )}

          {/* BARRA «INSERTAR DATO». */}
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-app-label">Insertar dato</span>
            <div className="flex flex-wrap gap-1">
              {TOKENS.map((token) => (
                <Button
                  key={token.codigo}
                  variante="outline"
                  tamano="sm"
                  title={`{{${token.codigo}}}`}
                  onClick={() => insertarToken(token.codigo)}
                >
                  {token.nombre}
                </Button>
              ))}
            </div>
          </div>

          {verificarApartado4SinSentido(apartados, configuracion) && (
            <Alert
              variante="warning"
              titulo="«Verificar apartado 4» ya no sirve"
              accion={{
                texto: "Usar {{funcionarios}}",
                onClick: () => setApartados((actual) => usarFuncionarios(actual)),
              }}
            >
              El Apartado Cuarto ya no imprime la columna Funcionario. Reemplace ese texto por el nombre
              del funcionario de la orden.
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* IZQUIERDA: apartados en acordeón. */}
            <div className="flex max-h-screen flex-col gap-2 overflow-y-auto pr-1">
              {apartados.map((apartado, indice) => {
                const estaAbierto = abierto === indice;
                return (
                  <div key={apartado.id} className="rounded-card border border-base-300">
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left"
                      onClick={() => setAbierto(estaAbierto ? null : indice)}
                      aria-expanded={estaAbierto}
                    >
                      <span className="min-w-0 flex-1 break-words font-semibold">
                        {apartado.titulo || "(sin título)"}
                      </span>
                      {usaEtiqueta(apartado.tipo) && apartado.etiqueta ? (
                        <Badge variante="ghost">{apartado.etiqueta}</Badge>
                      ) : null}
                      <span className="whitespace-nowrap text-xs text-app-muted">
                        {TIPOS.find((t) => t.valor === apartado.tipo)?.nombre ?? apartado.tipo}
                      </span>
                    </button>

                    {estaAbierto && (
                      <div className="flex flex-col gap-3 border-t border-base-300 p-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <CampoTexto
                            etiqueta="Título"
                            valor={apartado.titulo}
                            onCambio={(valor) => editar(indice, { titulo: valor })}
                          />
                          <Field etiqueta="Tipo de contenido">
                            <Select
                              compacto
                              value={apartado.tipo}
                              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                                const tipo = e.target.value as TipoApartado;
                                // Al pasar a un tipo que no usa etiqueta, se vacía: así no queda
                                // un rótulo huérfano que la tabla ya no pintaría.
                                editar(
                                  indice,
                                  usaEtiqueta(tipo) ? { tipo } : { tipo, etiqueta: "" },
                                );
                              }}
                            >
                              {TIPOS.map((t) => (
                                <option key={t.valor} value={t.valor}>
                                  {t.nombre}
                                </option>
                              ))}
                            </Select>
                          </Field>
                        </div>

                        {usaEtiqueta(apartado.tipo) && (
                          <CampoTexto
                            etiqueta="Etiqueta de la columna izquierda"
                            valor={apartado.etiqueta ?? ""}
                            onCambio={(valor) => editar(indice, { etiqueta: valor })}
                            placeholder="p. ej. Fundamento legal y competencia"
                          />
                        )}

                        {apartado.tipo === "operativos" ? (
                          <div className="flex flex-col gap-2">
                            <p className="text-xs text-app-muted">
                              Este apartado se llena solo con los operativos de la persona.
                            </p>
                            {/* COLUMNAS QUE SE IMPRIMEN (2026-11-11), en su orden fijo; al menos una. */}
                            <fieldset className="flex flex-col gap-1.5" data-columnas-apartado4>
                              <legend className="ds-field-label">Columnas que se imprimen</legend>
                              <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                                {COLUMNAS_APARTADO4.map((columna) => {
                                  const marcada = configuracion.columnasApartado4.includes(columna.id);
                                  const motivo = marcada
                                    ? motivoNoDesmarcar(configuracion.columnasApartado4, columna.id)
                                    : null;
                                  return (
                                    // La última marcada no se desmarca: queda con `aria-disabled` y su
                                    // motivo en el tooltip, sin perder el foco.
                                    <Tooltip key={columna.id} texto={motivo}>
                                      <Checkbox
                                        etiqueta={columna.nombre}
                                        checked={marcada}
                                        aria-disabled={motivo ? true : undefined}
                                        onChange={() => {
                                          if (motivo) return;
                                          editarArmado({
                                            columnasApartado4: alternarColumna(
                                              configuracion.columnasApartado4,
                                              columna.id,
                                            ),
                                          });
                                        }}
                                      />
                                    </Tooltip>
                                  );
                                })}
                              </div>
                            </fieldset>
                            {conLetraDensa(configuracion.columnasApartado4) && (
                              <Alert variante="info">
                                Con más de 7 columnas, la tabla sale con letra de 7,5 pt.
                              </Alert>
                            )}
                            {idsRepetidos(configuracion) && (
                              <Alert
                                variante="info"
                                accion={{
                                  texto: "Quitarla de abajo",
                                  onClick: () => editarArmado({ idsTablaInferior: false }),
                                }}
                              >
                                La columna IDS de la tabla inferior (IDS · Memorando u oficio · Motivo)
                                repite el dato de IDs.
                              </Alert>
                            )}
                            <Checkbox
                              etiqueta="Columna IDS en la tabla inferior"
                              checked={configuracion.idsTablaInferior}
                              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                                editarArmado({ idsTablaInferior: e.target.checked })
                              }
                            />
                          </div>
                        ) : (
                          <Field etiqueta="Contenido" ayuda={AYUDA_CONTENIDO[apartado.tipo]}>
                            <Textarea
                              className="min-h-28 resize-y"
                              value={apartado.contenido}
                              onFocus={(e) =>
                                (textareaActivo.current = {
                                  indice,
                                  el: e.currentTarget,
                                })
                              }
                              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                                editar(indice, { contenido: e.target.value })
                              }
                            />
                          </Field>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Button
                            variante="outline"
                            tamano="sm"
                            icono="subir"
                            onClick={() => mover(indice, -1)}
                            motivoDeshabilitado={indice === 0 ? "Ya es el primero." : null}
                          >
                            Subir
                          </Button>
                          <Button
                            variante="outline"
                            tamano="sm"
                            icono="bajar"
                            onClick={() => mover(indice, 1)}
                            motivoDeshabilitado={
                              indice === apartados.length - 1 ? "Ya es el último." : null
                            }
                          >
                            Bajar
                          </Button>
                          <Button
                            variante="outline"
                            tamano="sm"
                            icono="duplicar"
                            onClick={() => duplicar(indice)}
                          >
                            Duplicar
                          </Button>
                          {/* Se deshace con «Deshacer»: por eso no pide confirmación. */}
                          <Button
                            variante="softError"
                            tamano="sm"
                            icono="eliminar"
                            onClick={() => eliminar(indice)}
                          >
                            Eliminar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <Button variante="soft" tamano="sm" className="self-start" onClick={anadir}>
                + Añadir apartado
              </Button>
            </div>

            {/*
              DERECHA: vista previa GENÉRICA (D17). Ya no hay selector «con los datos de»: los datos
              de la orden salen como marcadores grises y los datos generales con su valor en edición.
            */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SegmentedControl
                  id="plantilla-modo-vista"
                  etiqueta="Vista previa"
                  etiquetaOculta
                  opciones={[
                    { valor: "marcadores", nombre: "Marcadores" },
                    { valor: "ejemplo", nombre: "Ejemplo" },
                  ]}
                  valor={modoVista}
                  onCambiar={(valor) => setModoVista(valor as ModoVistaPrevia)}
                />
                <span className="text-xs text-app-muted">
                  {modoVista === "marcadores"
                    ? "Los datos de cada orden salen como marcadores grises."
                    : "Con datos ficticios, para ver el documento terminado."}
                </span>
                {/* La PRIMERA vez (sin PDF) «Generando…»; después la versión anterior sigue a la
                    vista y solo se avisa con un discreto «Actualizando…». */}
                {actualizando && (
                  <span className="text-xs text-app-muted" role="status">
                    {vistaPrevia === null
                      ? "Generando vista previa…"
                      : "Actualizando…"}
                  </span>
                )}
              </div>

              {tokensSinCompletar.length > 0 && (
                <Alert variante="warning">
                  {tokensSinCompletar.length} datos generales sin completar:{" "}
                  {tokensSinCompletar.join(", ")}
                </Alert>
              )}

              <div className="rounded-card border border-base-300 bg-base-200 p-2">
                {errorPreview ? (
                  // El fallo de la vista previa se avisa AQUÍ, sin bloquear el resto del editor.
                  <Alert
                    variante="error"
                    titulo="No se pudo generar la vista previa"
                    accion={{
                      texto: "Reintentar",
                      onClick: () => setIntentoPreview((valor) => valor + 1),
                    }}
                  >
                    <span className="flex flex-col gap-0.5">
                      <span>{errorPreview.mensaje}</span>
                      <span className="text-xs">Código de seguimiento: {errorPreview.seguimiento}</span>
                    </span>
                  </Alert>
                ) : (
                  <VisorPdf
                    pdf={vistaPrevia}
                    cargando={actualizando && vistaPrevia === null}
                    ancho={540}
                    // Altura ACOTADA (punto 33): la caja del visor hace su propio scroll, y así la
                    // botonera y el campo de página navegan de verdad dentro de ella.
                    maxAlto={720}
                    vacio="Generando vista previa…"
                  />
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        abierto={confirmandoGuardar}
        variante="advertencia"
        titulo={`¿Guardar la Versión ${(version ?? 0) + 1}?`}
        mensaje="Los borradores toman la nueva versión; las órdenes vigentes conservan la suya."
        textoPrincipal="Guardar"
        textoSecundario="Seguir editando"
        onPrincipal={() => {
          setConfirmandoGuardar(false);
          void guardar();
        }}
        onSecundario={() => setConfirmandoGuardar(false)}
      >
        {listaDeCambios.length > 0 && (
          <ul className="list-disc pl-5 text-left text-sm" data-lista-cambios>
            {listaDeCambios.map((cambio) => (
              <li key={cambio}>{cambio}</li>
            ))}
          </ul>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        abierto={confirmandoSalir}
        variante="peligro"
        titulo="¿Descartar cambios?"
        mensaje="Se perderá lo editado en la plantilla. Las órdenes ya emitidas no se ven afectadas."
        textoPrincipal="Descartar"
        textoSecundario="Seguir editando"
        onPrincipal={() => {
          setConfirmandoSalir(false);
          onVolver();
        }}
        onSecundario={() => setConfirmandoSalir(false)}
      />

      <ConfirmDialog
        abierto={pestanaPendiente !== null}
        variante="peligro"
        titulo="¿Descartar cambios?"
        mensaje={`Se perderá lo editado en el formato de ${nombreDelFormato}. Las órdenes ya emitidas no se ven afectadas.`}
        textoPrincipal="Descartar"
        textoSecundario="Seguir editando"
        onPrincipal={() => {
          if (pestanaPendiente) setDepartamento(pestanaPendiente);
          setPestanaPendiente(null);
        }}
        onSecundario={() => setPestanaPendiente(null)}
      />
    </section>
  );
};

export default EditorPlantillaOrden;
