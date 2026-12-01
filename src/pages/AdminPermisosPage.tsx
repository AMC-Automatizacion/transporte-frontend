/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de permisos (RBAC)
 * Archivo: AdminPermisosPage.tsx
 * Responsabilidad: Editar la matriz rol<->permiso: qué puede hacer cada rol, sin desplegar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-16
 *
 * ES LA META DEL RBAC. Se elige un rol y se marcan los permisos que tendrá; al guardar, el
 * servidor reescribe su matriz e invalida su caché, así que el cambio surte efecto en la
 * siguiente petición, sin tocar código. El servidor sigue siendo la autoridad.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `HeaderPage` con «Guardar permisos» como única acción
 * primaria, el rol en la barra de filtros de `DataPanel` y la grilla en `TableShell`, agrupada por
 * módulo.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import Alert from "../components/ui/Alert.tsx";
import Button from "../components/ui/Button.tsx";
import Checkbox from "../components/ui/Checkbox.tsx";
import DataPanel from "../components/ui/DataPanel.tsx";
import EmptyState from "../components/ui/EmptyState.tsx";
import FilterBar, { FiltroSelect } from "../components/ui/FilterBar.tsx";
import HeaderPage from "../components/ui/HeaderPage.tsx";
import Skeleton from "../components/ui/Skeleton.tsx";
import { TableShell } from "../components/ui/Table.tsx";
import { PermisosService, type Permiso } from "../services/permisos.service.ts";
import type { RolDepartamental } from "../config/env.ts";
import { useCatalogoRoles } from "../hooks/useCatalogoRoles.ts";
import { avisoDeFallo, type AvisoTexto } from "../utils/errorApi.util.ts";
import { mensaje } from "../utils/mensaje.ts";

const AdminPermisosPage = () => {
  const { roles, nombreDe } = useCatalogoRoles();

  const [catalogo, setCatalogo] = useState<Permiso[]>([]);
  const [rol, setRol] = useState<string>("");
  const [otorgados, setOtorgados] = useState<Set<string>>(new Set());
  /** Lo que el servidor tiene guardado para el rol: contra esto se decide «Sin cambios». */
  const [guardados, setGuardados] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<AvisoTexto | null>(null);
  /** El guardado se confirma con un aviso breve (antes, `ModalExito`): la matriz no tiene filas. */

  useEffect(() => {
    void (async () => {
      try {
        setCatalogo(await PermisosService.listarPermisos());
      } catch (fallo: unknown) {
        setAviso(avisoDeFallo(fallo));
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  const cargarRol = useCallback(async (codigo: string) => {
    setRol(codigo);
    setAviso(null);
    if (!codigo) {
      setOtorgados(new Set());
      setGuardados(new Set());
      return;
    }
    try {
      const suyos = await PermisosService.permisosDeRol(codigo);
      setOtorgados(new Set(suyos));
      setGuardados(new Set(suyos));
    } catch (fallo: unknown) {
      setAviso(avisoDeFallo(fallo));
    }
  }, []);

  const alternar = (codigo: string): void => {
    setOtorgados((actuales) => {
      const copia = new Set(actuales);
      if (copia.has(codigo)) copia.delete(codigo);
      else copia.add(codigo);
      return copia;
    });
  };

  const guardar = async (): Promise<void> => {
    if (!rol) return;
    setGuardando(true);
    try {
      const resultado = await PermisosService.guardarPermisosDeRol(
        rol,
        [...otorgados],
      );
      setOtorgados(new Set(resultado));
      setGuardados(new Set(resultado));
      // Un HITO (M7): modal de éxito.
      void mensaje.exito({
        titulo: `Permisos de ${nombreDe(rol as RolDepartamental)} guardados`,
        mensaje: "El cambio rige desde la próxima petición.",
        textoPrincipal: "Aceptar",
      });
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron guardar los permisos" });
    } finally {
      setGuardando(false);
    }
  };

  const hayCambios =
    otorgados.size !== guardados.size || [...otorgados].some((codigo) => !guardados.has(codigo));

  // Agrupado por módulo, que es como se lee la matriz.
  const porModulo = useMemo(() => {
    const grupos = new Map<string, Permiso[]>();
    for (const permiso of catalogo) {
      const suyos = grupos.get(permiso.modulo) ?? [];
      suyos.push(permiso);
      grupos.set(permiso.modulo, suyos);
    }
    return [...grupos.entries()];
  }, [catalogo]);

  const motivoGuardar = !rol ? "Elija un rol." : !hayCambios ? "Sin cambios." : null;
  const nombreRol = rol ? nombreDe(rol as RolDepartamental) : "";

  return (
    <div className="flex flex-col gap-4">
      <HeaderPage
        kicker="Administración"
        titulo="Permisos por rol"
        subtitulo="Elija un rol y marque lo que puede hacer. El servidor reescribe su matriz al guardar; el acceso deja de estar en el código."
        acciones={
          <Button
            variante="primary"
            onClick={() => void guardar()}
            cargando={guardando}
            motivoDeshabilitado={motivoGuardar}
          >
            {guardando ? "Guardando…" : "Guardar permisos"}
          </Button>
        }
      />

      {aviso && (
        <Alert variante={aviso.variante} titulo="No se pudieron cargar los permisos">
          {aviso.texto}
        </Alert>
      )}

      <DataPanel
        titulo={rol ? nombreRol : "Permisos del rol"}
        contador={
          cargando
            ? "Cargando…"
            : rol
              ? `${otorgados.size} de ${catalogo.length} permisos`
              : `${catalogo.length} permisos`
        }
        filtros={
          <FilterBar etiqueta="Filtro de rol">
            <FiltroSelect
              id="rol"
              etiqueta="Rol"
              value={rol}
              onChange={(evento) => void cargarRol(evento.target.value)}
              disabled={guardando}
            >
              <option value="">— elija un rol —</option>
              {roles.map((r) => (
                <option key={r.codigo} value={r.codigo}>
                  {r.nombre}
                </option>
              ))}
            </FiltroSelect>
          </FilterBar>
        }
      >
        {cargando ? (
          <Skeleton filas={5} />
        ) : rol === "" ? (
          <EmptyState icono="permisos" titulo="Elija un rol para ver y editar sus permisos." />
        ) : (
          // La grilla rol × permiso no es una lista: filas agrupadas por módulo en `TableShell`.
          <TableShell
            etiqueta={`Permisos de ${nombreRol}`}
          >
            <thead>
              <tr>
                <th scope="col">
                  Otorgado
                </th>
                <th scope="col">Permiso</th>
                <th scope="col">Código</th>
              </tr>
            </thead>
            {porModulo.map(([modulo, permisos]) => (
              <tbody key={modulo}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={3}
                    className="bg-neutro-fondo text-xs font-bold uppercase text-ayuda"
                  >
                    {modulo}
                  </th>
                </tr>
                {permisos.map((permiso) => (
                  <tr key={permiso.codigo}>
                    <td>
                      <Checkbox
                        aria-label={permiso.descripcion}
                        checked={otorgados.has(permiso.codigo)}
                        onChange={() => alternar(permiso.codigo)}
                        deshabilitado={guardando}
                      />
                    </td>
                    <td>
                      {permiso.descripcion}
                    </td>
                    <td>
                      <span className="app-id">{permiso.codigo}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </TableShell>
        )}
      </DataPanel>
    </div>
  );
};

export default AdminPermisosPage;
