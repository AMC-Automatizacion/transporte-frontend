/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Alta desde el directorio de Auth central
 * Archivo: PasoBuscarPersona.tsx
 * Responsabilidad: Paso 1 del alta — buscar a la persona en el directorio de Auth y elegirla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-30
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REDISEÑO DEL PASO 1 (2026-09-30, ampliado el 2026-10-08).
 *
 *   · Una línea «N resultados · M ya tienen {ficha|cuenta}». Cada fila es un botón con radio
 *     visual; se ELIGE (borde azul + ✓) y el botón de avanzar vive en el pie del cajón. Con
 *     `onAvanzar`, el DOBLE CLIC elige y avanza de una vez.
 *   · Para la FICHA (`proposito.ocultaQuienesLoTienen`): quien ya la tiene VIGENTE se oculta por
 *     omisión y la línea dice «(ocultos)»; la casilla «Mostrar quienes ya tienen ficha» los trae,
 *     atenuados y sin poder elegirlos. Una ficha DADA DE BAJA se ve siempre, con su distintivo, y
 *     tampoco se elige: se reactiva desde el maestro. Ver `tieneFichaActiva`.
 *   · Para la FICHA también hay chips por DEPENDENCIA (Todas + las que traiga Auth).
 *   · La CUENTA (P-11) conserva su comportamiento: nada se oculta y no hay chips.
 *   · Estado vacío / Auth caído con salida a «Registro manual» (estilo enlace).
 *
 * Es GENÉRICO por `proposito`: cambian las palabras y a qué campo mira, no la mecánica. El motivo
 * de un impedimento se muestra tal cual (regla 7).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): buscador con `ui/Input`, dependencias en
 * `SegmentedControl`, la casilla con `Checkbox`, la carga con `Skeleton`, Auth caído con `Alert` y
 * «Ninguna persona coincide» con `EmptyState`; los dos llevan «¿No aparece? Registro manual».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, useState, type FC } from "react";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Checkbox from "../ui/Checkbox.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import Input from "../ui/Input.tsx";
import SegmentedControl from "../ui/SegmentedControl.tsx";
import Skeleton from "../ui/Skeleton.tsx";
import Iconos from "../common/Iconos.tsx";
import type { FilaDirectorio } from "../../interfaces/DirectorioAuth.ts";
import type { PropositoDirectorio } from "./propositoDirectorio.ts";
import { normalizar } from "../../utils/texto.util.ts";
import { rotuloDeDependencia } from "../../utils/personal.util.ts";

type PasoBuscarPersonaProps = {
  proposito: PropositoDirectorio;
  filas: FilaDirectorio[];
  disponible: boolean;
  /** Redactado por el servidor cuando Auth no está. Se muestra tal cual (regla 7). */
  motivo: string | null;
  cargando: boolean;
  onActualizar: () => void;
  /** `authId` de la fila elegida, o `null`. La selección la conserva el contenedor. */
  elegidaId: number | null;
  onSeleccionar: (fila: FilaDirectorio) => void;
  /** Doble clic: elige y pasa al paso 2. Sin él, el doble clic solo elige. */
  onAvanzar?: (fila: FilaDirectorio) => void;
  onRegistroManual: () => void;
  /**
   * La búsqueda la conserva el contenedor (2026-10-08): «Cambiar» en el paso 2 vuelve aquí con lo
   * que se había escrito, y «Actualizar» no la borra. Sin ellas, el paso la guarda por su cuenta.
   */
  busqueda?: string;
  onBuscar?: (texto: string) => void;
};

/** Busca sobre lo que la fila enseña: cédula, nombre, usuario, correo y dependencia. Sin tildes. */
const coincide = (fila: FilaDirectorio, texto: string): boolean =>
  normalizar(
    [fila.cedula, fila.nombre, fila.usuario, fila.correo, fila.dependencia ?? ""].join(
      " ",
    ),
  ).includes(texto);

const TODAS = "";

