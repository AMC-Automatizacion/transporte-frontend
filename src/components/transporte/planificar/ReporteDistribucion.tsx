/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Reporte de distribución
 * Archivo: ReporteDistribucion.tsx
 * Responsabilidad: La vista «Reporte de distribución» del paso 4: vista previa del reporte
 *                  «Distribución personal - vehicular», sus descargas (Excel del día, del mes y PDF) y
 *                  las notas y citas de taller de la jornada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 *
 * Plan `transporte-backend/docs/PLAN-reporte-distribucion.md`, referencia `Prototipo_Reporte_Distribucion.html`
 * y el formato de `Distribucion_Personal_Vehicular_2026-12-03.xlsx`. El modelo, el Excel y el PDF los
 * arma el servidor; aquí se pinta el mismo modelo con los tonos del DS (los colores exactos van en el
 * Excel). La vista se vuelve a pedir cuando cambia el resumen del día (pasos 1 a 3) y tras una nota.
 */

import { useCallback, useEffect, useState, type FC } from "react";

import Alert from "../../ui/Alert.tsx";
import Button from "../../ui/Button.tsx";
import Field from "../../ui/Field.tsx";
import Modal from "../../ui/Modal.tsx";
import ModalButton from "../../ui/ModalButton.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import Select from "../../ui/Select.tsx";
import Skeleton from "../../ui/Skeleton.tsx";
import { TableShell } from "../../ui/Table.tsx";
import Textarea from "../../ui/Textarea.tsx";
import type {
  BloqueConductor,
  ModeloDistribucion,
  NotaDistribucion,
  TipoNotaDistribucion,
} from "../../../interfaces/Distribucion.ts";
import type { ResumenJornadaDaf } from "../../../interfaces/JornadaDaf.ts";
import { DistribucionService } from "../../../services/distribucion.service.ts";
import { conCuerpoLeido } from "../../../services/reportes.service.ts";
import { descargarArchivo } from "../../../utils/banner.util.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import { mensaje } from "../../../utils/mensaje.ts";

type ReporteDistribucionProps = {
  /** `AAAA-MM-DD`. */
  fecha: string;
  /** El resumen del día: cuando cambia (pasos 1 a 3), la vista previa se vuelve a pedir. */
  resumen: ResumenJornadaDaf;
  onAviso: (texto: string) => void;
};

/** Las cuatro celdas de un conductor (día o noche); vacías si la columna no tiene a nadie. */
const CeldasConductor: FC<{ bloque: BloqueConductor | null; clase: string }> = ({ bloque, clase }) => (
  <>
    <td className={clase}>{bloque?.conductor ?? ""}</td>
    <td className={clase}>{bloque?.domicilio ?? ""}</td>
    <td className={`${clase} whitespace-nowrap`}>{bloque?.placa ?? ""}</td>
    <td className={clase}>
      {bloque?.actividad.map((linea, indice) => (
        <span key={`${linea}-${indice}`} className={`block ${indice === 0 ? "font-semibold" : ""}`}>
          {linea}
        </span>
      ))}
    </td>
  </>
);

