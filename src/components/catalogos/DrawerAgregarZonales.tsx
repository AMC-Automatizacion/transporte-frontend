/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: DrawerAgregarZonales.tsx
 * Responsabilidad: Agregar al formulario, en una sola vez, zonas de «Zonas de la ciudad».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * UN FORMULARIO NO CREA ZONALES: AGREGA ZONAS DEL MAESTRO. «Zonas de la ciudad» es la única fuente
 * del nombre, así que aquí no se escribe ninguno: se marcan las zonas activas que el formulario
 * todavía no tiene («Zonal Calderón · Norte») y se agregan todas juntas.
 *
 * «+ CREAR ZONA NUEVA» (2026-11-05) abre el cajón de la zona ENCIMA de este, sin salir: al guardarla,
 * la página recarga las zonas disponibles y la pasa en `zonaNuevaId`, que llega ya marcada.
 *
 * CAJÓN ESTÁNDAR (regla 18): `DrawerLateral` `ancho="md"`, pie con su estado y descarte con aviso.
 */

import { useId, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import SeccionDrawer from "../common/SeccionDrawer.tsx";
import type { Formulario, Zonal } from "../../interfaces/Formulario.ts";
import { normalizar } from "../../utils/texto.util.ts";
import { etiquetaZona, textoPorAgregar } from "../../utils/zonaCiudad.util.ts";

type DrawerAgregarZonalesProps = {
  formulario: Formulario | undefined;
  /** Zonas activas del maestro que el formulario aún no tiene (`…/zonas-disponibles`). */
  zonasDisponibles: Zonal[];
  guardando: boolean;
  errorServidor: string | null;
  onAgregar: (zonaIds: number[]) => void;
  /** Abre el alta de una zona de la ciudad encima de este cajón. */
  onCrearZona: () => void;
  /** La zona recién creada desde aquí: se marca sola en cuanto aparece en la lista. */
  zonaNuevaId: number | null;
  onCerrar: () => void;
};

const DrawerAgregarZonales: FC<DrawerAgregarZonalesProps> = ({
  formulario,
  zonasDisponibles,
  guardando,
  errorServidor,
  onAgregar,
  onCrearZona,
  zonaNuevaId,
  onCerrar,
}) => {
  const id = useId();
  const [busqueda, setBusqueda] = useState("");
  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());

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
  const visibles = zonasDisponibles.filter(
    (zona) => termino === "" || normalizar(etiquetaZona(zona)).includes(termino),
  );
  const sinZonas = zonasDisponibles.length === 0;

  const alternar = (zonaId: number) =>
    setMarcadas((antes) => {
      const siguiente = new Set(antes);
      if (siguiente.has(zonaId)) siguiente.delete(zonaId);
      else siguiente.add(zonaId);
      return siguiente;
    });

  // En el orden de la lista (el de la ciudad), no en el que se marcaron.
  const agregar = () =>
    onAgregar(zonasDisponibles.filter((zona) => marcadas.has(zona.id)).map((zona) => zona.id));

  return (
    <DrawerLateral
      abierto
      ancho="md"
      titulo="Agregar zonales"
      subtitulo={formulario ? `${formulario.numero}. ${formulario.nombre}` : undefined}
      onCerrar={onCerrar}
      sucio={marcadas.size > 0}
      guardando={guardando}
      onGuardar={agregar}
      textoGuardar="Agregar"
      estadoPie={
        marcadas.size > 0
          ? { tono: "cambios", texto: textoPorAgregar(marcadas.size) }
          : { tono: "sinCambios", texto: "Marque las zonas que quiere agregar" }
      }
      motivoGuardar={
        sinZonas ? "No quedan zonas por agregar." : marcadas.size === 0 ? "Marque al menos una zona." : null
      }
      errorServidor={errorServidor}
    >
      {sinZonas ? (
        <AvisoEnLinea variante="info">
          <span>
            Este formulario ya tiene todas las zonas activas del maestro.{" "}
            <Boton
              variante="enlace"
              tamano="sm"
              onClick={onCrearZona}
            >
              + Crear zona nueva
            </Boton>
          </span>
        </AvisoEnLinea>
      ) : (
        <SeccionDrawer titulo="Zonas de la ciudad" rejilla={false}>
          <div className="flex flex-col gap-3">
            <p className="text-app-muted text-sm">
              La zonal toma el nombre de «Zonas de la ciudad»; ahí se cambia y se ve en todos los
              formularios. ¿Falta una?{" "}
              <Boton
                variante="enlace"
                tamano="sm"
                onClick={onCrearZona}
              >
                + Crear zona nueva
              </Boton>
            </p>
            <label
              className="sr-only"
              htmlFor={`${id}-buscar`}
            >
              Buscar zona
            </label>
            <input
              id={`${id}-buscar`}
              type="search"
              className="input input-bordered input-sm w-full"
              placeholder="Buscar zona o sector…"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
            {visibles.length === 0 ? (
              <p className="text-app-muted py-3 text-center text-sm">
                Ninguna zona coincide con «{busqueda.trim()}».
              </p>
            ) : (
              <ul
                className="flex flex-col gap-1"
                aria-label="Zonas por agregar"
              >
                {visibles.map((zona) => (
                  <li key={zona.id}>
                    <label className="label cursor-pointer justify-start gap-3 rounded-lg px-2 hover:bg-primary/5">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm"
                        checked={marcadas.has(zona.id)}
                        onChange={() => alternar(zona.id)}
                      />
                      <span className="label-text">{etiquetaZona(zona)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SeccionDrawer>
      )}
    </DrawerLateral>
  );
};

export default DrawerAgregarZonales;
