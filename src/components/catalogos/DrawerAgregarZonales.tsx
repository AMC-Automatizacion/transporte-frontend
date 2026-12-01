/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: DrawerAgregarZonales.tsx
 * Responsabilidad: El cajón «Agregar zonales»: marcar zonas de la lista maestra que el formulario
 *   aún no tiene y agregarlas en una sola vez.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * Un formulario no crea zonales: AGREGA zonas de «Zonas de la ciudad» (2026-11-05). Las disponibles
 * son las de `…/zonas-disponibles` y se envían todas juntas (`agregarZonales`). «+ Crear zona» abre
 * el alta de la zona encima y, al guardarla, llega marcada (`zonaNuevaId`).
 *
 * DOS NIVELES (2026-12-01, plan `PLAN-catalogos-dos-niveles.md` §5): cabecera del DS (kicker
 * «Catálogos · formulario N», título y el formulario debajo) y el buscador arriba;
 * «DISPONIBLES PARA AGREGAR · N» con «Marcar todas» y una fila grande por zona (casilla, nombre y
 * «sector · usada en N formularios», de la lista maestra); «YA EN EL FORMULARIO · N», plegada; la
 * tarjeta «¿Falta una zona?» y el pie «N zonas seleccionadas» con [Cancelar] [Agregar N].
 */

import { useState, type FC } from "react";

import Button from "../ui/Button.tsx";
import Drawer from "../ui/Drawer.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Input from "../ui/Input.tsx";
import type { Formulario, Zonal, ZonalAdmin } from "../../interfaces/Formulario.ts";
import { normalizar } from "../../utils/texto.util.ts";
import { etiquetaZona, nombreSector } from "../../utils/zonaCiudad.util.ts";

type DrawerAgregarZonalesProps = {
  formulario: Formulario | undefined;
  /** Zonas activas del maestro que el formulario aún no tiene (`…/zonas-disponibles`). */
  zonasDisponibles: Zonal[];
  /** Las zonales que el formulario ya tiene: «Ya en el formulario». */
  zonasDelFormulario: ZonalAdmin[];
  /** En cuántos formularios está cada zona (de la lista maestra); sin el dato, no se dice. */
  formulariosPorZona: ReadonlyMap<number, number>;
  guardando: boolean;
  errorServidor: string | null;
  onAgregar: (zonaIds: number[]) => void;
  /** Abre el alta de una zona de la ciudad encima de este cajón. */
  onCrearZona: () => void;
  /** La zona recién creada desde aquí: se marca sola en cuanto aparece en la lista. */
  zonaNuevaId: number | null;
  onCerrar: () => void;
};

/** «Norte · usada en 6 formularios». */
const detalleZona = (zona: Zonal, formularios: number | undefined): string =>
  [
    nombreSector(zona.sector ?? null),
    formularios === undefined
      ? null
      : formularios === 0
        ? "sin formularios aún"
        : `usada en ${formularios} ${formularios === 1 ? "formulario" : "formularios"}`,
  ]
    .filter(Boolean)
    .join(" · ");

