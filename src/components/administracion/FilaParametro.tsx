/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Ventanas y parámetros
 * Archivo: FilaParametro.tsx
 * Responsabilidad: Una fila de parámetro: qué es, su control según el tipo, su rango y estado, y
 *                  quién lo cambió por última vez.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-24
 *
 * SIN «GUARDAR» PROPIO (rediseño 2026-10-24, prototipo CARGA3): lo escrito va al borrador de la
 * página y se guarda con la barra «Guardar cambios», todo junto. «↺ Restaurar a …» pone el valor de
 * siembra en el borrador; tampoco guarda solo.
 *
 * El control sigue al tipo: hora (`ui/TimeField`: se escribe en «HH:mm», que es lo que viaja, y
 * debajo se lee en 12 h), lista (`ui/Select` con las `opciones` del servidor), número con su unidad
 * o texto libre (`ui/Input`). El motivo de un valor no admisible sale de `motivoDeRechazo`, que
 * aplica el rango que el propio servidor declaró.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import TimeField from "../ui/TimeField.tsx";

import type { ParametroPolitica } from "../../interfaces/Administracion.ts";
import {
  entradaDe,
  estaModificado,
  sinConfigurar,
  textoUltimaModificacion,
} from "../../utils/catalogoParametros.util.ts";
import {
  descripcionDeRango,
  esClaveDeHora,
  motivoDeRechazo,
} from "../../utils/parametro.util.ts";

type FilaParametroProps = {
  parametro: ParametroPolitica;
  /** El valor que se ve: el del borrador o el guardado. */
  valor: string;
  onCambiar: (valor: string) => void;
  /** El rechazo del servidor para esta clave en el último guardado. */
  errorServidor?: string;
  deshabilitado: boolean;
  /** Recién guardada: verde unos segundos. */
  resaltada: boolean;
};

const FilaParametro: FC<FilaParametroProps> = ({
  parametro,
  valor,
  onCambiar,
  errorServidor,
  deshabilitado,
  resaltada,
}) => {
  const entrada = entradaDe(parametro.clave);
  const cambiado = valor !== parametro.valor;
  const motivo = cambiado ? motivoDeRechazo(parametro, valor) : null;
  const error = motivo ?? errorServidor ?? null;
  const id = `parametro-${parametro.clave}`;
  const idAyuda = `${id}-ayuda`;
  const modificado = estaModificado(parametro, valor);
  const restaurable =
    parametro.valorSiembra !== null && valor.trim() !== parametro.valorSiembra;
  const etiquetaOtros =
    entrada.grupo === "otros" && entrada.etiqueta === parametro.clave;

  const atributos = {
    id,
    "aria-label": entrada.etiqueta,
    "aria-describedby": idAyuda,
    disabled: deshabilitado,
    error: Boolean(error),
    compacto: true,
  };

  const control = parametro.opciones ? (
    <Select
      {...atributos}
      value={valor}
      onChange={(evento) => onCambiar(evento.target.value)}
    >
      {/* Un valor guardado fuera de la lista se sigue viendo (y se rechaza al guardar). */}
      {!parametro.opciones.includes(valor) && (
        <option value={valor}>{valor}</option>
      )}
      {parametro.opciones.map((opcion) => (
        <option key={opcion} value={opcion}>
          {opcion}
        </option>
      ))}
    </Select>
  ) : esClaveDeHora(parametro.clave) ? (
    // Hora en «HH:mm» (lo que viaja), con su lectura en 12 h debajo.
    <TimeField
      id={id}
      aria-label={entrada.etiqueta}
      aria-describedby={idAyuda}
      valor={valor}
      onCambio={onCambiar}
      error={Boolean(error)}
      deshabilitado={deshabilitado}
    />
  ) : (
    <Input
      {...atributos}
      type="text"
      inputMode={
        parametro.tipo === "ENTERO"
          ? "numeric"
          : parametro.tipo === "DECIMAL"
            ? "decimal"
            : undefined
      }
      value={valor}
      onChange={(evento) => onCambiar(evento.target.value)}
    />
  );

  return (
    <tr
      className={
        resaltada ? "bg-exito-fondo" : cambiado ? "bg-aviso-fondo" : undefined
      }
      data-clave={parametro.clave}
    >
      {/* La descripción se parte en varias líneas: no se acorta. */}
      <td className="align-top whitespace-normal">
        <label htmlFor={id} className="block font-semibold text-app-strong">
          {etiquetaOtros ? parametro.descripcion : entrada.etiqueta}
        </label>
        <span className="app-id block">{parametro.clave}</span>
        {!etiquetaOtros && (
          <span className="block text-xs text-ayuda">
            {parametro.descripcion}
          </span>
        )}
        {entrada.afecta.length > 0 && (
          <span className="block text-xs text-ayuda">
            Afecta: {entrada.afecta.join(", ")}
          </span>
        )}
      </td>

      <td className="align-top">
        <div className="flex items-start gap-2">
          {control}
          {parametro.unidad && (
            <span className="whitespace-nowrap pt-1.5 text-xs text-ayuda">
              {parametro.unidad}
            </span>
          )}
        </div>
        {error ? (
          <span
            id={idAyuda}
            className="ds-field-error mt-1 block"
            role="alert"
          >
            {error}
          </span>
        ) : (
          <span id={idAyuda} className="ds-field-ayuda mt-1 block">
            {descripcionDeRango(parametro)}
          </span>
        )}
      </td>

      <td className="align-top">
        <div className="flex flex-wrap items-center gap-1">
          {cambiado && <Badge variante="warning">Sin guardar</Badge>}
          {modificado && <Badge variante="outline">Modificado</Badge>}
          {sinConfigurar(valor) && (
            <Badge variante="warning">Sin configurar</Badge>
          )}
        </div>
        {restaurable && (
          <Button
            variante="ghost"
            tamano="sm"
            tooltip={`Valor de siembra: ${parametro.valorSiembra}`}
            deshabilitado={deshabilitado}
            aria-label={`Restaurar ${entrada.etiqueta} a su valor de siembra ${parametro.valorSiembra}`}
            onClick={() => onCambiar(parametro.valorSiembra as string)}
          >
            ↺ Restaurar a {parametro.valorSiembra}
          </Button>
        )}
      </td>

      <td className="align-top whitespace-normal text-xs text-ayuda">
        {textoUltimaModificacion(parametro)}
      </td>
    </tr>
  );
};

export default FilaParametro;