const ReporteDistribucion: FC<ReporteDistribucionProps> = ({ fecha, resumen, onAviso }) => {
  const [modelo, setModelo] = useState<{ fecha: string; datos: ModeloDistribucion } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notas, setNotas] = useState<NotaDistribucion[]>([]);
  const [descargando, setDescargando] = useState<"dia" | "mes" | "pdf" | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [version, setVersion] = useState(0);

  // Se vuelve a pedir con la fecha, con cada resumen nuevo (pasos 1 a 3) y tras una nota.
  useEffect(() => {
    let vigente = true;
    Promise.all([DistribucionService.modelo(fecha), DistribucionService.notas(fecha)])
      .then(([datos, lista]) => {
        if (!vigente) return;
        setModelo({ fecha, datos });
        setNotas(lista);
        setError(null);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, resumen, version]);

  const releer = useCallback(() => setVersion((v) => v + 1), []);

  const descargar = async (tipo: "dia" | "mes" | "pdf") => {
    setDescargando(tipo);
    try {
      const mes = fecha.slice(0, 7);
      if (tipo === "dia") {
        descargarArchivo(await DistribucionService.excelDelDia(fecha), `distribucion-vehicular-${fecha}.xlsx`);
      } else if (tipo === "mes") {
        descargarArchivo(await DistribucionService.excelDelMes(mes), `distribucion-vehicular-${mes}.xlsx`);
      } else {
        descargarArchivo(await DistribucionService.pdfDelDia(fecha), `distribucion-vehicular-${fecha}.pdf`);
      }
    } catch (fallo: unknown) {
      void mensaje.errorDe(await conCuerpoLeido(fallo), { titulo: "No se pudo descargar el reporte" });
    } finally {
      setDescargando(null);
    }
  };

  const quitar = async (nota: NotaDistribucion) => {
    try {
      await DistribucionService.quitarNota(nota.id);
      onAviso(nota.tipo === "CITA" ? "Cita de taller quitada." : "Nota quitada.");
      releer();
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo quitar la nota" });
    }
  };

  const datos = modelo?.fecha === fecha ? modelo.datos : null;

  return (
    <section className="flex flex-col gap-3" aria-label="Reporte de distribución" data-reporte-distribucion>
      <div className="flex flex-wrap items-center gap-2">
        <Button variante="primary" tamano="sm" icono="descargar" cargando={descargando === "dia"} onClick={() => void descargar("dia")}>
          Descargar Excel del día
        </Button>
        <Button variante="outline" tamano="sm" icono="descargar" cargando={descargando === "mes"} onClick={() => void descargar("mes")}>
          Excel del mes
        </Button>
        <Button variante="outline" tamano="sm" icono="descargar" cargando={descargando === "pdf"} onClick={() => void descargar("pdf")}>
          PDF
        </Button>
        <Button variante="soft" tamano="sm" icono="agregar" className="ml-auto" onClick={() => setAgregando(true)}>
          Agregar nota o cita de taller
        </Button>
      </div>

      {error && (
        <Alert variante="error" titulo="No se pudo cargar el reporte" accion={{ texto: "Reintentar", onClick: releer }}>
          {error}
        </Alert>
      )}
      {!datos && !error && <Skeleton filas={6} columnas={5} etiqueta="Cargando el reporte…" />}

      {datos && (
        <>
          <TableShell etiqueta={datos.titulo}>
            <thead>
              <tr>
                <th colSpan={10} className="text-center" data-titulo-reporte>
                  {datos.titulo}
                </th>
              </tr>
              <tr>
                <th colSpan={4} className="bg-info-fondo text-center">
                  TURNO DÍA
                </th>
                <th colSpan={2} className="bg-info-fondo text-center">
                  INFORMACIÓN A CONSIDERAR
                </th>
                <th colSpan={4} className="bg-base-200 text-center">
                  TURNO NOCHE
                </th>
              </tr>
              <tr>
                {["CONDUCTOR", "DOMICILIO", "PLACA VEHÍCULO", "ACTIVIDAD", "COORDINACIÓN", "CAMBIO DE CUSTODIO"].map((t) => (
                  <th key={`d-${t}`} scope="col" className="bg-info-fondo">
                    {t}
                  </th>
                ))}
                {["CONDUCTOR", "DOMICILIO", "PLACA VEHÍCULO", "ACTIVIDAD"].map((t) => (
                  <th key={`n-${t}`} scope="col" className="bg-base-200">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {datos.filas.length === 0 && (
                <tr>
                  <td colSpan={10} className="text-center text-app-muted">
                    Aún no hay conductores con vehículo para este día.
                  </td>
                </tr>
              )}
              {datos.filas.map((fila, indice) => (
                <tr key={indice} data-fila-distribucion>
                  <CeldasConductor bloque={fila.dia} clase="bg-info-fondo" />
                  <td
                    className={
                      fila.coordinacion
                        ? `font-bold ${fila.coordinacion.custodio ? "bg-aviso-fondo" : "bg-exito-fondo"}`
                        : undefined
                    }
                    data-coordinacion={fila.coordinacion ? (fila.coordinacion.custodio ? "custodio" : "guarda") : undefined}
                  >
                    {fila.coordinacion?.texto ?? ""}
                  </td>
                  <td className={fila.cambioCustodio ? "bg-aviso-fondo font-bold" : undefined}>{fila.cambioCustodio ?? ""}</td>
                  <CeldasConductor bloque={fila.noche} clase="bg-base-200" />
                </tr>
              ))}
            </tbody>
          </TableShell>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="flex flex-col gap-3">
              <div className="rounded-card border border-base-300 p-3 text-13" data-supervisor>
                <p className="font-bold">
                  SUPERVISOR: {datos.supervisor.nombre} · {datos.supervisor.placa}
                </p>
                <p>DÍA {datos.horarios.dia}</p>
                <p>NOCHE {datos.horarios.noche}</p>
                <p className="mt-1 rounded-field bg-exito-fondo px-2 py-1 font-bold">CUMPLIR CON LAS 8 HORAS LABORABLES</p>
              </div>
              <div className="rounded-card border border-base-300 p-3 text-13">
                <p className="mb-1 font-bold">CITAS DE TALLER Y NOTAS</p>
                {notas.length === 0 ? (
                  <p className="text-app-muted">Sin citas ni notas para este día.</p>
                ) : (
                  <ul className="flex flex-col gap-1" aria-label="Notas y citas del día">
                    {notas.map((nota) => (
                      <li key={nota.id} className="flex items-start gap-2" data-nota={nota.tipo}>
                        <span className="flex-1">
                          <b>{nota.tipo === "CITA" ? "Cita" : "Nota"}:</b>{" "}
                          {[nota.conductor, nota.placa, nota.detalle].filter(Boolean).join(" · ")}
                        </span>
                        <Button
                          variante="ghost"
                          tamano="sm"
                          aria-label={`Quitar ${nota.tipo === "CITA" ? "la cita" : "la nota"}: ${nota.detalle}`}
                          onClick={() => void quitar(nota)}
                        >
                          Quitar
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="rounded-card border border-base-300 p-3 text-13" data-sin-asignar>
              <p className="mb-1 font-bold">VEHÍCULOS SIN ASIGNAR · UBICACIÓN</p>
              <ul className="flex flex-col gap-0.5">
                {datos.sinAsignar.map((vehiculo) => (
                  <li key={vehiculo.placa} className="flex justify-between gap-2">
                    <span className="app-id">{vehiculo.placa}</span>
                    <span className={vehiculo.taller ? "rounded-field bg-warning px-1.5 font-bold text-warning-content" : undefined}>
                      {vehiculo.ubicacion}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-bold">TOTAL {datos.totalVehiculos} VEHÍCULOS</p>
            </div>
          </div>

          {datos.sinCubrir.length > 0 && (
            <Alert variante="warning" titulo={`SIN CUBRIR (${datos.sinCubrir.length})`}>
              <ul className="list-disc pl-4" data-sin-cubrir>
                {datos.sinCubrir.map((texto) => (
                  <li key={texto}>{texto}</li>
                ))}
              </ul>
            </Alert>
          )}
        </>
      )}

      {agregando && (
        <ModalNota
          fecha={fecha}
          resumen={resumen}
          onCerrar={() => setAgregando(false)}
          onGuardada={(nota) => {
            setAgregando(false);
            onAviso(nota.tipo === "CITA" ? "Cita de taller agregada al reporte." : "Nota agregada al reporte.");
            releer();
          }}
        />
      )}
    </section>
  );
};

/** «Agregar nota o cita de taller»: el tipo, el conductor y la placa (de la cita) y el detalle. */
const ModalNota: FC<{
  fecha: string;
  resumen: ResumenJornadaDaf;
  onCerrar: () => void;
  onGuardada: (nota: NotaDistribucion) => void;
}> = ({ fecha, resumen, onCerrar, onGuardada }) => {
  const [tipo, setTipo] = useState<TipoNotaDistribucion>("CITA");
  const [conductor, setConductor] = useState("");
  const [placa, setPlaca] = useState("");
  const [detalle, setDetalle] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      onGuardada(
        await DistribucionService.agregarNota(fecha, {
          tipo,
          conductor: tipo === "CITA" ? conductor || null : null,
          placa: tipo === "CITA" ? placa || null : null,
          detalle: detalle.trim(),
        }),
      );
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      kicker="REPORTE DE DISTRIBUCIÓN"
      titulo="Agregar nota o cita de taller"
      onCerrar={onCerrar}
      bloqueado={guardando}
      pie={
        <>
          <ModalButton accion="cancelar" onClick={onCerrar}>
            Cancelar
          </ModalButton>
          <ModalButton
            accion="guardar"
            cargando={guardando}
            motivoDeshabilitado={detalle.trim() === "" ? "Escriba el detalle." : null}
            onClick={() => void guardar()}
          >
            Agregar
          </ModalButton>
        </>
      }
    >
      <SegmentedControl
        id="tipo-nota-distribucion"
        etiqueta="Tipo"
        opciones={[
          { valor: "CITA", nombre: "Cita de taller" },
          { valor: "NOTA", nombre: "Nota libre" },
        ]}
        valor={tipo}
        onCambiar={(valor) => setTipo(valor === "NOTA" ? "NOTA" : "CITA")}
      />
      {tipo === "CITA" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="nota-conductor" etiqueta="Conductor">
            <Select value={conductor} onChange={(evento) => setConductor(evento.target.value)}>
              <option value="">Sin conductor</option>
              {resumen.conductores.map((c) => (
                <option key={c.id} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="nota-placa" etiqueta="Placa">
            <Select value={placa} onChange={(evento) => setPlaca(evento.target.value)}>
              <option value="">Sin placa</option>
              {resumen.vehiculos.lista.map((v) => (
                <option key={v.id} value={v.placa}>
                  {v.placa}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}
      <Field id="nota-detalle" etiqueta="Detalle" obligatorio>
        <Textarea
          value={detalle}
          maxLength={300}
          placeholder={tipo === "CITA" ? "Cita Ambacar 08:00" : "Lo que debe saber el turno"}
          onChange={(evento) => setDetalle(evento.target.value)}
        />
      </Field>
      {error && <Alert variante="error">{error}</Alert>}
    </Modal>
  );
};

export default ReporteDistribucion;
