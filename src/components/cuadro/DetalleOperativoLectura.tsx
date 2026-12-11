/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Detalle del operativo
 * Archivo: DetalleOperativoLectura.tsx
 * Responsabilidad: El cajón «Detalle del operativo» («Ver» y «Ver detalle» de Registro de operativo
 *                  y Mis operativos): solo los datos registrados, sin controles.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-27
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * MIRAR NO ES EDITAR CON TODO APAGADO (2026-10-27). Hasta hoy el detalle era el formulario de
 * edición dentro de un `fieldset` deshabilitado: se veían el buscador, las pestañas por área, los
 * «+ Agregar» apagados, el paginador, «Completar con…» y «Ver reparto de carga». Aquí solo está lo
 * registrado.
 *
 * FICHA DE SOLO LECTURA (2026-10-28). Mismos datos, otra presentación: cada sección es una tarjeta.
 * Desde el 2026-11-26 (Design System de Ejecución) es la `ui/Card` de todos los cajones, con su
 * título en mayúsculas; el aspecto propio (`--app-detalle-*`) se retiró.
 *
 * | Bloque | Qué dice |
 * |---|---|
 * | Resumen | tres tarjetas: horario, lugar (zonal y punto) y personal (personas y códigos) |
 * | Aviso | «Transporte pendiente…» si hace falta vehículo y la DAF aún no asigna conductor |
 * | Personal asignado | avatar con iniciales, nombre, cargo · teléfono, trámite y horario |
 * | Lugar y control | zonal, punto de encuentro, instituciones y tipo de control (2×2) |
 * | Transporte | el estado junto al título; requerido, conductor y placa |
 * | Observaciones | las notas (`NotasObservacion`) o «Sin observaciones» |
 *
 * Lo vacío se lee «—». El horario, como en las tablas, «08H00 a 16H30» (2026-12-04). Con
 * «Propios medios» u «Otra institución», Conductor y Placa dicen «—» y no hay aviso: el tipo ya se
 * lee en «Requerido». «Sin asignar» va en ámbar y con su palabra (regla 6). El pie dice quién lo
 * registró y, debajo, cuándo; «Editar» aparece solo si la página lo pasa (`onEditar`): fila propia
 * con la ventana y el cuadro abiertos. Abre el mismo camino que el «Editar» de la fila.
 *
 * LA PATRULLA ES UN REGISTRO CON VARIOS CÓDIGOS (2026-10-27). Con `grupo` (los códigos del mismo
 * `grupoRegistro`), el título es «Detalle de patrulla» y debajo van todos los identificadores; el
 * UUID del registro no se muestra. «Personal asignado» lista a la gente de TODOS los códigos, cada
 * persona con el identificador del suyo, y el horario del resumen es la envolvente de los códigos.
 * Lugar, control, transporte y notas son los del código abierto: son los generales del registro,
 * comunes a todo el lote.
 *
 * EL REGISTRO POR ZONAS DEL 8 ES UN SOLO OPERATIVO (2026-10-31). Con `grupo` y `esZonaPrincipal`, el
 * título es «Detalle del operativo» y el subtítulo el rango «IG-001 a IG-011» (nunca el UUID); la
 * persona, el horario y el transporte van una vez, y «Lugar y control» se parte en una sección por
 * zona —zonal, punto, tipo, instituciones y su rango de códigos—, la principal primero.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

import { transporteVisible } from "../../utils/estadoTransporte.util.ts";
import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import NotasObservacion from "../common/NotasObservacion.tsx";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Card from "../ui/Card.tsx";
import Drawer from "../ui/Drawer.tsx";
import ModalButton from "../ui/ModalButton.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import ChipFormulario from "./ChipFormulario.tsx";
import { formatHorarioOperativo, horarioOperativoDeTexto } from "../../utils/horarioOperativo.util.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";
import { envolventeDeHorarios } from "../../utils/horario.util.ts";
import {
  SIN_TELEFONO,
  filasDePersonal,
  nombreEstadoDeFila,
  tiposDelOperativo,
  valorDeColumna,
} from "../../utils/listadoOperativos.util.ts";
import { notasDe } from "../../utils/notasDeTabla.util.ts";
import { fechaDeNota } from "../../utils/notasOperativo.util.ts";
import { compactarIdentificadores } from "../../utils/rangoIdentificadores.util.ts";
import {
  bloquesDeZona,
  esRegistroPorZonas,
  tieneVariasZonas,
} from "../../utils/zonasDelBloque.util.ts";
import { DISTINTIVO_EXCLUSIVO, nombreTipoTransporte } from "../../utils/tipoTransporte.util.ts";

/** Lo que se lee en un campo sin dato. */
const VACIO = "—";

