/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: ModalFuncionario.tsx
 * Responsabilidad: Dar de alta o corregir una ficha del maestro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL TIPO DE CONTRATO NO ES UNA ETIQUETA ADMINISTRATIVA. Es RN-26.
 *
 * De él depende si la persona puede salir de noche y en fin de semana, y quien registra
 * la ficha no tiene por qué saberlo. Por eso el campo lleva la consecuencia escrita
 * debajo, en lugar de limitarse a pedir el dato: un contrato mal elegido no produce un
 * error, produce a alguien convocado a un operativo nocturno que no le corresponde.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * AL EDITAR, LA CÉDULA SE MUESTRA Y NO SE TOCA. El servidor sí admite cambiarla, pero es
 * la identidad de la persona y el único dato con el que se detecta un reingreso: si está
 * mal escrita, corregirla es un acto deliberado y no un descuido de teclado mientras se
 * actualiza un teléfono. Se corrige dando de baja y volviendo a registrar, que es además
 * lo que deja traza.
 */

import { Field, Form, Formik, useFormikContext } from "formik";
import type { FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";

import {
  EmailInput,
  PhoneInput,
  SelectInput,
  TextInput,
} from "../forms/FormikField.tsx";
import EnfocarPrimerError from "../forms/EnfocarPrimerError.tsx";
import { esquemaFuncionario } from "../../config/validationSchemas.ts";
import type { AreaPersonal, Zonal } from "../../interfaces/Formulario.ts";
import type {
  CrearFuncionario,
  Funcionario,
  TipoContrato,
} from "../../interfaces/Personal.ts";
import { NOMBRE_AREA, NOMBRE_CONTRATO } from "../../utils/personal.util.ts";

/*
  AQUÍ HABÍA UN `AREAS` CON LAS CUATRO, y se retiró el 2026-09-01 por la tarde: las que se
  ofrecen las decide el servidor y llegan en `areasQueGestiona`. Los contratos siguen
  saliendo del mapa local porque no dependen de quién mire: son los dos que existen.
*/
const CONTRATOS = Object.keys(NOMBRE_CONTRATO) as TipoContrato[];

/** Áreas de la DMIP que capturan zonal en la ficha (2026-09-21). Instrucción no: la fija su matriz. */
const AREAS_CON_ZONAL: AreaPersonal[] = ["OPERATIVOS", "GENERAL", "TECNICO"];

export type ValoresFuncionario = Omit<CrearFuncionario, "zonalId"> & {
  telefono: string;
  correo: string;
  cargo: string;
  /** Id de la zonal como texto (valor del `<select>`); "" = sin elegir. */
  zonalId: string;
};

/**
 * Lo que se sabe de la persona antes de abrir el formulario, sin ser una ficha todavía.
 *
 * Viene del directorio de Auth: cédula, nombre y **correo**. Nada más, y es deliberado —
 * Auth no conoce el área, el tipo de contrato ni el teléfono, y precargarlos con un valor
 * por defecto haría que alguien los diera por buenos sin mirarlos. El del contrato decide
 * si esa persona puede salir de noche (RN-26).
 *
 * EL CORREO SÍ SE PRECARGA, DESDE EL 2026-09-01, y no contradice lo anterior: **Auth lo
 * conoce**, es el mismo dato y viene ya escrito. Lo que no se precarga es lo que Auth
 * ignora; teclear a mano algo que el directorio acaba de entregar es la misma copia
 * manual que el paso 1 vino a suprimir. Llega editable, como el resto.
 */
export type PrecargaFuncionario = {
  cedula: string;
  apellidos: string;
  nombres: string;
  correo: string;
};

type ModalFuncionarioProps = {
  abierto: boolean;
  /** Con ficha se edita; sin ella se da de alta. */
  funcionario: Funcionario | null;
  /**
   * Valores de partida para un alta que nace del directorio de Auth. 2026-08-21.
   *
   * **Todos editables**, incluida la cédula: los apellidos y nombres salen de partir el
   * nombre único de Auth con una heurística —dos primeras palabras como apellidos— que
   * falla con los apellidos compuestos. Quien da de alta lo confirma mirándolo.
   */
  precarga?: PrecargaFuncionario | null;
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LAS ÁREAS QUE QUIEN MIRA PUEDE DAR DE ALTA. 2026-09-01, tarde.
   *
   * El negocio repartió el maestro por áreas: el administrador de la DMIP crea «Unidad de
   * Operativos», «Inspector General» e «Inspector Técnico»; **«Personal de Instrucción» es
   * solo del DMIT**. Ofrecer las cuatro a todos sería ofrecer un 403 al pulsar Guardar.
   *
   * LLEGA DEL SERVIDOR Y COMO PROPIEDAD, no se deduce aquí ni se consulta aquí: la
   * correspondencia área → dirección y el reparto viven los dos en `t_rol_direccion` y
   * `ROL_DEL_AREA`, y este componente es presentacional. Así la prueba fija el
   * comportamiento pasando una lista, sin simular la red.
   *
   * VACÍA MIENTRAS LA RESPUESTA NO LLEGA, y es deliberado: un desplegable que nace con las
   * cuatro haría que un alta rápida cayera en un área ajena si alguien fuera más rápido
   * que la red. Es el mismo criterio que tenía la lista de direcciones.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  areasQueGestiona: AreaPersonal[];
  /** Catálogo de zonales para el personal de la DMIP. 2026-09-21. Vacío mientras no llega. */
  zonales?: Zonal[];
  guardando: boolean;
  /** Mensaje del servidor tras un rechazo. Se muestra tal cual. */
  aviso: string | null;
  onGuardar: (valores: ValoresFuncionario) => void;
  onCancelar: () => void;
};

/**
 * El campo Zonal, OPCIONAL, que solo se pinta para el personal de la DMIP (OPERATIVOS/GENERAL/
 * TECNICO). 2026-09-21. Vive en su propio componente porque necesita leer `values.area` de Formik
 * y el `<Form>` de arriba no expone los valores. Para Instrucción no aparece: su zonal la fija la
 * matriz. Se puede dejar sin elegir.
 */
const CampoZonal: FC<{ zonales: Zonal[] }> = ({ zonales }) => {
  const { values } = useFormikContext<ValoresFuncionario>();
  if (!AREAS_CON_ZONAL.includes(values.area)) return null;

  return (
    <Field
      name="zonalId"
      component={SelectInput}
      label="Zonal"
      options={zonales.map((zonal) => ({
        value: String(zonal.id),
        label: zonal.nombre,
      }))}
    />
  );
};

const ModalFuncionario: FC<ModalFuncionarioProps> = ({
  abierto,
  funcionario,
  precarga = null,
  areasQueGestiona,
  zonales = [],
  guardando,
  aviso,
  onGuardar,
  onCancelar,
}) => {
  if (!abierto) return null;

  // La ficha manda sobre la precarga: al editar no hay nada que proponer, ya está escrito.
  const iniciales: ValoresFuncionario = {
    cedula: funcionario?.cedula ?? precarga?.cedula ?? "",
    apellidos: funcionario?.apellidos ?? precarga?.apellidos ?? "",
    nombres: funcionario?.nombres ?? precarga?.nombres ?? "",
    telefono: funcionario?.telefono ?? "",
    // La ficha manda; si no la hay, lo que Auth sepa de esa persona.
    correo: funcionario?.correo ?? precarga?.correo ?? "",
    cargo: funcionario?.cargo ?? "",
    /*
      AL DAR DE ALTA NACE EN LA PRIMERA QUE SE ALCANZA, no en `GENERAL` fija: para el
      administrador del DMIT, `GENERAL` es de otro departamento y el formulario habría
      nacido con un valor que el servidor rechaza.
    */
    area: funcionario?.area ?? areasQueGestiona[0],
    tipoContrato: funcionario?.tipoContrato ?? "NOMBRAMIENTO",
    // Zonal como texto para el `<select>`. La ficha manda; si no hay, vacío (se elige).
    zonalId: funcionario?.zonalId != null ? String(funcionario.zonalId) : "",
  };

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta={funcionario ? "Editar funcionario" : "Nuevo funcionario"}
      ancho="2xl"
      onCerrar={guardando ? undefined : onCancelar}
      /*
        EL ANTETÍTULO DICE EN QUÉ PASO SE ESTÁ, y solo cuando hay dos.
        Al editar no hay recorrido: hay una ficha y se corrige.
      */
      antetitulo={
        funcionario
          ? "Ficha de personal"
          : precarga
            ? "Nuevo funcionario · paso 2 de 2"
            : "Nuevo funcionario · registro a mano"
      }
      titulo={
        funcionario
          ? `Editar a ${funcionario.apellidos} ${funcionario.nombres}`
          : precarga
            ? `Complete la ficha de ${precarga.nombres} ${precarga.apellidos}`
            : "Complete la ficha"
      }
      /*
        BOTONES AL PIE PERSISTENTE (ver `MarcoModal`). Como esta ventana envía con Formik,
        el botón de guardar va asociado al `<form>` por su `id` (`form="form-funcionario"`):
        así puede vivir fuera del formulario —en el pie— y seguir disparando el `onSubmit`.
      */
      pie={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="form-funcionario"
            className="btn btn-primary btn-sm"
            disabled={guardando}
          >
            {guardando ? (
              <>
                <span
                  className="loading loading-spinner loading-sm"
                  aria-hidden="true"
                />
                Guardando…
              </>
            ) : (
              "Guardar"
            )}
          </button>
        </div>
      }
    >
        {/*
          SE AVISA DE QUÉ ES PROPUESTA Y QUÉ HAY QUE PONER, y se avisa antes de capturar.

          Auth guarda el nombre en un solo campo, así que apellidos y nombres salen de
          partirlo por posición: con un apellido compuesto sale mal. Y hay tres datos que
          Auth no conoce, uno de los cuales decide si esa persona puede salir de noche.
        */}
        {!funcionario && precarga && (
          <div
            className="alert alert-info mb-4"
            role="status"
          >
            <span className="text-xs">
              La cédula, el nombre y el correo vienen de Auth central.{" "}
              <strong>Revise cómo quedaron partidos</strong> los apellidos y los
              nombres. El área, el tipo de contrato y el teléfono no los conoce
              Auth: complételos aquí.
            </span>
          </div>
        )}

        {aviso && (
          <div
            className="alert alert-error mb-4"
            role="alert"
          >
            <span>{aviso}</span>
          </div>
        )}

        <Formik<ValoresFuncionario>
          initialValues={iniciales}
          enableReinitialize
          validationSchema={esquemaFuncionario}
          onSubmit={onGuardar}
        >
          <Form
            id="form-funcionario"
            className="flex flex-col gap-3"
          >
            <EnfocarPrimerError />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                name="cedula"
                component={TextInput}
                label="Cédula"
                required
                placeholder="1712345678"
                disabled={Boolean(funcionario)}
              />
              <Field
                name="telefono"
                component={PhoneInput}
                label="Teléfono"
                placeholder="0999999999"
              />
              <Field
                name="apellidos"
                component={TextInput}
                label="Apellidos"
                required
              />
              <Field
                name="nombres"
                component={TextInput}
                label="Nombres"
                required
              />
              {/*
                EL CORREO NO ES OBLIGATORIO, igual que el teléfono. El maestro se
                administra el día que la persona entra, no el día que Sistemas le crea la
                cuenta; exigirlo bloquearía el alta de quien todavía no lo tiene.

                `EmailInput` es del navegador —`type="email"`, teclado adecuado en táctil— y
                **no** es la validación: ésa la hace el servidor con `esCorreoValido`, y su
                mensaje se muestra tal cual (regla 7).
              */}
              <Field
                name="correo"
                component={EmailInput}
                label="Correo"
                placeholder="nombre.apellido@quito.gob.ec"
              />
              <Field
                name="cargo"
                component={TextInput}
                label="Cargo"
                placeholder="Agente de control metropolitano"
              />
              <Field
                name="area"
                component={SelectInput}
                label="Área"
                required
                options={areasQueGestiona.map((area) => ({
                  value: area,
                  label: NOMBRE_AREA[area],
                }))}
              />
              {/* Zonal: solo para el personal de la DMIP; para Instrucción no aparece. */}
              <CampoZonal zonales={zonales} />
              {/*
                ═══════════════════════════════════════════════════════════════════
                AQUÍ HABÍA UN CAMPO «DIRECCIÓN», Y SE RETIRÓ EL 2026-09-01.

                `func_direccion` **sigue existiendo y sigue decidiendo** qué departamento
                ve la ficha y quién le registra una ausencia (PER-09). Lo que se quitó es
                preguntarla: la **deduce el servidor del área**, con el mismo mapa que ya
                declaraba desde siempre a qué departamento pertenece cada área.

                POR QUÉ SOBRABA. Pedía dos veces el mismo hecho, y ofrecía nombres de ROL
                —«DMIP Operativos»— bajo una etiqueta que decía «Dirección»: quien lo leía
                entendía que le estaba dando un acceso al sistema al funcionario, que es
                justo lo que no hacía. Y al ser independiente del área permitía guardar a
                alguien de OPERATIVOS en el maestro del DMIT, donde nadie lo habría visto.

                NO SE ACOTAN LAS ÁREAS POR EL ALCANCE, y conviene saber por qué no hace
                falta hoy: esta pantalla es de `ADMINISTRADOR_DMIP`, que administra las
                cuatro direcciones. El día que se abra a los otros dos administradores
                habrá que ofrecer solo las áreas de lo que cada uno alcanza, o el servidor
                responderá 403 al guardar. Esa lista tendría que venir del servidor y no
                de un mapa escrito aquí: el reparto vive en `t_rol_direccion`.
                ═══════════════════════════════════════════════════════════════════
              */}
              <div className="flex flex-col">
                <Field
                  name="tipoContrato"
                  component={SelectInput}
                  label="Tipo de contrato"
                  required
                  options={CONTRATOS.map((contrato) => ({
                    value: contrato,
                    label: NOMBRE_CONTRATO[contrato],
                  }))}
                />
                {/* RN-26 dicha donde se decide, no en un manual que nadie abre. */}
                <span className="text-xs text-base-content/70">
                  De este dato depende si la persona puede salir de noche o en
                  fin de semana.
                </span>
              </div>
            </div>
          </Form>
        </Formik>
    </MarcoModal>
  );
};

export default ModalFuncionario;
