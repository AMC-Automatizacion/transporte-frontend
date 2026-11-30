/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: VistaPreviaOrden.tsx
 * Responsabilidad: Mostrar a la Dirección lo que recibirá cada funcionario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES LA VERIFICACIÓN DE LOS CASOS 2 Y 3 HECHA PANTALLA.
 *
 * La Dirección emite una orden por cada persona asignada, y cada una lleva **solo su
 * propia asignación**. Esta vista muestra las hojas emitidas una junto a otra
 * precisamente para que se compruebe de un vistazo que **ninguna menciona a las demás**.
 *
 * Sin ella, el aislamiento sería una promesa del backend que nadie mira. Con ella, quien
 * firma la emisión ve exactamente lo que va a entregar.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * «VER DOCUMENTO» DEVUELVE EL MEMORANDO (2026-09-15). Cada tarjeta puede abrir el PDF de esa
 * orden en formato memorando —con los operativos de la persona en el apartado cuarto—. Lo
 * genera el servidor (solo DIRECTOR) y sigue siendo de ESA persona (RN-51). Desde el 2026-11-09
 * estas tarjetas son la vista «lista» de `CajonOrdenesOperativo`, y «Ver documento» REEMPLAZA esa
 * vista dentro del mismo cajón (`onVerDocumento`): ya no abre un segundo cajón encima.
 *
 * DOS HUECOS, DOS CAMINOS DISTINTOS (B9, 2026-10-02). Lo que le falta a una orden se completa en
 * dos sitios, y la tarjeta los separa:
 *   · El CONDUCTOR y la PLACA son los dos únicos campos de la DAF (RN-40). Aquí NO se escriben: si
 *     faltan, «Asignar transporte» ENLAZA a «Planificar el día», donde la DAF los completa.
 *   · Los datos del DOCUMENTO (cargo del destinatario, nº de memorando, firmante…) se completan
 *     dentro de «Ver documento», agrupados por quién los llena. La tarjeta solo RESUME cuántos faltan
 *     —de la persona y de configuración— para que se sepa que hay que abrirlo.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): cada hoja es una `Card`, el estado con su versión un
 * `Badge`, el número oficial en `app-id` y los botones `ui/Button` y `ui/ButtonLink`.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import ButtonLink from "../ui/ButtonLink.tsx";
import Card from "../ui/Card.tsx";
import CamposDeLaOrden from "./CamposDeLaOrden.tsx";
import type { Faltante, OrdenServicio } from "../../interfaces/Documento.ts";
import { DatetimeUtil } from "../../utils/datetime.util.ts";
import { textoFormato } from "../../utils/ordenes.util.ts";

/**
 * La asignación de transporte está incompleta si falta conductor o placa. Son los dos campos de la
 * DAF (RN-40): cuando faltan, la tarjeta ofrece el enlace a «Planificar el día».
 */
const asignacionIncompleta = (orden: OrdenServicio): boolean =>
  !orden.datoAislado.conductor || !orden.datoAislado.placa;

/** Une partes con comas y «y» antes de la última: «1 de la persona, 2 de la plantilla y 3 de configuración». */
const unirEnEspanol = (partes: string[]): string => {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
};

/**
 * Resumen del aviso de borrador, agrupado por quién completa el dato (B9/E21), con los MISMOS cuatro
 * orígenes que el visor (2026-10-08): del funcionario, de la plantilla (datos generales y tabla de
 * control), del firmante y de configuración. El de «cuadro» (NUT) se retiró. El detalle y las acciones
 * viven en el cajón de «Ver documento»; aquí solo se cuenta para dirigir a abrirlo.
 */
const resumenFaltantes = (faltantes: Faltante[]): string => {
  const cuenta = (origen: Faltante["origen"]): number =>
    faltantes.filter((falta) => falta.origen === origen).length;
  const grupos: { origen: Faltante["origen"]; etiqueta: string }[] = [
    { origen: "persona", etiqueta: "del funcionario" },
    { origen: "plantilla", etiqueta: "de la plantilla" },
    { origen: "firmante", etiqueta: "del firmante" },
    { origen: "configuracion", etiqueta: "de configuración" },
  ];
  const partes = grupos
    .map(({ origen, etiqueta }) => ({ n: cuenta(origen), etiqueta }))
    .filter(({ n }) => n > 0)
    .map(({ n, etiqueta }) => `${n} ${etiqueta}`);
  return `Borrador: faltan ${unirEnEspanol(partes)} por completar. Ábrala en «Ver documento».`;
};

type VistaPreviaOrdenProps = {
  ordenes: OrdenServicio[];
  /** «Ver documento» de una tarjeta: el cajón pasa a la vista del documento de esa orden. */
  onVerDocumento: (codigo: string) => void;
};

