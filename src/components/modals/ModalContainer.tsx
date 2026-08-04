/**
 * Microservicio: resolucion
 * Módulo: N/A
 * Feature: Modales
 * Archivo: ModalContainer.tsx
 * Responsabilidad: Ser el contenedor de todos los modales que se requieran presentar para interacción del usuario
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-04-07 - Integración con ModalContext
 */
import { useEffect, type FC } from "react";
import { useModal } from "../../hooks/useModal";
import { modalRegistry } from "../../interfaces/Modal";
// import { useModal, modalRegistry } from "../../context/ModalContext";

/**
 * Contenedor general que es la capsula en donde se renderizan diferentes modales a lo largo de la aplicación
 */
const ModalContainer: FC = () => {
  const { modal, closeModal } = useModal();

  // Si no hay modal abierto, no renderizar nada
  if (!modal.isOpen || !modal.type) return null;

  // Obtener el componente modal del registro
  const ModalComponent = modalRegistry[modal.type];

  // Si el tipo de modal no existe en el registro, mostrar error
  if (!ModalComponent) {
    console.error(`Modal type not found in registry: ${modal.type}`);
    return null;
  }

  return (
    <ModalContainerDialog>
      <ModalComponent
        caseData={modal.data}
        onClose={closeModal}
        refetchFn={modal.callbacks?.refetchFn}
      />
    </ModalContainerDialog>
  );
};

/**
 * Componente auxiliar que maneja la lógica del dialog HTML
 */
interface ModalContainerDialogProps {
  children: React.ReactNode;
}
const ModalContainerDialog: FC<ModalContainerDialogProps> = ({ children }) => {
  // Una vez el modal se haya renderizado, disparamos el método showModal para que se presente de manera correcta
  useEffect(() => {
    const modal = document.getElementById(
      "contenedorModales",
    ) as HTMLDialogElement | null;

    // Solo abrir si no está ya abierto: en React 19 StrictMode el efecto corre dos veces y
    // llamar showModal() sobre un <dialog> ya abierto lanza InvalidStateError (dejaba el modal
    // montado pero sin mostrarse). El guard evita el error y garantiza que se abra.
    if (modal && !modal.open) {
      modal.showModal();
    }
  }, []);

  // console.log("renderizado del modal general");

  return (
    <dialog
      id="contenedorModales"
      className="modal"
    >
      {/* max-w-5xl */}
      {/* <div className="modal-box w-11/12 relative">{children}</div> */}
      {children}
    </dialog>
  );
};

export default ModalContainer;