/** Colores suaves de los avatares (familias tenues del DS), alternados por posición. */
const COLORES_AVATAR = [
  "bg-info-fondo text-info-texto",
  "bg-exito-fondo text-exito-texto",
  "bg-aviso-fondo text-aviso-texto",
  "bg-neutro-fondo text-neutro-texto",
];

type DetalleOperativoLecturaProps = {
  operativo: Operativo;
  onCerrar: () => void;
  /**
   * Los códigos de la patrulla (mismo `grupoRegistro`, por identificador), incluido `operativo`.
   * Con más de uno, el detalle es el de la patrulla entera.
   */
  grupo?: Operativo[];
  /** Aviso de la pantalla al principio del cuerpo (ventana o cuadro cerrados). */
  avisoContexto?: ReactNode;
  /** Solo con permiso y ventana abierta: cierra el detalle y abre la edición. */
  onEditar?: () => void;
};

/** Una sección: la tarjeta del DS con su título; `accion` va a la derecha del título. */
const Seccion: FC<{
  titulo: string;
  accion?: ReactNode;
  children: ReactNode;
}> = ({ titulo, accion, children }) => (
  <Card titulo={titulo} accion={accion}>
    {children}
  </Card>
);

/** Un par rótulo/valor: rótulo de 11 px gris en mayúsculas, valor de 13 px. */
const Par: FC<{ rotulo: string; children: ReactNode }> = ({ rotulo, children }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-xs font-semibold uppercase tracking-wide text-app-muted">
      {rotulo}
    </dt>
    <dd className="min-w-0 break-words text-13 text-app-strong">{children}</dd>
  </div>
);

/** Una tarjeta pequeña del resumen: icono y rótulo, valor principal y, si la hay, una línea debajo. */
const TarjetaResumen: FC<{
  rotulo: string;
  icono: NombreIcono;
  valor: string;
  detalle?: string;
}> = ({ rotulo, icono, valor, detalle }) => (
  <div className="min-w-0" data-tarjeta-resumen>
    <Card>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-app-muted" data-rotulo-resumen>
          <Iconos nombre={icono} />
          {rotulo}
        </span>
        <span className="break-words text-13 font-bold text-app-strong" title={valor}>
          {valor}
        </span>
        {detalle && (
          <span className="break-words text-xs text-app-muted" title={detalle}>
            {detalle}
          </span>
        )}
      </div>
    </Card>
  </div>
);

/** Una lista de textos separados por coma, o «—». */
const lista = (textos: (string | null | undefined)[]): string => {
  const conDato = textos.filter((texto): texto is string => Boolean(texto?.trim()));
  return conDato.length > 0 ? conDato.join(", ") : VACIO;
};

/**
 * Las iniciales del avatar: primer nombre + primer apellido. El maestro escribe «APELLIDOS
 * NOMBRES» (dos apellidos con tres palabras o más, como `partirNombre`), así que el primer nombre
 * es la tercera palabra, o la segunda si solo hay dos.
 */
const inicialesDe = (nombre: string): string => {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "";
  const primerNombre = partes.length > 2 ? partes[2] : partes[1];
  return `${primerNombre?.[0] ?? ""}${partes[0][0]}`.toUpperCase();
};