const PasoBuscarPersona: FC<PasoBuscarPersonaProps> = ({
  proposito,
  filas,
  disponible,
  motivo,
  cargando,
  onActualizar,
  elegidaId,
  onSeleccionar,
  onAvanzar,
  onRegistroManual,
  busqueda: busquedaExterna,
  onBuscar,
}) => {
  const [busquedaPropia, setBusquedaPropia] = useState("");
  const busqueda = busquedaExterna ?? busquedaPropia;
  const buscar = onBuscar ?? setBusquedaPropia;

  /*
    LA DEPENDENCIA CON LA QUE ARRANCA (2026-12-01): la del propósito si Auth la trae; si no, «Todas».
    `null` es «aún no se eligió»: así la de por defecto se aplica cuando el directorio llega.
  */
  const [dependenciaElegida, setDependencia] = useState<string | null>(null);
  const [mostrarConFicha, setMostrarConFicha] = useState(false);

  /** Las dependencias distintas que trae Auth, en orden alfabético. */
  const dependencias = useMemo(
    () =>
      [
        ...new Set(
          filas
            .map((fila) => fila.dependencia)
            .filter((valor): valor is string => Boolean(valor)),
        ),
      ].sort((a, b) => a.localeCompare(b, "es")),
    [filas],
  );

  const porDefecto = proposito.dependenciaPorDefecto
    ? dependencias.find((una) => normalizar(una) === normalizar(proposito.dependenciaPorDefecto ?? ""))
    : undefined;
  const dependencia = dependenciaElegida ?? porDefecto ?? TODAS;

  /** Lo que coincide con la búsqueda y el chip, antes de ocultar a quien ya lo tiene. */
  const coincidentes = useMemo(() => {
    const texto = normalizar(busqueda);
    return filas.filter(
      (fila) =>
        (texto === "" || coincide(fila, texto)) &&
        (!proposito.porDependencia ||
          dependencia === TODAS ||
          fila.dependencia === dependencia),
    );
  }, [filas, busqueda, dependencia, proposito]);

  /** Quien ya lo tiene VIGENTE: lo que se oculta (ficha) y lo que cuenta «M ya tienen». */
  const vigentes = useMemo(
    () => coincidentes.filter((fila) => proposito.loSuyo(fila)?.activo === true),
    [coincidentes, proposito],
  );

  const ocultando = proposito.ocultaQuienesLoTienen && !mostrarConFicha;

  const visibles = useMemo(() => {
    const base = ocultando
      ? coincidentes.filter((fila) => proposito.loSuyo(fila)?.activo !== true)
      : coincidentes;
    // Quienes YA lo tienen van AL FINAL. `sort` es estable: el resto conserva el orden del servidor.
    return [...base].sort(
      (a, b) =>
        (proposito.loSuyo(a) != null ? 1 : 0) -
        (proposito.loSuyo(b) != null ? 1 : 0),
    );
  }, [coincidentes, ocultando, proposito]);

  /** En la cuenta se cuentan todos los que la tienen (vigente o no), como antes. */
  const yaLoTienen = proposito.ocultaQuienesLoTienen
    ? vigentes.length
    : coincidentes.filter((fila) => proposito.loSuyo(fila) != null).length;

  const salidaManual = { texto: "¿No aparece? Registro manual", onClick: onRegistroManual };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          type="search"
          // Autofoco: el paso 1 se abre para buscar; el operador teclea sin tocar el ratón.
          autoFocus
          aria-label="Buscar en el directorio de Auth"
          placeholder="Cédula, nombre o correo…"
          value={busqueda}
          onChange={(evento) => buscar(evento.target.value)}
        />
        <Button
          variante="outline"
          tamano="sm"
          icono="actualizar"
          aria-label="Actualizar el directorio"
          tooltip="Vuelve a consultar Auth central"
          onClick={onActualizar}
        >
          Actualizar
        </Button>
      </div>

      {proposito.porDependencia && dependencias.length > 0 && (
        <SegmentedControl
          id="filtro-dependencia"
          etiqueta="Filtrar por dependencia"
          etiquetaOculta
          opciones={[TODAS, ...dependencias].map((valor) => ({
            valor,
            nombre: valor ? rotuloDeDependencia(valor) : "Todas",
          }))}
          valor={dependencia}
          onCambiar={setDependencia}
        />
      )}

      {cargando ? (
        <Skeleton filas={4} etiqueta="Buscando…" />
      ) : !disponible ? (
        <Alert
          variante="warning"
          accion={salidaManual}
        >
          {motivo ?? "El directorio de Auth no está disponible ahora."}
        </Alert>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm text-ayuda">
              {visibles.length} resultados · {yaLoTienen}{" "}
              {proposito.textoYaLoTienen ?? `ya tienen ${proposito.nombre}`}
              {ocultando && yaLoTienen > 0 ? " (ocultos)" : ""}
            </p>
            {proposito.ocultaQuienesLoTienen && (
              <Checkbox
                etiqueta={proposito.textoMostrar ?? `Mostrar quienes ya tienen ${proposito.nombre}`}
                checked={mostrarConFicha}
                onChange={(evento) => setMostrarConFicha(evento.target.checked)}
              />
            )}
          </div>

          {visibles.length === 0 ? (
            <EmptyState
              icono="buscar"
              titulo="Ninguna persona coincide con la búsqueda."
              accion={salidaManual}
            />
          ) : (
            <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              {visibles.map((fila) => {
                const suyo = proposito.loSuyo(fila);
                const impedimento = proposito.impedimento(fila);
                const bloqueada = suyo != null || impedimento != null;
                const seleccionada = fila.authId === elegidaId;
                const distintivo = suyo
                  ? suyo.activo
                    ? proposito.yaTiene
                    : proposito.dadoDeBaja
                  : null;

                return (
                  <li key={fila.authId}>
                    <button
                      type="button"
                      disabled={bloqueada}
                      aria-pressed={seleccionada}
                      onClick={() => onSeleccionar(fila)}
                      onDoubleClick={() => {
                        if (bloqueada) return;
                        onSeleccionar(fila);
                        onAvanzar?.(fila);
                      }}
                      className={`flex w-full items-center gap-3 rounded-field px-3 py-3 text-left ${
                        seleccionada
                          ? "border-2 border-primary bg-info-fondo"
                          : "border-b border-base-300 hover:bg-base-200"
                      } ${bloqueada ? "text-app-disabled" : ""}`}
                    >
                      {/* Marca de elección con borde de contraste; ✓ dentro cuando está elegida. */}
                      <span
                        aria-hidden="true"
                        className={`flex size-4 shrink-0 items-center justify-center rounded-badge border ${
                          seleccionada
                            ? "border-primary bg-primary text-primary-content"
                            : "border-base-300"
                        }`}
                      >
                        {seleccionada && <Iconos nombre="check" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm font-semibold">{fila.nombre}</span>
                        <span className="text-xs text-ayuda">
                          {fila.cedula ? <span className="app-id">{fila.cedula}</span> : "Sin cédula en Auth"}
                          {fila.dependencia ? ` · ${fila.dependencia}` : ""}
                        </span>
                        {impedimento && (
                          <span className="text-xs text-aviso-texto">{impedimento}</span>
                        )}
                      </span>
                      {distintivo && <Badge variante="ghost">{distintivo}</Badge>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
};

export default PasoBuscarPersona;
