/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: CamposConductor.tsx
 * Responsabilidad: Los campos de la ficha del conductor, por secciones. Los comparten el cajón de
 *                  «Flota y garajes» y la ficha que abre «Planificar el día» (D6).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * CONTROLADO Y SIN FORMIK. Quien lo monta guarda los valores y decide qué error se ve (solo tras
 * intentar guardar, salvo la cédula repetida, que se dice en vivo). Así «Flota y garajes» y
 * «Planificar el día» (el mismo `DrawerConductor`) muestran exactamente los mismos campos con las mismas reglas.
 *
 * LA CÉDULA NO SE EDITA: es la llave natural del conductor. Al editar se lee y se copia, pero no
 * se cambia (🔒), como el número y el código en «Formularios del cuadro».
 *
 * EL VEHÍCULO HABITUAL SE PUEDE CAMBIAR PERO NO QUITAR: el servidor rechaza `null`. Por eso
 * «Sin asignar» solo se ofrece a quien todavía no tiene uno. Solo se ofrecen vehículos activos;
 * si el que tiene está dado de baja, aparece rotulado así para que se vea qué hay que cambiar.
 *
 * SIN JORNADA LABORAL NO SE LE ASIGNA TRANSPORTE (2026-10-23, reemplaza al tipo de contrato), y se dice
 * en ámbar (regla 6): no es un error —se puede guardar sin ella—, es una consecuencia que conviene leer.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `Card` por sección, `Field` con `Input` y `Select` del DS
 * (el error y la señal de «Planificar el día» ponen el borde rojo), y el parqueadero en `Toggle`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

import ConstructorPatron from "./ConstructorPatron.tsx";
import Field from "../ui/Field.tsx";
import Iconos from "../common/Iconos.tsx";
import Card from "../ui/Card.tsx";
import Input from "../ui/Input.tsx";
import Select from "../ui/Select.tsx";
import Toggle from "../ui/Toggle.tsx";
import type { Vehiculo } from "../../interfaces/Transporte.ts";
import { descripcionVisible, normalizarPlaca } from "../../utils/flota.util.ts";
import {
  TIPOS_LICENCIA,
  type ValoresConductor,
} from "../../utils/formularioFlota.util.ts";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import { useJornadasLaborales } from "../../hooks/useJornadasLaborales.ts";
import { jornadasElegibles, textoJornada } from "../../utils/jornadaLaboral.util.ts";

/** Campo fijo: se lee y se copia, no se cambia. */
const CAMPO_FIJO = "bg-base-200 text-app-strong cursor-default";

const SECTORES: { valor: ValoresConductor["sector"]; nombre: string }[] = [
  { valor: "NORTE", nombre: "Norte" },
  { valor: "SUR", nombre: "Sur" },
  { valor: "CENTRO", nombre: "Centro" },
  { valor: "VALLE", nombre: "Valle" },
];

/** Sin jornada laboral (2026-10-23, reemplaza al tipo de contrato) no se le asigna transporte. */
const AVISO_SIN_JORNADA =
  "Sin jornada laboral, a este conductor no se le asigna transporte en «Planificar el día».";

type CamposConductorProps = {
  idBase: string;
  valores: ValoresConductor;
  cambiar: <K extends keyof ValoresConductor>(campo: K, valor: ValoresConductor[K]) => void;
  /** El error visible de cada campo (quien monta decide si ya se intentó guardar). */
  errorDe: (campo: keyof ValoresConductor) => string | null;
  esAlta: boolean;
  /** Si el conductor ya tenía vehículo habitual al abrir: entonces no se ofrece «Sin asignar». */
  teniaVehiculo: boolean;
  vehiculos: Vehiculo[];
  /**
   * Campos que la ficha de «Planificar el día» señala como faltantes al abrir: borde de error y
   * «Falta este dato». Se apaga en cuanto el campo cambia (lo decide quien monta).
   */
  senalado?: (campo: keyof ValoresConductor) => boolean;
  /**
   * «Nuevo conductor» desde Auth central (2026-12-01): la persona elegida. Cédula y nombre llegan de
   * Auth y no se editan; «Cambiar persona» vuelve al paso 1. Sin ella, el alta es manual.
   */
  desdeAuth?: { dependencia: string | null; telefonoPrecargado: boolean; onCambiar: () => void } | null;
};

/** La ayuda de cédula y nombre cuando vienen de Auth. */
const AYUDA_DESDE_AUTH = "Desde Auth central · no se puede cambiar";

const FALTA = "Falta este dato";

