/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: SelectorColumnas.tsx
 * Responsabilidad: El panel «2 · Columnas del reporte»: las disponibles y las elegidas, con su orden.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * EL ORDEN DE LA LISTA ES EL ORDEN DEL ARCHIVO (PDF, Excel y CSV): lo respeta el servidor. Se
 * agrega con su chip, se quita, se sube y se baja con botones de verdad (teclado y lector de
 * pantalla), y «Restaurar» vuelve a las columnas por defecto del reporte.
 *
 * AJUSTES VISUALES (2026-11-10): las disponibles son chips «+ Nombre» en dos columnas, con borde
 * punteado que pasa a sólido azul al pasar o enfocar. Quitar una elegida es una ✕ gris (azul al
 * pasar): no es destructivo, la columna vuelve a las disponibles. Listas a 13 px.
 *
 * MÍNIMO UNA COLUMNA: con una sola, «Quitar» queda apagado y dice por qué.
 */

import type { FC } from "react";

import Boton from "../common/Boton.tsx";
import Iconos from "../common/Iconos.tsx";
import type { ColumnaCatalogo } from "../../interfaces/Reportes.ts";
import { moverColumna } from "../../utils/reportes.util.ts";

type Props = {
  catalogo: readonly ColumnaCatalogo[];
  elegidas: readonly string[];
  onCambiar: (columnas: string[]) => void;
  onRestaurar: () => void;
};

const CLASE_ETIQUETA = "text-xs font-semibold uppercase tracking-[0.08em] text-app-label";
const CLASE_CHIP =
  "flex min-h-9 w-full items-center gap-1.5 rounded-field border border-dashed border-base-300 bg-base-100 px-2.5 py-1.5 text-left text-[13px] text-app-strong transition-colors hover:border-solid hover:border-primary hover:text-primary focus-visible:border-solid focus-visible:border-primary focus-visible:text-primary";
const CLASE_FILA =
  "flex min-h-9 items-center gap-1.5 rounded-field border border-base-200 bg-base-200/40 py-1 pr-1 pl-2.5 text-[13px]";
const CLASE_ICONO_GRIS = "text-app-muted hover:text-primary";

const SelectorColumnas: FC<Props> = ({ catalogo, elegidas, onCambiar, onRestaurar }) => {
  const titulo = (clave: string) => catalogo.find((c) => c.clave === clave)?.titulo ?? clave;
  const disponibles = catalogo.filter((c) => !elegidas.includes(c.clave));
  const unaSola = elegidas.length <= 1;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="columnas-disponibles" className="flex flex-col gap-1.5">
        <h3 id="columnas-disponibles" className={CLASE_ETIQUETA}>
          Disponibles
        </h3>
        {disponibles.length === 0 ? (
          <p className="rounded-field border border-dashed border-base-300 p-2.5 text-center text-[13px] text-app-muted">
            Todas las columnas están incluidas.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-1.5">
            {disponibles.map((columna) => (
              <li key={columna.clave}>
                <button
                  type="button"
                  className={CLASE_CHIP}
                  aria-label={`Agregar ${columna.titulo}`}
                  title={`Agregar ${columna.titulo}`}
                  onClick={() => onCambiar([...elegidas, columna.clave])}
                >
                  <Iconos nombre="agregar" />
                  <span className="min-w-0 truncate">{columna.titulo}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="columnas-elegidas" className="flex flex-col gap-1.5">
        <div className="flex items-center">
          <h3 id="columnas-elegidas" className={`${CLASE_ETIQUETA} flex-1`}>
            En el reporte (orden)
          </h3>
          <Boton variante="enlace" tamano="sm" className="h-auto min-h-0 p-0" onClick={onRestaurar}>
            Restaurar
          </Boton>
        </div>
        <ol className="flex flex-col gap-1.5">
          {elegidas.map((clave, indice) => {
            const nombre = titulo(clave);
            return (
              <li key={clave} className={CLASE_FILA}>
                <span className="w-5 text-right font-bold text-app-muted" aria-hidden="true">
                  {indice + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{nombre}</span>
                <Boton
                  variante="fantasma"
                  tamano="sm"
                  icono="subir"
                  className={CLASE_ICONO_GRIS}
                  aria-label={`Subir ${nombre}`}
                  motivoDeshabilitado={indice === 0 ? "Ya es la primera columna." : null}
                  onClick={() => onCambiar(moverColumna(elegidas, indice, -1))}
                />
                <Boton
                  variante="fantasma"
                  tamano="sm"
                  icono="bajar"
                  className={CLASE_ICONO_GRIS}
                  aria-label={`Bajar ${nombre}`}
                  motivoDeshabilitado={
                    indice === elegidas.length - 1 ? "Ya es la última columna." : null
                  }
                  onClick={() => onCambiar(moverColumna(elegidas, indice, 1))}
                />
                <Boton
                  variante="fantasma"
                  tamano="sm"
                  icono="cerrar"
                  className={CLASE_ICONO_GRIS}
                  aria-label={`Quitar ${nombre}`}
                  title={`Quitar ${nombre}`}
                  motivoDeshabilitado={unaSola ? "El reporte necesita al menos una columna." : null}
                  onClick={() => onCambiar(elegidas.filter((c) => c !== clave))}
                />
              </li>
            );
          })}
        </ol>
        {elegidas.length === 0 && (
          <p className="text-[13px] text-error" role="alert">
            Elija al menos una columna.
          </p>
        )}
      </section>
    </div>
  );
};

export default SelectorColumnas;
