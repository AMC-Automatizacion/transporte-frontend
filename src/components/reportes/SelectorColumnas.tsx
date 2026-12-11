/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: SelectorColumnas.tsx
 * Responsabilidad: El panel «Columnas del reporte»: las disponibles y las elegidas, con su orden.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * EL ORDEN DE LA LISTA ES EL ORDEN DEL ARCHIVO (PDF, Excel y CSV): lo respeta el servidor. Se
 * agrega con su botón, se quita, se sube y se baja con botones de verdad (teclado y lector de
 * pantalla), y «Restaurar» vuelve a las columnas por defecto del reporte.
 *
 * DESIGN SYSTEM (2026-11-26): las disponibles son botones `outline` «+ Nombre» en dos columnas; las
 * elegidas, filas con su número y tres botones `ghost` cuadrados con tooltip (subir, bajar, quitar).
 * Quitar no es destructivo: la columna vuelve a las disponibles, por eso no va en rojo.
 *
 * MÍNIMO UNA COLUMNA: con una sola, «Quitar» queda apagado y su tooltip dice por qué.
 */

import type { FC } from "react";

import Button from "../ui/Button.tsx";
import type { ColumnaCatalogo } from "../../interfaces/Reportes.ts";
import { moverColumna } from "../../utils/reportes.util.ts";

type Props = {
  catalogo: readonly ColumnaCatalogo[];
  elegidas: readonly string[];
  onCambiar: (columnas: string[]) => void;
  onRestaurar: () => void;
};

const CLASE_FILA =
  "flex min-h-ctl-md items-center gap-1.5 rounded-field border border-base-200 bg-base-100 py-1 pr-1 pl-2.5 text-13";

const SelectorColumnas: FC<Props> = ({ catalogo, elegidas, onCambiar, onRestaurar }) => {
  const titulo = (clave: string) => catalogo.find((c) => c.clave === clave)?.titulo ?? clave;
  const disponibles = catalogo.filter((c) => !elegidas.includes(c.clave));
  const unaSola = elegidas.length <= 1;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="columnas-disponibles" className="flex flex-col gap-1.5">
        <h3 id="columnas-disponibles" className="ds-field-label">
          Disponibles
        </h3>
        {disponibles.length === 0 ? (
          <p className="rounded-field border border-neutro-borde bg-neutro-fondo p-2.5 text-center text-13 text-ayuda">
            Todas las columnas están incluidas.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-1.5">
            {disponibles.map((columna) => (
              <li key={columna.clave}>
                <Button
                  variante="outline"
                  tamano="sm"
                  icono="agregar"
                  className="w-full justify-start"
                  aria-label={`Agregar ${columna.titulo}`}
                  title={`Agregar ${columna.titulo}`}
                  onClick={() => onCambiar([...elegidas, columna.clave])}
                >
                  <span className="min-w-0 break-words">{columna.titulo}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="columnas-elegidas" className="flex flex-col gap-1.5">
        <div className="flex items-center">
          <h3 id="columnas-elegidas" className="ds-field-label flex-1">
            En el reporte (orden)
          </h3>
          <Button variante="ghost" tamano="sm" onClick={onRestaurar}>
            Restaurar
          </Button>
        </div>
        <ol className="flex flex-col gap-1.5">
          {elegidas.map((clave, indice) => {
            const nombre = titulo(clave);
            return (
              <li key={clave} className={CLASE_FILA}>
                <span className="w-5 text-right font-bold text-ayuda" aria-hidden="true">
                  {indice + 1}
                </span>
                <span className="min-w-0 flex-1 break-words" title={nombre}>
                  {nombre}
                </span>
                <Button
                  variante="ghost"
                  tamano="sm"
                  icono="subir"
                  cuadrado
                  etiqueta={`Subir ${nombre}`}
                  motivoDeshabilitado={indice === 0 ? "Ya es la primera columna." : null}
                  onClick={() => onCambiar(moverColumna(elegidas, indice, -1))}
                />
                <Button
                  variante="ghost"
                  tamano="sm"
                  icono="bajar"
                  cuadrado
                  etiqueta={`Bajar ${nombre}`}
                  motivoDeshabilitado={
                    indice === elegidas.length - 1 ? "Ya es la última columna." : null
                  }
                  onClick={() => onCambiar(moverColumna(elegidas, indice, 1))}
                />
                <Button
                  variante="ghost"
                  tamano="sm"
                  icono="cerrar"
                  cuadrado
                  etiqueta={`Quitar ${nombre}`}
                  motivoDeshabilitado={unaSola ? "El reporte necesita al menos una columna." : null}
                  onClick={() => onCambiar(elegidas.filter((c) => c !== clave))}
                />
              </li>
            );
          })}
        </ol>
        {elegidas.length === 0 && (
          <p className="ds-field-error" role="alert">
            Elija al menos una columna.
          </p>
        )}
      </section>
    </div>
  );
};

export default SelectorColumnas;
