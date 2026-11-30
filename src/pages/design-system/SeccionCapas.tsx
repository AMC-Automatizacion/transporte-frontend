/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Catálogo vivo del sistema de diseño
 * Archivo: SeccionCapas.tsx
 * Responsabilidad: La sección «Capas» del catálogo `/dev/design-system`: botones que abren el modal
 *   (con pasos y con cambios), la confirmación de eliminar escribiendo el nombre, el cajón, el popover
 *   y los avisos breves de verdad; y una lista estática de avisos y la barra de pasos para mirarlos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Solo desarrollo: la monta `pages/DesignSystemPage.tsx` y no llega al paquete de producción. Los datos
 * son inventados (secciones 16-20 de `docs/SIGOC_Design_System_Ejecucion.html`).
 */

import { useRef, useState, type FC } from "react";

import Button from "../../components/ui/Button.tsx";
import Card from "../../components/ui/Card.tsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.tsx";
import Drawer from "../../components/ui/Drawer.tsx";
import Modal, { BotonCapa } from "../../components/ui/Modal.tsx";
import Popover from "../../components/ui/Popover.tsx";
import StepBar from "../../components/ui/StepBar.tsx";
import { MuestraToast } from "../../components/ui/ToastContainer.tsx";
import { toast, type FamiliaToast } from "../../utils/mensaje.ts";

type CapaAbierta = "modal" | "eliminar" | "cajon" | null;

/** Los avisos de muestra, uno por familia. */
const AVISOS: { familia: FamiliaToast; titulo: string }[] = [
  { familia: "exito", titulo: "Vehículo registrado" },
  { familia: "error", titulo: "No se pudo guardar" },
  { familia: "advertencia", titulo: "Hay 2 campos incompletos" },
  { familia: "info", titulo: "Matriz en proceso" },
];

const SeccionCapas: FC = () => {
  const [abierta, setAbierta] = useState<CapaAbierta>(null);
  const [nombre, setNombre] = useState("");
  const [popover, setPopover] = useState(false);
  const ancla = useRef<HTMLButtonElement>(null);
  const cerrar = () => {
    setAbierta(null);
    setNombre("");
  };

  return (
    <section className="flex flex-col gap-4" aria-label="Capas">
      <h2 className="text-lg font-semibold text-app-strong">Capas</h2>

      <div className="flex flex-wrap gap-3">
        <Button variante="primary" onClick={() => setAbierta("modal")}>
          Abrir modal
        </Button>
        <Button variante="softError" onClick={() => setAbierta("eliminar")}>
          Confirmar eliminación
        </Button>
        <Button onClick={() => setAbierta("cajon")}>Abrir cajón (640 px)</Button>
        <Button ref={ancla} onClick={() => setPopover(true)}>
          Abrir popover de horario
        </Button>
        {AVISOS.map(({ familia, titulo }) => (
          <Button key={familia} variante="ghost" onClick={() => toast[familia](titulo)}>
            Aviso: {titulo}
          </Button>
        ))}
      </div>

      <h3 className="text-sm font-semibold text-app-strong">Avisos breves (muestra estática)</h3>
      <div className="flex max-w-sm flex-col gap-2">
        {AVISOS.map(({ familia, titulo }) => (
          <MuestraToast key={familia} familia={familia} titulo={titulo} />
        ))}
      </div>

      <h3 className="text-sm font-semibold text-app-strong">Barra de pasos</h3>
      <StepBar
        pasos={[
          { id: "horario", etiqueta: "Horario", completo: true },
          { id: "personal", etiqueta: "Personal", completo: true },
          { id: "transporte", etiqueta: "Transporte", completo: false },
        ]}
        falta="punto de encuentro"
        onCancelar={() => undefined}
        principal={{ texto: "Enviar a aprobación", onClick: () => undefined }}
      />

      <Modal
        abierto={abierta === "modal"}
        onCerrar={cerrar}
        hayCambios={nombre !== ""}
        kicker="Registro · operativo"
        titulo="Enviar a aprobación"
        pasos={{ etiquetas: ["Revisión", "Confirmación"], actual: 0 }}
        pie={
          <>
            <BotonCapa accion="cancelar" onClick={cerrar}>
              Cancelar
            </BotonCapa>
            <BotonCapa
              accion="guardar"
              onClick={() => {
                cerrar();
                toast.exito("Operativo enviado a aprobación");
              }}
            >
              Enviar
            </BotonCapa>
          </>
        }
      >
        <Card titulo="Resumen" rejilla>
          <p className="text-sm">
            <span className="text-ayuda">Zonal</span>
            <br />
            <b>Centro</b>
          </p>
          <p className="text-sm">
            <span className="text-ayuda">Horario</span>
            <br />
            <b>8:00 AM – 1:49 PM</b>
          </p>
        </Card>
        <label className="flex flex-col gap-1 text-xs font-bold text-app-label">
          Comentario (escriba algo y cierre: pregunta antes de descartar)
          <input className="input input-bordered" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
      </Modal>

      <ConfirmDialog
        abierto={abierta === "eliminar"}
        variante="peligro"
        antetitulo="Flota · eliminar"
        titulo="Eliminar vehículo"
        mensaje="Se eliminará PMA-3370. Esta acción no se puede deshacer."
        textoPrincipal="Eliminar"
        confirmarEscribiendo="PMA-3370"
        onPrincipal={() => toast.exito("Vehículo PMA-3370 eliminado")}
        onExito={cerrar}
        onSecundario={cerrar}
      />

      <Drawer
        abierto={abierta === "cajon"}
        titulo="Reparto de personal"
        subtitulo="Registro · reparto"
        ancho="md"
        onCerrar={cerrar}
        onGuardar={() => {
          cerrar();
          toast.exito("Reparto guardado");
        }}
        textoGuardar="Guardar reparto"
        masAcciones={[{ texto: "Reemitir", onClick: cerrar }]}
        estadoPie={{ tono: "listo", texto: "Listo para guardar" }}
      >
        <Card titulo="Grupo 1 · Inspección">
          <p className="text-sm">Juan Pérez · María Andrade</p>
        </Card>
        <Card titulo="Grupo 2 · Control">
          <p className="text-sm">Luis Cando</p>
        </Card>
      </Drawer>

      <Popover
        ancla={ancla}
        abierto={popover}
        onCerrar={() => setPopover(false)}
        kicker="Horario"
        titulo="Editar horario"
        pie={
          <>
            <BotonCapa accion="cancelar" onClick={() => setPopover(false)}>
              Cancelar
            </BotonCapa>
            <BotonCapa accion="guardar" onClick={() => setPopover(false)}>
              Aplicar
            </BotonCapa>
          </>
        }
      >
        <p className="text-sm text-ayuda">8:00 AM – 1:49 PM</p>
      </Popover>
    </section>
  );
};

export default SeccionCapas;
