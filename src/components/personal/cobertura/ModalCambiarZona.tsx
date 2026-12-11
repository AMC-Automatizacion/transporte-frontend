/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cobertura por turnos (Instrucción)
 * Archivo: ModalCambiarZona.tsx
 * Responsabilidad: Cambiar la zona (y la denominación) de una persona de Instrucción, con confirmación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-05
 *
 * LA ZONA VIVE EN LA FICHA (`func_zonal_id`), no en la matriz: cambiarla aquí la cambia también en
 * el Maestro de personal y en los operativos que se registren desde ahora. Por eso pide
 * CONFIRMACIÓN antes de escribir, y el padre refresca la tabla del Maestro al terminar.
 *
 * La denominación (Líder zonal, Instructor…) se edita en la misma ventana: antes la fila tenía sus
 * dos desplegables en línea, y sacarlos de la grilla sin un sitio nuevo habría sido perderla.
 *
 * DS DE EJECUCIÓN (2026-11-26): `Drawer` con `Card`, `Field` y `Select` (la zona, con `SearchSelect`
 * desde el DS v4); la confirmación es
 * `ConfirmDialog` (lo que pinta `mensaje.*`).
 *
 * CAJÓN ESTÁNDAR (2026-10-15). Era un `MarcoModal` con el nombre en versalita; ahora es
 * `DrawerLateral` `ancho="md"` con el nombre en el subtítulo. La confirmación es un `MensajeModal`
 * (mensajes estándar, 2026-10-16) y se abre ENCIMA del cajón: la pila de capas hace que Escape
 * cierre solo ella, y si el servidor rechaza el cambio el error queda en ese mismo modal.
 */

import { useState, type FC } from "react";

import Alert from "../../ui/Alert.tsx";
import Card from "../../ui/Card.tsx";
import ConfirmDialog from "../../ui/ConfirmDialog.tsx";
import Drawer, { type EstadoPie } from "../../ui/Drawer.tsx";
import Field from "../../ui/Field.tsx";
import SearchSelect from "../../ui/SearchSelect.tsx";
import Select from "../../ui/Select.tsx";
import { CoberturaService } from "../../../services/cobertura.service.ts";
import type { PersonaCobertura } from "../../../interfaces/Cobertura.ts";
import type { Zonal } from "../../../interfaces/Formulario.ts";
import type { DenominacionInstruccion } from "../../../interfaces/Personal.ts";
import { DENOMINACIONES } from "../../../utils/cobertura.util.ts";

type ModalCambiarZonaProps = {
  /** La persona a la que se cambia la zona. El padre lo monta con `key` por persona. */
  persona: PersonaCobertura;
  zonales: Zonal[];
  /** Tras guardar: el padre actualiza la fila y refresca el Maestro. */
  onGuardado: (
    funcionarioId: number,
    zonalId: number | null,
    denominacion: DenominacionInstruccion | null,
  ) => void;
  onCerrar: () => void;
};

const ModalCambiarZona: FC<ModalCambiarZonaProps> = ({
  persona,
  zonales,
  onGuardado,
  onCerrar,
}) => {
  // Nace con la zona y la denominación actuales (se monta de nuevo para cada persona).
  const [zonalId, setZonalId] = useState<number | null>(persona.zonalId);
  const [denominacion, setDenominacion] =
    useState<DenominacionInstruccion | null>(
      persona.denominacion as DenominacionInstruccion | null,
    );
  const [confirmando, setConfirmando] = useState(false);

  const nombreZona =
    zonales.find((z) => z.id === zonalId)?.nombre ?? "sin zona";

  /** Si el servidor lo rechaza, lanza: el error se muestra en el modal de la confirmación. */
  const guardar = async (): Promise<void> => {
    await CoberturaService.fijarDatosInstruccion(persona.funcionarioId, {
      zonalId,
      denominacion,
    });
    setConfirmando(false);
    onGuardado(persona.funcionarioId, zonalId, denominacion);
  };

  const sucio =
    zonalId !== persona.zonalId || denominacion !== (persona.denominacion ?? null);
  const estadoPie: EstadoPie = sucio
    ? { tono: "cambios", texto: "Cambios sin guardar" }
    : { tono: "sinCambios", texto: "Sin cambios pendientes" };

  return (
    <>
      <Drawer
        abierto
        ancho="md"
        titulo="Cambiar zona"
        subtitulo={persona.nombre}
        onCerrar={onCerrar}
        sucio={sucio}
        textoGuardar="Cambiar zona"
        onGuardar={() => setConfirmando(true)}
        estadoPie={estadoPie}
      >
        <Card titulo="Zona y denominación">
          <Field etiqueta="Zona" htmlFor="cambiar-zona-zonal" vincular={false}>
            <SearchSelect
              modo="single"
              id="cambiar-zona-zonal"
              etiqueta="Zonas"
              opciones={zonales.map((zonal) => ({ clave: String(zonal.id), texto: zonal.nombre }))}
              valor={zonalId === null ? "" : String(zonalId)}
              onCambio={(clave) => setZonalId(clave ? Number(clave) : null)}
              marcador="Sin zona · buscar…"
            />
          </Field>
          <Field etiqueta="Denominación">
            <Select
              value={denominacion ?? ""}
              onChange={(evento) =>
                setDenominacion(
                  (evento.target.value ||
                    null) as DenominacionInstruccion | null,
                )
              }
            >
              <option value="">— sin denominación —</option>
              {DENOMINACIONES.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Alert variante="warning">
            También cambia en el Maestro de personal y en los operativos que se
            registren desde ahora.
          </Alert>
        </Card>
      </Drawer>

      <ConfirmDialog
        abierto={confirmando}
        variante="advertencia"
        titulo="¿Cambiar la zona?"
        mensaje={`${persona.nombre} pasará a «${nombreZona}». También cambia en el Maestro de personal y en los operativos que se registren desde ahora.`}
        textoPrincipal="Sí, cambiar"
        textoSecundario="Volver"
        tituloError="No se pudo cambiar la zona"
        onPrincipal={guardar}
        onSecundario={() => setConfirmando(false)}
      />
    </>
  );
};

export default ModalCambiarZona;
