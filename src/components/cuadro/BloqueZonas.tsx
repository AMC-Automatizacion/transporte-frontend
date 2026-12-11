/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro por zonas del formulario 8
 * Archivo: BloqueZonas.tsx
 * Responsabilidad: El bloque «3 · Zonas»: una tarjeta por zona con zonal, punto, cantidad,
 *                  instituciones y tipo de control; «+ Agregar zona» y el resumen de identificadores.
 * Fecha: 2026-10-28
 *
 * Reemplaza en la columna derecha a Zonales, Punto, Instituciones y Tipo de control cuando el
 * formulario tiene `cantidadPorZona` (hoy el 8). Las reglas viven en `utils/registroPorZonas.util.ts`;
 * este componente solo las pinta. Los números de la cabecera de cada tarjeta son VISTA PREVIA: los
 * asigna el servidor al registrar.
 *
 * DS v4 (2026-12-11): cada zona es la tarjeta común `TarjetaZona` (la misma de la página), con
 * buscador en Zonal y Punto; aquí van la cabecera del bloque, la de cada zona y el resumen.
 *
 * TRÁMITE POR IDENTIFICADOR (2026-12-10): con `tramitePorId.activo`, cada zona suma UNA línea de
 * resumen (`ResumenTramiteZona`, que abre la ventana); bajar la cantidad con filas escritas pide
 * confirmar.
 */

import type { FC } from "react";

import {
  useTramitePorIdentificador,
  type ContextoTramitePorId,
} from "../../hooks/useTramitePorIdentificador.ts";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import {
  agregarZona,
  resumenDeZonas,
  zonalesUsadasPorOtras,
  type ZonaCaptura,
} from "../../utils/registroPorZonas.util.ts";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import TarjetaZona from "./TarjetaZona.tsx";

type BloqueZonasProps = {
  zonas: ZonaCaptura[];
  onCambiar: (zonas: ZonaCaptura[]) => void;
  catalogos: CatalogosFormulario | null;
  /** La zona principal (origen del transporte) y si coincide con la zonal del Maestro. */
  indicePrincipal: number;
  principalEsDelMaestro: boolean;
  /** «IG-030 a IG-042» por zona; `null` mientras no llega el número del día. */
  rangos: string[] | null;
  /** Sin persona elegida, el bloque solo invita a elegirla. */
  sinPersona: boolean;
  deshabilitado: boolean;
  /** Ya se intentó registrar: lo que falta se marca en rojo. */
  intentado: boolean;
  /** Trámite por identificador (2026-12-10). */
  tramitePorId?: ContextoTramitePorId;
};

const BloqueZonas: FC<BloqueZonasProps> = ({
  zonas,
  onCambiar,
  catalogos,
  indicePrincipal,
  principalEsDelMaestro,
  rangos,
  sinPersona,
  deshabilitado,
  intentado,
  tramitePorId,
}) => {
  const filasTramite = useTramitePorIdentificador(tramitePorId, zonas);
  const zonales = catalogos?.zonales ?? [];
  const nombreDeZonal = (zonalId: number | null): string =>
    zonales.find((zonal) => zonal.id === zonalId)?.nombre ?? "Sin zonal";

  const reemplazar = (indice: number, nueva: ZonaCaptura): void =>
    onCambiar(zonas.map((zona, i) => (i === indice ? nueva : zona)));

  if (sinPersona) {
    return (
      <section aria-labelledby="titulo-zonas" className="flex min-w-0 flex-col gap-2">
        <h3 id="titulo-zonas" className="text-sm font-semibold text-app-strong">
          3 · Zonas
        </h3>
        <p className="text-sm text-app-muted">
          Elija primero el tipo de personal y la persona.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-zonas" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 id="titulo-zonas" className="text-sm font-semibold text-app-strong">
            3 · Zonas <span className="text-error">*</span>
          </h3>
          <p className="text-xs text-app-muted">
            Cada zona con su lugar, control y cantidad. «Agregar zona» copia los datos de la anterior.
          </p>
        </div>
        <Button
          variante="soft"
          tamano="sm"
          icono="agregar"
          deshabilitado={deshabilitado || zonas.length >= zonales.length}
          motivoDeshabilitado={
            zonas.length >= zonales.length ? "Ya están todas las zonales del formulario." : null
          }
          onClick={() => onCambiar(agregarZona(zonas))}
        >
          Agregar zona
        </Button>
      </div>

      {filasTramite.activo && !filasTramite.disponible && (
        <div data-inspeccion-caida>
          <Alert variante="warning">
            {filasTramite.motivo ?? "Inspección no responde."} Los operativos nuevos van sin trámite: escriba el memorando u oficio y el motivo de cada uno.
          </Alert>
        </div>
      )}

      {zonas.map((zona, indice) => {
        const esPrincipal = indice === indicePrincipal;
        const numero = indice + 1;
        return (
          <TarjetaZona
            key={indice}
            zona={zona}
            indice={indice}
            usadas={zonalesUsadasPorOtras(zonas, indice)}
            catalogos={catalogos}
            resaltada={esPrincipal}
            onCambiar={(cambio) => reemplazar(indice, { ...zona, ...cambio })}
            onReemplazar={(nueva) => reemplazar(indice, nueva)}
            tramite={filasTramite}
            tramitePorId={tramitePorId}
            deshabilitado={deshabilitado}
            intentado={intentado}
            cabecera={
              <header className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-app-strong">Zona {numero}</span>
                {esPrincipal && (
                  <Badge variante={principalEsDelMaestro ? "success" : "info"}>
                    {principalEsDelMaestro
                      ? "✓ Su zonal (del Maestro) · principal para transporte"
                      : "Principal para transporte"}
                  </Badge>
                )}
                <span className="flex-1" />
                {rangos && (
                  <Badge variante="ghost" title="Números de vista previa" className="app-id">
                    {rangos[indice]}
                  </Badge>
                )}
                {zonas.length > 1 && (
                  <Button
                    variante="softError"
                    tamano="sm"
                    icono="cerrar"
                    aria-label={`Quitar la zona ${numero}`}
                    deshabilitado={deshabilitado}
                    onClick={() => onCambiar(zonas.filter((_, i) => i !== indice))}
                  />
                )}
              </header>
            }
          />
        );
      })}

      <p role="status" className="text-sm text-app-label">
        {resumenDeZonas(zonas, nombreDeZonal, rangos)}
        {rangos && " Números de vista previa: los asigna el sistema al registrar."}
      </p>
    </section>
  );
};

export default BloqueZonas;
