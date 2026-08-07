/**
 * Módulo: Común
 * Feature: Confirmaciones
 * Archivo: ModalExito.tsx
 * Responsabilidad: Pop-up de éxito reutilizable para confirmar acciones (enviado, aprobado,
 *                  guardado, etc.). Se muestra centrado; al aceptar ejecuta el onClose. Uso
 *                  estándar del proyecto para el feedback de acciones confirmadas.
 * Desarrollador: Doris Villavicencio
 * Fecha: 2026-07-15
 */

interface ModalExitoProps {
  abierto: boolean;
  mensaje: string;
  titulo?: string;
  textoBoton?: string;
  onClose: () => void;
}

const ModalExito = ({ abierto, mensaje, titulo = "¡Listo!", textoBoton = "Aceptar", onClose }: ModalExitoProps) => {
  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/15">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-9 w-9 stroke-current text-success" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-bold text-gray-900">{titulo}</h3>
        <p className="mt-1 text-sm text-gray-600">{mensaje}</p>
        <button type="button" className="btn btn-success mt-6 w-full text-white" onClick={onClose} autoFocus>
          {textoBoton}
        </button>
      </div>
    </div>
  );
};

export default ModalExito;