const VistaPreviaOrden: FC<VistaPreviaOrdenProps> = ({
  ordenes,
  onVerDocumento,
}) => (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-app-muted">
        Una hoja por funcionario. Cada una contiene únicamente su propia
        asignación: horario, funcionario, conductor y placa.
      </p>

      {/* Una columna: viven en el cajón (lg), donde dos tarjetas lado a lado no caben. */}
      <div className="grid grid-cols-1 gap-3">
        {ordenes.map((orden) => (
          <article key={orden.codigo}>
          <Card>
            <header className="flex flex-wrap items-center justify-between gap-2">
              {/*
                NÚMERO OFICIAL AMC-OS (G): se asigna solo al quedar Vigente; en Borrador aún no hay.
                El `codigo` interno (OS-...) sigue siendo la llave, pero no se muestra.
              */}
              <div className="flex min-w-0 flex-col">
                {orden.numeroOrden ? (
                  <span className="app-id text-xs">
                    {orden.numeroOrden}
                  </span>
                ) : (
                  <span className="text-xs text-app-muted">
                    Sin número · se asigna al quedar vigente
                  </span>
                )}
                {/* El formato con que se generó (2026-10-27): el del departamento de su área. */}
                <span className="text-xs text-app-muted">
                  {textoFormato(orden.formato)}
                </span>
              </div>
              {/*
                ESTADO ÚNICO (A): la MISMA fuente que la tabla/panel/visor. Borrador = vigente con
                datos obligatorios sin completar; Reemplazada = no vigente; Vigente = completa.
              */}
              <Badge
                variante={
                  orden.estado === "REEMPLAZADA"
                    ? "ghost"
                    : orden.estado === "BORRADOR"
                      ? "warning"
                      : "success"
                }
              >
                {orden.estado === "REEMPLAZADA"
                  ? "Reemplazada"
                  : orden.estado === "BORRADOR"
                    ? "Borrador"
                    : "Vigente"}{" "}
                · v{orden.version}
              </Badge>
            </header>

            {/*
              El funcionario ya lo muestra `CamposDeLaOrden` (campo «Funcionario»): no se repite
              aquí un encabezado con el mismo nombre (duplicado que se veía en pantalla, 2026-10-02).
            */}
            <CamposDeLaOrden
              dato={orden.datoAislado}
              resaltarVacios
            />

            {/*
              PLANTILLA POR DIRECTOR (2026-10-05): cada orden se generó con la plantilla de UN Director
              y solo él la edita o la reemite. Las ajenas se ven en solo lectura, y se dice de quién son.
            */}
            <p className="text-xs text-app-muted">
              Generada por {orden.directorNombre ?? "un Director"}
              {!orden.esPropia && " · solo lectura"}
            </p>

            {/* FIRMA ELECTRÓNICA (2026-11-10): firmada, o pendiente si ya está vigente. */}
            {orden.firma ? (
              <p className="text-xs text-exito-texto" data-estado-firma="firmada">
                ✓ Firmada por {orden.firma.certificado} ·{" "}
                {DatetimeUtil.formatDate(new Date(orden.firma.firmadaEn))}
              </p>
            ) : (
              orden.estado === "VIGENTE" && (
                <p className="text-xs text-aviso-texto" data-estado-firma="pendiente">
                  Pendiente de firma
                </p>
              )
            )}

            {orden.faltantes.length > 0 && (
              <p className="text-xs text-aviso-texto" role="status">
                {resumenFaltantes(orden.faltantes)}
              </p>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-app-muted">
                Emitida el {DatetimeUtil.formatDate(new Date(orden.emitidaEn))}
              </span>
              <div className="flex gap-2">
                {/*
                  RN-40: conductor y placa son los DOS campos de la DAF; aquí no se escriben. Si la
                  asignación está incompleta, se ENLAZA a «Planificar el día», donde la DAF los
                  completa. No es un formulario en esta pantalla, es un camino al sitio que corresponde.
                */}
                {orden.esPropia && asignacionIncompleta(orden) && (
                  <ButtonLink
                    to="/home/cuadro/transporte"
                    variante="ghost"
                    tamano="sm"
                    title="Asignar conductor y placa en «Planificar el día» (DAF)."
                  >
                    Asignar transporte
                  </ButtonLink>
                )}
                <Button
                  variante="outline"
                  tamano="sm"
                  // Al volver del documento, el foco regresa a ESTE botón (lo busca el cajón).
                  data-ver-documento={orden.codigo}
                  onClick={() => onVerDocumento(orden.codigo)}
                >
                  Ver documento
                </Button>
              </div>
            </footer>
          </Card>
          </article>
        ))}
      </div>
    </div>
);

export default VistaPreviaOrden;
