/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: ModalVentana.tsx
 * Responsabilidad: Editar la ventana de carga de un rol, en el cajón lateral estándar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06 · rediseño 2026-10-07 · cajón estándar 2026-10-15
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LO QUE SE EDITA AQUÍ DECIDE A QUÉ HORA DEJA DE TRABAJAR UN DEPARTAMENTO ENTERO.
 *
 * Por eso el cajón muestra, junto a los campos, **lo que el funcionario leerá** cuando su
 * ventana esté cerrada («Así lo verá el funcionario»), con los marcadores `{cierre}` y
 * `{apertura}` ya resueltos, para que el administrador vea el texto antes de guardarlo.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * SOLO SE VALIDA ESTA VENTANA (2026-10-08). La pantalla solo parametriza; la coherencia entre
 * ventanas la aplica el sistema en ejecución. Los marcadores y la vista previa se quedan.
 *
 * CAJÓN DEL DESIGN SYSTEM (`ui/Drawer` `ancho="md"`, 2026-11-26): pone la cabecera, el pie con su
 * estado y la confirmación «¿Descartar cambios?» (✕, Cancelar, Esc o clic en el fondo, con cambios).
 * El cuerpo va en dos `Card`, con `Field` y sus controles:
 *
 *   · Tipo de ventana: Diario · Solo días laborables · Sin restricción. El servidor deriva
 *     `activo` del tipo. Con «Sin restricción», las horas y el mensaje quedan deshabilitados.
 *   · Las horas son `ui/TimePicker` (2026-12-02): se leen y se escriben en 12 h y viajan en «HH:mm».
 *   · El interruptor «Ventana vigente» (2026-10-07) NO es un dato aparte: es otra forma de decir el
 *     tipo. Apagarlo pone «Sin restricción»; encenderlo devuelve el tipo que había (o «Diario»).
 *   · El error del servidor se muestra tal cual (regla 7), sobre el pie, sin cerrar.
 *
 * LA HORA VACÍA SE ENVÍA COMO `null`, NO SE OMITE. En este contrato son cosas distintas: lo que
 * no viene no se toca, y lo que viene nulo se limpia.
 */

import { Formik, useFormikContext } from "formik";
import { useEffect, useRef, type FC } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Card from "../ui/Card.tsx";
import Drawer from "../ui/Drawer.tsx";
import Field from "../ui/Field.tsx";
import Select from "../ui/Select.tsx";
import Textarea from "../ui/Textarea.tsx";
import TimePicker from "../ui/TimePicker.tsx";
import Toggle from "../ui/Toggle.tsx";

import type {
  ActualizarVentana,
  TipoVentana,
  VentanaCarga,
} from "../../interfaces/Administracion.ts";
import { esquemaVentana } from "../../config/validationSchemas.ts";
import { useCatalogoRoles } from "../../hooks/useCatalogoRoles.ts";
import { formatHora12 } from "../../utils/horario.util.ts";
import {
  detectarHoraInconsistente,
  mensajeSugerido,
  resolverMensajeVentana,
} from "../../utils/mensajeVentana.util.ts";
import {
  AYUDA_TIPO_VENTANA,
  NOMBRE_TIPO_VENTANA,
  TIPOS_VENTANA_ELEGIBLES,
} from "../../utils/parametro.util.ts";

/** El id del formulario: el pie del cajón (fuera del `<form>`) lo envía con `formId`. */
const ID_FORMULARIO = "form-ventana-carga";
/** La línea común bajo las dos horas: la ayuda o el error. */
const ID_AYUDA_HORAS = "ventana-horas-ayuda";

/** La zona en que se evalúan todas las ventanas. La UI no convierte a UTC. */
const ZONA = "America/Guayaquil";

type ValoresVentana = {
  tipo: TipoVentana;
  horaApertura: string;
  horaCierre: string;
  mensajeCierre: string;
};

/**
 * Quien lo monta le pasa `key={ventana.rol}`: cambiar de ventana lo vuelve a montar y el
 * formulario parte de la nueva.
 */
type ModalVentanaProps = {
  ventana: VentanaCarga | null;
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual. */
  aviso: string | null;
  onGuardar: (cambios: ActualizarVentana) => void;
  onCancelar: () => void;
  /**
   * Un mensaje para dejar escrito al abrir («Usar mensaje sugerido» de la tabla, 2026-10-24). Se
   * escribe sobre el guardado, así el cajón abre con cambios sin guardar y no guarda solo.
   */
  mensajeInicial?: string;
};

/** Escribe `mensajeInicial` una sola vez, al montar, como si la persona lo hubiera tecleado. */
const AplicarMensajeInicial: FC<{ mensaje?: string }> = ({ mensaje }) => {
  const { setFieldValue } = useFormikContext<ValoresVentana>();
  const aplicado = useRef(false);
  useEffect(() => {
    if (aplicado.current || mensaje === undefined) return;
    aplicado.current = true;
    void setFieldValue("mensajeCierre", mensaje);
  }, [mensaje, setFieldValue]);
  return null;
};

