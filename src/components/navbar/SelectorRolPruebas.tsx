/**
 * Microservicio: instruccion
 * Módulo: App Shell
 * Feature: Selector de rol (modo prueba)
 * Archivo: SelectorRolPruebas.tsx
 * Responsabilidad: Permitir cambiar de rol/usuario simulado desde el navbar mientras no haya login real.
 *                  TEMPORAL: eliminar cuando el login/JWT esté operativo.
 * Desarrollador: Doris Villavicencio
 * Fecha: 2026-06-30
 */

import { useUser } from "../../hooks/useUser";

const SelectorRolPruebas = () => {
  const { usuarios, usuarioActivoId, cambiarUsuario } = useUser();

  const rolActivo =
    usuarios.find((u) => u.userid === usuarioActivoId)?.rolName ?? "Rol";

  const seleccionar = (userid: number) => {
    cambiarUsuario(userid);
    // Cerrar el dropdown (DaisyUI cierra al perder el foco).
    (document.activeElement as HTMLElement | null)?.blur();
  };

  return (
    <div className="dropdown dropdown-end">
      <div
        tabIndex={0}
        role="button"
        aria-label="Cambiar de rol"
        className="flex cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-semibold tracking-wide text-white transition-colors hover:border-white/60 hover:bg-white/20"
      >
        {rolActivo}
        <svg
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            d="M5.5 7.5L10 12L14.5 7.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <ul
        tabIndex={0}
        className="dropdown-content menu z-[60] mt-2 w-60 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-[0_12px_32px_rgba(15,23,42,0.18)]"
      >
        <li className="menu-title px-3 pb-1 pt-2 text-[0.7rem] uppercase tracking-[0.18em] text-base-content/50">
          Cambiar de rol (prueba)
        </li>
        {usuarios.map((u) => {
          const activo = u.userid === usuarioActivoId;
          return (
            <li key={u.userid}>
              <button
                type="button"
                onClick={() => seleccionar(u.userid)}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                  activo
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-base-content hover:bg-primary/5 hover:text-primary"
                }`}
              >
                {u.rolName}
                {activo && (
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 10.5L8.5 14L15 6.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default SelectorRolPruebas;