const DetalleOperativoLectura: FC<DetalleOperativoLecturaProps> = ({
  operativo,
  onCerrar,
  grupo,
  avisoContexto,
  onEditar,
}) => {
  const codigos = grupo && grupo.length > 1 ? grupo : [operativo];
  // Registro por zonas (2026-10-31): un operativo con varios códigos, uno por zona y unidad. Desde
  // el 2026-11-06 TODO registro por zonas, con 1 o N zonas y 1 o N códigos.
  const porZonas = esRegistroPorZonas(operativo);
  const zonas = porZonas
    ? bloquesDeZona(codigos, {
        zonal: (codigo) => valorDeColumna(codigo, "zonal"),
        punto: (codigo) => lista([codigo.puntoEncuentro?.nombre ?? codigo.puntoLibre]),
        tipo: (codigo) => lista([...tiposDelOperativo(codigo), codigo.tipoLibre]),
        instituciones: (codigo) =>
          lista(codigo.instituciones.map((institucion) => institucion.sigla)),
        identificador: (codigo) => codigo.identificador,
        esPrincipal: (codigo) => codigo.esZonaPrincipal,
      })
    : [];
  const esPatrulla = codigos.length > 1 && !porZonas;
  // «Zona principal» y «Zona N ·» solo dicen algo entre varias zonas.
  const variasZonas = tieneVariasZonas(zonas);
  const textoZonas = `${zonas.length} ${zonas.length === 1 ? "zona" : "zonas"}`;
  const textoCodigos = `${codigos.length} ${codigos.length === 1 ? "código" : "códigos"}`;
  // Cada persona con el código al que va: en la patrulla se pinta su identificador. En el registro
  // por zonas es UNA persona: se lista una vez.
  const personas = (porZonas ? [codigos[0]] : codigos).flatMap((codigo) =>
    codigo.personal.length > 0
      ? filasDePersonal(codigo).map((fila, indice) => ({
          ...fila,
          identificador: codigo.identificador,
          persona: codigo.personal[indice],
        }))
      : [],
  );
  const asignados = operativo.transporteAsignado ?? [];
  // «Propios medios» u «Otra institución»: no hay conductor que esperar, y el tipo ya se lee arriba.
  const sinVehiculo =
    valorDeColumna(operativo, "conductor") !== "" ||
    operativo.tipoTransporte === "PROPIOS_MEDIOS";
  const transportePendiente = !sinVehiculo && asignados.length === 0;
  const estado = nombreEstadoDeFila(operativo);
  const notas = notasDe(operativo);
  const registradoPor = operativo.registradoPor ?? operativo.creadoPorRol.replace(/_/g, " ");
  // «28/10/2026 · 9:05 AM»: la fecha y la hora de Quito, separadas por un punto medio.
  const registradoEn = Number.isNaN(Date.parse(operativo.creadoEn))
    ? ""
    : fechaDeNota(operativo.creadoEn).replace(" ", " · ");

  // El horario del resumen: la envolvente de los códigos (en un operativo suelto, la suya); sin
  // horas legibles, el texto del servidor o «—».
  const envolvente = envolventeDeHorarios(codigos);
  const horario = envolvente
    ? formatHorarioOperativo(envolvente.horaInicio, envolvente.horaFin)
    : operativo.horario
      ? horarioOperativoDeTexto(operativo.horario)
      : VACIO;
  const zonales = lista(operativo.zonales.map((zonal) => zonal.nombre));
  const punto = lista([operativo.puntoEncuentro?.nombre ?? operativo.puntoLibre]);

  /** Conductor o placa: lo asignado, «Sin asignar» en ámbar o «—» sin vehículo de la DAF. */
  const celdaTransporte = (valor: (par: (typeof asignados)[number]) => string, mono = false) => {
    if (asignados.length > 0) {
      return asignados.map((par, indice) => (
        <span key={`${par.conductor}-${indice}`} className={`block${mono ? " app-id" : ""}`}>
          {valor(par)}
        </span>
      ));
    }
    // Tarjeta (sistema de diseño, 2026-11-14): «Propios medios» / «No se activa» neutros y
    // «Sin asignar» como insignia de advertencia, con el criterio único de `transporteVisible`.
    const visible = transporteVisible({
      tipoTransporte: operativo.tipoTransporte,
      estadoTransporte: operativo.estadoTransporte,
    });
    if (sinVehiculo && visible.tono !== "neutro") return VACIO;
    const texto = mono ? visible.placa : visible.conductor;
    if (visible.tono === "exito") return <span className={mono ? "app-id" : undefined}>{texto}</span>;
    return <Badge variante={visible.tono === "aviso" ? "warning" : "ghost"}>{texto}</Badge>;
  };

  return (
    <Drawer
      abierto
      ancho="sm"
      modo="lectura"
      titulo="Detalle del operativo"
      subtitulo={
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="app-id">
            {porZonas
              ? compactarIdentificadores(codigos.map((codigo) => codigo.identificador))
              : codigos.map((codigo) => codigo.identificador).join(" · ")}
          </span>
          <ChipFormulario operativo={operativo} />
        </span>
      }
      onCerrar={onCerrar}
      extraPie={
        <div role="status" className="flex min-w-0 flex-col text-sm leading-tight text-app-muted">
          <span>
            Registrado por{" "}
            <strong className="font-semibold text-app-strong">{registradoPor}</strong>
          </span>
          {registradoEn && <span className="text-xs">{registradoEn}</span>}
        </div>
      }
      accionesPie={
        onEditar && (
          <ModalButton accion="guardar" icono="editar" onClick={onEditar}>
            Editar
          </ModalButton>
        )
      }
    >
      <div className="flex flex-col gap-3" data-detalle-operativo={operativo.id}>
        {avisoContexto}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Resumen" role="group">
          <TarjetaResumen rotulo="Horario" icono="horario" valor={horario} />
          <TarjetaResumen
            rotulo="Lugar"
            icono="lugar"
            valor={porZonas ? (zonas[0]?.zonal ?? VACIO) : zonales}
            detalle={
              porZonas ? (variasZonas ? `Principal · ${textoZonas}` : zonas[0]?.punto) : punto
            }
          />
          <TarjetaResumen
            rotulo="Personal"
            icono="personal"
            valor={`${personas.length} ${personas.length === 1 ? "persona" : "personas"}`}
            detalle={
              porZonas
                ? `${textoCodigos} · ${textoZonas}`
                : textoCodigos
            }
          />
        </div>

        {transportePendiente && (
          <Alert variante="warning">
            <strong>Transporte pendiente:</strong> la DAF todavía no asigna conductor ni vehículo.
          </Alert>
        )}

        <Seccion titulo="Personal asignado">
          {personas.length === 0 ? (
            <p className="text-13 text-app-muted">Sin personal asignado.</p>
          ) : (
            <ul
              className="flex flex-col"
              aria-label="Personal asignado"
            >
              {personas.map((fila, posicion) => {
                const { persona } = fila;
                const tramite = persona.tramiteInspeccion;
                const sinTelefono = fila.telefono === SIN_TELEFONO;
                return (
                  <li
                    key={`${fila.identificador}-${persona.funcionarioId}`}
                    className="flex items-center gap-3 border-t border-base-300 py-2.5 first:border-t-0 first:pt-0 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        COLORES_AVATAR[posicion % COLORES_AVATAR.length]
                      }`}
                    >
                      {inicialesDe(persona.nombre)}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      {esPatrulla && (
                        <span className="app-id text-xs">{fila.identificador}</span>
                      )}
                      <span className="break-words text-13 font-bold text-app-strong">
                        {persona.nombre}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-app-muted">
                        {fila.cargo && <span>{fila.cargo}</span>}
                        {fila.cargo && <span aria-hidden="true">·</span>}
                        <span
                          className={`font-mono ${sinTelefono ? "text-app-disabled" : "text-app-label"}`}
                        >
                          ☎ {fila.telefono}
                        </span>
                      </span>
                      {tramite && (
                        <span className="mt-0.5 flex flex-wrap gap-1">
                          <Badge variante="info">
                            Trámite <span className="app-id ml-1">{tramite.codigoTramite}</span>
                          </Badge>
                          {[tramite.nroSitra && `SITRA ${tramite.nroSitra}`, tramite.predio]
                            .filter(Boolean)
                            .map((parte) => (
                              <span key={parte} className="text-xs text-app-muted">
                                {parte}
                              </span>
                            ))}
                        </span>
                      )}
                    </div>
                    <Badge variante="outline" className="shrink-0">
                      {horarioOperativoDeTexto(fila.horario)}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Seccion>

        {porZonas ? (
          zonas.map((zona, indice) => (
            <Seccion
              key={zona.clave}
              titulo={variasZonas ? `Zona ${indice + 1} · ${zona.zonal}` : zona.zonal}
              accion={
                variasZonas && zona.esPrincipal ? (
                  <Badge variante="outline">Zona principal</Badge>
                ) : undefined
              }
            >
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
                <Par rotulo="Punto de encuentro">{zona.punto}</Par>
                <Par rotulo="Tipo de control">{zona.tipo}</Par>
                <Par rotulo="Institución">{zona.instituciones}</Par>
                <Par rotulo="Códigos">
                  {`${compactarIdentificadores(zona.filas.map((codigo) => codigo.identificador))} · ${zona.filas.length} ${zona.filas.length === 1 ? "código" : "códigos"}`}
                </Par>
              </dl>
            </Seccion>
          ))
        ) : (
        <Seccion titulo="Lugar y control">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            <Par rotulo="Zonal">{zonales}</Par>
            <Par rotulo="Punto de encuentro">{punto}</Par>
            <Par rotulo="Institución">
              {lista(operativo.instituciones.map((institucion) => institucion.sigla))}
            </Par>
            <Par rotulo="Tipo de control">
              {lista([...tiposDelOperativo(operativo), operativo.tipoLibre])}
            </Par>
          </dl>
        </Seccion>
        )}

        <Seccion
          titulo="Transporte"
          accion={
            <StatusBadge estado={estado} />
          }
        >
          <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
            <Par rotulo="Requerido">
              {operativo.tipoTransporte ? (
                <Badge variante="info" className="h-auto whitespace-normal">
                  {`${nombreTipoTransporte(operativo.tipoTransporte)}${
                    operativo.esMacrooperativo ? ` · ${DISTINTIVO_EXCLUSIVO}` : ""
                  }`}
                </Badge>
              ) : (
                VACIO
              )}
            </Par>
            <Par rotulo="Conductor">{celdaTransporte((par) => par.conductor)}</Par>
            <Par rotulo="Placa">{celdaTransporte((par) => par.placa ?? VACIO, true)}</Par>
          </dl>
        </Seccion>

        <Seccion titulo="Observaciones">
          {notas.length > 0 ? (
            <NotasObservacion
              notas={notas}
              variante="lista"
              modo="lectura"
              max={notas.length}
              etiqueta={`Observaciones de ${operativo.identificador}`}
            />
          ) : (
            <p className="text-13 text-app-muted">Sin observaciones</p>
          )}
        </Seccion>
      </div>
    </Drawer>
  );
};

export default DetalleOperativoLectura;