const CamposConductor: FC<CamposConductorProps> = ({
  idBase,
  valores,
  cambiar,
  errorDe,
  esAlta,
  teniaVehiculo,
  vehiculos,
  senalado = () => false,
  desdeAuth = null,
}) => {
  // De Auth: cédula y nombre fijos, como en la edición.
  const fijoDeAuth = Boolean(desdeAuth);
  const cedulaEditable = esAlta && !fijoDeAuth;
  const id = (campo: keyof ValoresConductor) => `${idBase}-${campo}`;
  const invalido = (campo: keyof ValoresConductor) =>
    Boolean(errorDe(campo)) || senalado(campo);
  const senal = (campo: keyof ValoresConductor): ReactNode =>
    senalado(campo) ? <span className="text-xs font-medium text-error">{FALTA}</span> : null;

  // Jornada laboral (2026-10-23): las activas, y la actual aunque esté desactivada.
  const { jornadas } = useJornadasLaborales();
  const actualId = valores.jornadaLaboralId ? Number(valores.jornadaLaboralId) : null;
  const elegida = jornadas.find((jornada) => jornada.id === actualId);

  // Activos, y el actual aunque esté de baja: así se ve qué hay que cambiar.
  const elegibles = vehiculos.filter(
    (vehiculo) => vehiculo.activo || String(vehiculo.id) === valores.vehiculoHabitualId,
  );
  const licencias: string[] = [...TIPOS_LICENCIA];
  if (valores.licenciaTipo && !licencias.includes(valores.licenciaTipo)) {
    licencias.push(valores.licenciaTipo);
  }

  return (
    <div className="flex flex-col gap-4">
      {desdeAuth && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-card border border-base-300 bg-base-100 p-3"
          data-persona-auth
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-semibold text-secondary">{valores.nombreCompleto}</span>
            <span className="text-xs text-app-muted">
              <span className="app-id">{valores.cedula}</span>
              {desdeAuth.dependencia ? ` · ${desdeAuth.dependencia}` : ""}
            </span>
          </span>
          <Badge variante="info">Desde Auth central</Badge>
          <Button variante="ghost" tamano="sm" onClick={desdeAuth.onCambiar}>
            Cambiar persona
          </Button>
        </div>
      )}
      <Card titulo="Datos personales">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            vincular={false}
            id={id("cedula")}
            etiqueta="Cédula"
            obligatorio={esAlta}
            error={esAlta ? errorDe("cedula") : null}
            ayuda={fijoDeAuth ? AYUDA_DESDE_AUTH : esAlta ? "10 dígitos. No se podrá cambiar después." : (
              <>
                <Iconos nombre="candado" /> La cédula no se cambia.
              </>
            )}
          >
            <Input
              id={id("cedula")}
              className={`font-mono ${cedulaEditable ? "" : CAMPO_FIJO}`}
              inputMode="numeric"
              placeholder="1712345678"
              maxLength={10}
              value={valores.cedula}
              readOnly={!cedulaEditable}
              aria-readonly={!cedulaEditable}
              disabled={fijoDeAuth}
              aria-invalid={cedulaEditable && invalido("cedula")}
              onChange={(evento) => cambiar("cedula", evento.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Field
            vincular={false}
            id={id("telefono")}
            etiqueta="Teléfono"
            error={errorDe("telefono")}
            ayuda={
              desdeAuth?.telefonoPrecargado
                ? "Precargado desde Personal y disponibilidad; puede editarlo."
                : "Celular: 09 y ocho dígitos."
            }
          >
            <Input
              id={id("telefono")}
              type="tel"
              className="font-mono"
              placeholder="0991234567"
              value={valores.telefono}
              aria-invalid={invalido("telefono")}
              onChange={(evento) => cambiar("telefono", evento.target.value)}
            />
          </Field>
        </div>
        <Field
          vincular={false}
          id={id("nombreCompleto")}
          etiqueta="Apellidos y nombres"
          obligatorio
          error={errorDe("nombreCompleto")}
          ayuda={fijoDeAuth ? AYUDA_DESDE_AUTH : "Se guarda en mayúsculas."}
        >
          <Input
            id={id("nombreCompleto")}
            className={fijoDeAuth ? CAMPO_FIJO : undefined}
            placeholder="APELLIDOS NOMBRES"
            value={valores.nombreCompleto}
            readOnly={fijoDeAuth}
            disabled={fijoDeAuth}
            aria-invalid={invalido("nombreCompleto")}
            onChange={(evento) => cambiar("nombreCompleto", evento.target.value.toUpperCase())}
          />
        </Field>
      </Card>

      <Card titulo="Vehículo y licencia">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            vincular={false}
            id={id("vehiculoHabitualId")}
            etiqueta="Vehículo habitual"
            error={errorDe("vehiculoHabitualId")}
            ayuda={
              teniaVehiculo
                ? "Se puede cambiar por otro, no dejar sin asignar."
                : "Sin él, la DAF no podrá proponerle placa."
            }
          >
            <Select
              id={id("vehiculoHabitualId")}
              value={valores.vehiculoHabitualId}
              onChange={(evento) => cambiar("vehiculoHabitualId", evento.target.value)}
            >
              {!teniaVehiculo && <option value="">Sin asignar</option>}
              {elegibles.map((vehiculo) => (
                <option
                  key={vehiculo.id}
                  value={String(vehiculo.id)}
                >
                  {[normalizarPlaca(vehiculo.placa), descripcionVisible(vehiculo)]
                    .filter(Boolean)
                    .join(" · ")}
                  {vehiculo.activo ? "" : " (dado de baja)"}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            vincular={false}
            id={id("licenciaTipo")}
            etiqueta="Tipo de licencia"
            error={errorDe("licenciaTipo")}
          >
            <Select
              id={id("licenciaTipo")}
              value={valores.licenciaTipo}
              onChange={(evento) => cambiar("licenciaTipo", evento.target.value)}
            >
              <option value="">Sin registrar</option>
              {licencias.map((licencia) => (
                <option
                  key={licencia}
                  value={licencia}
                >
                  Licencia {licencia}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            vincular={false}
            id={id("licenciaVencimiento")}
            etiqueta="Licencia vence"
            ayuda="Sin fecha cuenta en «Sin fechas de documentos»."
          >
            <Input
              id={id("licenciaVencimiento")}
              type="date"
              value={valores.licenciaVencimiento}
              onChange={(evento) => cambiar("licenciaVencimiento", evento.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card titulo="Asignación">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            vincular={false}
            id={id("sector")}
            etiqueta="Sector donde vive"
            senal={senal("sector")}
          >
            <Select
              id={id("sector")}
              error={senalado("sector")}
              value={valores.sector}
              onChange={(evento) =>
                cambiar("sector", evento.target.value as ValoresConductor["sector"])
              }
            >
              <option value="">Sin registrar</option>
              {SECTORES.map((sector) => (
                <option
                  key={sector.valor}
                  value={sector.valor}
                >
                  {sector.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            vincular={false}
            id={id("jornadaLaboralId")}
            etiqueta="Jornada laboral"
            senal={senal("jornadaLaboralId")}
            ayuda={elegida ? textoJornada(elegida) : undefined}
          >
            <Select
              id={id("jornadaLaboralId")}
              error={senalado("jornadaLaboralId")}
              value={valores.jornadaLaboralId}
              onChange={(evento) => cambiar("jornadaLaboralId", evento.target.value)}
            >
              <option value="">Sin jornada</option>
              {jornadasElegibles(jornadas, actualId).map((jornada) => (
                <option
                  key={jornada.id}
                  value={String(jornada.id)}
                >
                  {jornada.activo ? jornada.nombre : `${jornada.nombre} (desactivada)`}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {!valores.jornadaLaboralId && (
          <Alert variante="advertencia">{AVISO_SIN_JORNADA}</Alert>
        )}
      </Card>

      <Card titulo="Patrón de rotación">
        <ConstructorPatron
          id={id("patronRotacion")}
          patron={valores.patronRotacion}
          onCambiar={(patron) => cambiar("patronRotacion", patron)}
          error={errorDe("patronRotacion")}
        />
      </Card>

      <Card titulo="Parqueadero">
        <Toggle
          id={id("parqueaderoAutorizado")}
          etiqueta={<span className="font-semibold text-app-strong">Tiene parqueadero autorizado</span>}
          descripcion="Art. 8: puede llevarse el vehículo a casa al terminar la jornada, con acta vigente, y al día siguiente le corresponde el mismo. Sin él, el vehículo queda en un garaje autorizado."
          checked={valores.parqueaderoAutorizado}
          onChange={(evento) => cambiar("parqueaderoAutorizado", evento.target.checked)}
        />

        {valores.parqueaderoAutorizado && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field
              vincular={false}
              id={id("actaParqueaderoNumero")}
              etiqueta="N.º de acta"
              obligatorio
              error={errorDe("actaParqueaderoNumero")}
              senal={senal("actaParqueaderoNumero")}
            >
              <Input
                id={id("actaParqueaderoNumero")}
                error={senalado("actaParqueaderoNumero")}
                placeholder="ACTA-2026-001"
                value={valores.actaParqueaderoNumero}
                aria-invalid={invalido("actaParqueaderoNumero")}
                onChange={(evento) => cambiar("actaParqueaderoNumero", evento.target.value)}
              />
            </Field>
            <Field
              vincular={false}
              id={id("actaParqueaderoDesde")}
              etiqueta="Vigente desde"
              obligatorio
              error={errorDe("actaParqueaderoDesde")}
              senal={senal("actaParqueaderoDesde")}
            >
              <Input
                id={id("actaParqueaderoDesde")}
                type="date"
                error={senalado("actaParqueaderoDesde")}
                value={valores.actaParqueaderoDesde}
                aria-invalid={invalido("actaParqueaderoDesde")}
                onChange={(evento) => cambiar("actaParqueaderoDesde", evento.target.value)}
              />
            </Field>
            <Field
              vincular={false}
              id={id("actaParqueaderoHasta")}
              etiqueta="Vigente hasta"
              obligatorio
              error={errorDe("actaParqueaderoHasta")}
              senal={senal("actaParqueaderoHasta")}
            >
              <Input
                id={id("actaParqueaderoHasta")}
                type="date"
                error={senalado("actaParqueaderoHasta")}
                value={valores.actaParqueaderoHasta}
                aria-invalid={invalido("actaParqueaderoHasta")}
                onChange={(evento) => cambiar("actaParqueaderoHasta", evento.target.value)}
              />
            </Field>
          </div>
        )}
      </Card>
    </div>
  );
};

export default CamposConductor;