/** El tipo con que abre el selector: una ventana inactiva (o heredada) es «Sin restricción». */
const tipoInicial = (ventana: VentanaCarga): TipoVentana => {
  if (!ventana.activo) return "SIN_RESTRICCION";
  return TIPOS_VENTANA_ELEGIBLES.includes(ventana.tipo) ? ventana.tipo : "DIARIO";
};

/** La línea de ayuda bajo las horas, con las horas reales en 12 h. */
const ayudaDeHoras = (apertura: string, cierre: string): string => {
  if (!apertura) {
    return `Apertura vacía = puede cargar desde las ${formatHora12("00:00")} hasta el cierre.`;
  }
  if (!cierre) return `Se puede cargar desde las ${formatHora12(apertura)}.`;
  return `Se puede cargar de ${formatHora12(apertura)} a ${formatHora12(cierre)}.`;
};

/** Lo que viaja al servidor. «Sin restricción» solo cambia el tipo: las horas no se tocan. */
const comoCambios = (valores: ValoresVentana): ActualizarVentana => {
  if (valores.tipo === "SIN_RESTRICCION") return { tipo: valores.tipo };
  const mensaje = valores.mensajeCierre.trim();
  return {
    tipo: valores.tipo,
    horaApertura: valores.horaApertura || null,
    horaCierre: valores.horaCierre || null,
    mensajeCierre: mensaje.length > 0 ? mensaje : undefined,
  };
};