const DrawerAgregarZonales: FC<DrawerAgregarZonalesProps> = ({
  formulario,
  zonasDisponibles,
  zonasDelFormulario,
  formulariosPorZona,
  guardando,
  errorServidor,
  onAgregar,
  onCrearZona,
  zonaNuevaId,
  onCerrar,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const [verAgregadas, setVerAgregadas] = useState(false);

  // La zona recién creada se marca al llegar a la lista. Ajuste durante el render (patrón de React).
  const [nuevaVista, setNuevaVista] = useState<number | null>(null);
  if (
    zonaNuevaId !== null &&
    zonaNuevaId !== nuevaVista &&
    zonasDisponibles.some((zona) => zona.id === zonaNuevaId)
  ) {
    setNuevaVista(zonaNuevaId);
    setMarcadas((antes) => new Set([...antes, zonaNuevaId]));
  }

  const termino = normalizar(busqueda);
  const coincide = (zona: { nombre: string; sector?: Zonal["sector"] }) =>
    termino === "" || normalizar(etiquetaZona(zona)).includes(termino);
  const visibles = zonasDisponibles.filter(coincide);
  const agregadas = zonasDelFormulario.filter(coincide);
  const sinZonas = zonasDisponibles.length === 0;

  const alternar = (zonaId: number) =>
    setMarcadas((antes) => {
      const siguiente = new Set(antes);
      if (siguiente.has(zonaId)) siguiente.delete(zonaId);
      else siguiente.add(zonaId);
      return siguiente;
    });

  const marcarTodas = () => setMarcadas(new Set([...marcadas, ...visibles.map((zona) => zona.id)]));

  // En el orden de la lista (el de la ciudad), no en el que se marcaron.
  const agregar = () =>
    onAgregar(zonasDisponibles.filter((zona) => marcadas.has(zona.id)).map((zona) => zona.id));

  return (
    <Drawer
      abierto
      ancho="md"
      kicker={formulario ? `Catálogos · formulario ${formulario.numero}` : "Catálogos"}
      titulo="Agregar zonales"
      subtitulo={formulario ? `${formulario.numero}. ${formulario.nombre}` : undefined}
      onCerrar={onCerrar}
      sucio={marcadas.size > 0}
      guardando={guardando}
      onGuardar={agregar}
      textoGuardar={marcadas.size > 0 ? `Agregar ${marcadas.size}` : "Agregar"}
      estadoPie={
        marcadas.size > 0
          ? {
              tono: "cambios",
              texto: `${marcadas.size} ${marcadas.size === 1 ? "zona seleccionada" : "zonas seleccionadas"}`,
            }
          : { tono: "sinCambios", texto: "Marque las zonas que quiere agregar" }
      }
      motivoGuardar={marcadas.size === 0 ? "Marque al menos una zona." : null}
      errorServidor={errorServidor}
    >
      <div className="flex flex-col gap-4">
        <Input
          type="search"
          compacto
          aria-label="Buscar zona"
          placeholder="Buscar zona o sector…"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />

        <section className="flex flex-col gap-2" aria-label="Disponibles para agregar">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ds-catalogo-rotulo">DISPONIBLES PARA AGREGAR · {zonasDisponibles.length}</h3>
            {visibles.length > 0 && (
              <Button variante="ghost" tamano="sm" onClick={marcarTodas}>
                Marcar todas
              </Button>
            )}
          </div>
          {sinZonas ? (
            <EmptyState titulo="Todas las zonas activas ya están en este formulario" />
          ) : visibles.length === 0 ? (
            <EmptyState titulo={`Ninguna zona coincide con «${busqueda.trim()}».`} />
          ) : (
            <ul className="flex flex-col gap-1.5" aria-label="Zonas por agregar">
              {visibles.map((zona) => (
                <li key={zona.id}>
                  <label className="ds-catalogo-area" data-marcada={marcadas.has(zona.id) || undefined}>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary"
                      checked={marcadas.has(zona.id)}
                      onChange={() => alternar(zona.id)}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-13 font-semibold text-app-strong">{zona.nombre}</span>
                      <span className="text-xs text-app-muted">
                        {detalleZona(zona, formulariosPorZona.get(zona.id))}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-2" aria-label="Ya en el formulario">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ds-catalogo-rotulo">YA EN EL FORMULARIO · {zonasDelFormulario.length}</h3>
            {zonasDelFormulario.length > 0 && (
              <Button
                variante="ghost"
                tamano="sm"
                aria-expanded={verAgregadas}
                onClick={() => setVerAgregadas((antes) => !antes)}
              >
                {verAgregadas ? "Ocultar" : "Ver"}
              </Button>
            )}
          </div>
          {verAgregadas && (
            <ul className="flex flex-col gap-1.5" aria-label="Zonas ya agregadas">
              {agregadas.map((zona) => (
                <li key={zona.id} className="ds-catalogo-area" data-agregada>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-13 font-semibold text-app-muted">{zona.nombre}</span>
                    <span className="text-xs text-app-muted">{nombreSector(zona.sector)}</span>
                  </span>
                  <span className="ml-auto text-xs text-app-muted">Ya agregada</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-dashed border-base-300 p-3">
          <p className="text-13 text-app-strong">
            <b>¿Falta una zona?</b> Se crea en la lista maestra y queda disponible para todos los
            formularios.
          </p>
          <Button variante="outline" tamano="sm" onClick={onCrearZona}>
            + Crear zona
          </Button>
        </div>
      </div>
    </Drawer>
  );
};

export default DrawerAgregarZonales;