const ModalVentana: FC<ModalVentanaProps> = ({
  ventana,
  guardando,
  aviso,
  onGuardar,
  onCancelar,
  mensajeInicial,
}) => {
  const { nombreDe } = useCatalogoRoles();
  /** El tipo que había antes de apagar «Ventana vigente», para devolverlo al encenderla. */
  const tipoAntesDeSuspender = useRef<TipoVentana>("DIARIO");

  if (!ventana) return null;

  const iniciales: ValoresVentana = {
    tipo: tipoInicial(ventana),
    horaApertura: ventana.horaApertura ?? "",
    horaCierre: ventana.horaCierre ?? "",
    mensajeCierre: ventana.mensajeCierre ?? "",
  };

  return (
    <Formik<ValoresVentana>
      initialValues={iniciales}
      validationSchema={esquemaVentana}
      validateOnMount
      onSubmit={(valores) => onGuardar(comoCambios(valores))}
    >
      {({
        values,
        errors,
        dirty,
        isValid,
        handleSubmit,
        handleChange,
        handleBlur,
        setFieldValue,
        setFieldTouched,
      }) => {
        const sinRestriccion = values.tipo === "SIN_RESTRICCION";

        // Un error de hora se muestra en cuanto el campo cambió: reemplaza a la línea de ayuda.
        const errorDeHora =
          !sinRestriccion &&
          ((values.horaApertura !== iniciales.horaApertura && errors.horaApertura) ||
            ((values.horaCierre !== iniciales.horaCierre ||
              values.horaApertura !== iniciales.horaApertura) &&
              errors.horaCierre));
        const errorDeMensaje =
          !sinRestriccion &&
          values.mensajeCierre !== iniciales.mensajeCierre &&
          errors.mensajeCierre;

        const inconsistente = sinRestriccion
          ? null
          : detectarHoraInconsistente(
              values.mensajeCierre,
              values.horaApertura || null,
              values.horaCierre || null,
            );

        const vistaPrevia = resolverMensajeVentana(
          values.mensajeCierre.trim(),
          values.horaApertura || null,
          values.horaCierre || null,
        );

        const estadoPie = !dirty
          ? { tono: "sinCambios" as const, texto: "Sin cambios pendientes" }
          : !isValid
            ? { tono: "error" as const, texto: "Revise los campos marcados" }
            : { tono: "cambios" as const, texto: "Cambios sin guardar" };

        return (
          <Drawer
            abierto
            ancho="md"
            titulo="Editar ventana de carga"
            subtitulo={
              <span className="block break-words" title={`${nombreDe(ventana.rol)} · Hora local ${ZONA}`}>
                {nombreDe(ventana.rol)} · Hora local {ZONA}
              </span>
            }
            onCerrar={onCancelar}
            sucio={dirty}
            guardando={guardando}
            formId={ID_FORMULARIO}
            estadoPie={estadoPie}
            motivoGuardar={
              !dirty ? "Sin cambios" : !isValid ? "Revise los campos marcados." : null
            }
            errorServidor={aviso}
          >
            <form
              id={ID_FORMULARIO}
              className="flex flex-col gap-4"
              noValidate
              onSubmit={(evento) => {
                evento.preventDefault();
                handleSubmit();
              }}
            >
              <AplicarMensajeInicial mensaje={mensajeInicial} />
              <Card titulo="Horario">
                {/* a) TIPO DE VENTANA · ayuda debajo según el tipo. */}
                <Field
                  etiqueta="Tipo de ventana"
                  id="ventana-tipo"
                  ayuda={AYUDA_TIPO_VENTANA[values.tipo]}
                >
                  <Select
                    name="tipo"
                    value={values.tipo}
                    onChange={handleChange}
                    disabled={guardando}
                  >
                    {TIPOS_VENTANA_ELEGIBLES.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {NOMBRE_TIPO_VENTANA[tipo]}
                      </option>
                    ))}
                  </Select>
                </Field>

                {/* b) HORAS · dos columnas, una sola línea de ayuda (o el error) bajo ambas. */}
                <div className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TimePicker
                      id="ventana-apertura"
                      etiqueta="Hora de apertura"
                      aria-describedby={ID_AYUDA_HORAS}
                      valor={values.horaApertura}
                      onCambio={(valor) => void setFieldValue("horaApertura", valor)}
                      onBlur={() => void setFieldTouched("horaApertura")}
                      error={Boolean(errorDeHora && errors.horaApertura)}
                      deshabilitado={guardando || sinRestriccion}
                    />
                    <TimePicker
                      id="ventana-cierre"
                      etiqueta="Hora de cierre"
                      aria-describedby={ID_AYUDA_HORAS}
                      valor={values.horaCierre}
                      onCambio={(valor) => void setFieldValue("horaCierre", valor)}
                      onBlur={() => void setFieldTouched("horaCierre")}
                      error={Boolean(errorDeHora && errors.horaCierre)}
                      deshabilitado={guardando || sinRestriccion}
                    />
                  </div>
                  {errorDeHora ? (
                    <span id={ID_AYUDA_HORAS} className="ds-field-error" role="alert">
                      {errorDeHora}
                    </span>
                  ) : (
                    <span id={ID_AYUDA_HORAS} className="ds-field-ayuda">
                      {sinRestriccion
                        ? "Sin restricción: no se usan horas."
                        : ayudaDeHoras(values.horaApertura, values.horaCierre)}
                    </span>
                  )}
                </div>
              </Card>

              <Card titulo="Mensaje y vigencia">
                {/* c) MENSAJE · a todo el ancho; el error reemplaza a la ayuda. */}
                <Field
                  etiqueta="Mensaje al cerrar"
                  id="ventana-mensaje"
                  error={errorDeMensaje || null}
                  ayuda={
                    <>
                      Aparece cuando intenta cargar fuera de horario. Use {"{cierre}"} o{" "}
                      {"{apertura}"} para que la hora se actualice sola.
                    </>
                  }
                >
                  <Textarea
                    name="mensajeCierre"
                    error={Boolean(errorDeMensaje)}
                    rows={3}
                    value={values.mensajeCierre}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={guardando || sinRestriccion}
                  />
                </Field>

                {/* c2) HORA ESCRITA A MANO que no es la de la ventana (2026-10-24). */}
                {inconsistente && (
                  <div className="flex flex-col items-start gap-1" role="status">
                    <Badge variante="warning">⚠ El mensaje no coincide con el horario</Badge>
                    <span className="ds-field-ayuda">
                      Dice «{inconsistente.texto}», que no es ni la apertura ni el cierre. El
                      funcionario verá el mensaje calculado con las horas reales.
                    </span>
                    <Button
                      variante="ghost"
                      tamano="sm"
                      deshabilitado={guardando}
                      onClick={() =>
                        void setFieldValue(
                          "mensajeCierre",
                          mensajeSugerido(ventana.rol, values.tipo),
                        )
                      }
                    >
                      Usar mensaje sugerido
                    </Button>
                  </div>
                )}

                {/* d) ASÍ LO VERÁ EL FUNCIONARIO · el mismo aviso que ve en P-01. */}
                <div className="flex flex-col gap-1.5">
                  <p className="ds-field-label">Así lo verá el funcionario</p>
                  <div
                    className="rounded-md border border-dashed border-base-300 bg-base-200 p-3"
                    aria-live="polite"
                  >
                    {sinRestriccion ? (
                      <p className="text-sm text-ayuda">Sin restricción: no se muestra mensaje.</p>
                    ) : (
                      <Alert variante="info">
                        <span className="leading-normal">
                          {vistaPrevia || "Escriba el mensaje para verlo aquí."}
                        </span>
                      </Alert>
                    )}
                  </div>
                </div>

                {/* e) VENTANA VIGENTE · otra forma de decir el tipo (ver la cabecera del archivo). */}
                <div className="flex flex-col gap-1">
                  <Toggle
                    id="ventana-vigente"
                    etiqueta="Ventana vigente"
                    checked={!sinRestriccion}
                    deshabilitado={guardando}
                    aria-describedby="ventana-vigente-ayuda"
                    onChange={(evento) => {
                      if (evento.target.checked) {
                        void setFieldValue("tipo", tipoAntesDeSuspender.current);
                        return;
                      }
                      tipoAntesDeSuspender.current = values.tipo;
                      void setFieldValue("tipo", "SIN_RESTRICCION");
                    }}
                  />
                  <p id="ventana-vigente-ayuda" className="ds-field-ayuda">
                    Si la desactiva, el rol queda sin restricción horaria y puede cargar a
                    cualquier hora.
                  </p>
                </div>
              </Card>
            </form>
          </Drawer>
        );
      }}
    </Formik>
  );
};

export default ModalVentana;
