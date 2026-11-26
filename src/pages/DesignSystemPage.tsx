/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Sistema de diseño
 * Archivo: DesignSystemPage.tsx
 * Responsabilidad: Mostrar en una sola página las piezas del sistema de diseño, para revisarlas a ojo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * SOLO EN DESARROLLO. La ruta `/dev/design-system` se declara únicamente con `import.meta.env.DEV`
 * (`config/routes.tsx`), así que esta página no llega al paquete de producción. No consulta el
 * servidor ni muestra datos reales: los registros de la tabla son inventados.
 *
 * Es el catálogo vivo de la guía (2026-11-14): escalas (radio, sombra, texto), paleta de estados,
 * botones por variante y tamaño, insignias, avisos tenues, el campo (ayuda o error), las acciones de
 * fila en su orden fijo y el transporte en tabla y en tarjeta. Si una pieza cambia, aquí se ve.
 */

import { useState, type FC, type ReactNode } from "react";

import AccionesFila from "../components/common/AccionesFila.tsx";
import AvisoEnLinea, {
  type VarianteAviso,
} from "../components/common/AvisoEnLinea.tsx";
import Boton, {
  type TamanoBoton,
  type VarianteBoton,
} from "../components/common/Boton.tsx";
import CampoDrawer from "../components/common/CampoDrawer.tsx";
import DrawerLateral, {
  type AnchoDrawer,
} from "../components/common/DrawerLateral.tsx";
import EstadoTransporte from "../components/common/EstadoTransporte.tsx";
import Insignia, {
  type VarianteInsignia,
} from "../components/common/Insignia.tsx";
import PanelTabla from "../components/common/PanelTabla.tsx";
import StatusBadge from "../components/common/StatusBadge.tsx";
import {
  CLASE_CELDA_SIN_ASIGNAR,
  TEXTO_SIN_ASIGNAR,
} from "../utils/estadoTransporte.util.ts";

const VARIANTES_BOTON: VarianteBoton[] = [
  "primario",
  "secundario",
  "acento",
  "exito",
  "advertencia",
  "peligro",
  "destructiva",
  "peligroTexto",
  "enlace",
  "peligroRelleno",
];
const TAMANOS: TamanoBoton[] = ["sm", "md", "lg"];
const INSIGNIAS: VarianteInsignia[] = [
  "exito",
  "aviso",
  "error",
  "info",
  "neutro",
  "suave",
];
const AVISOS: VarianteAviso[] = [
  "info",
  "exito",
  "advertencia",
  "error",
  "neutro",
];
const ESTADOS = [
  "Pendiente",
  "En revisión",
  "Devuelto",
  "Aprobado",
  "Listo para aprobar",
  "Aprobado y firmado",
  "Ventana abierta",
  "Ventana cerrada",
];
const FAMILIAS = ["exito", "aviso", "error", "info", "neutro"] as const;
const RADIOS = [
  "rounded-control",
  "rounded-card",
  "rounded-panel",
  "rounded-badge",
];
const SOMBRAS = ["shadow-sm", "shadow-lg"];
const TEXTOS = [
  ["text-11", "11 px · notas al pie"],
  ["text-xs", "12 px · etiquetas de tabla"],
  ["text-13", "13 px · cuerpo de tabla"],
  ["text-sm", "14 px · cuerpo y formularios"],
  ["text-lg", "16 px · subtítulos"],
  ["text-2xl", "20 px · título de cajón"],
] as const;

/* Las clases enteras, para que Tailwind las encuentre al compilar. */
const MUESTRA_FAMILIA: Record<(typeof FAMILIAS)[number], string> = {
  exito: "bg-exito-fondo border-exito-borde text-exito-texto",
  aviso: "bg-aviso-fondo border-aviso-borde text-aviso-texto",
  error: "bg-error-fondo border-error-borde text-error-texto",
  info: "bg-info-fondo border-info-borde text-info-texto",
  neutro: "bg-neutro-fondo border-neutro-borde text-neutro-texto",
};

const Seccion: FC<{ titulo: string; children: ReactNode }> = ({
  titulo,
  children,
}) => (
  <section className="flex flex-col gap-3" aria-label={titulo}>
    <h2 className="text-lg font-semibold text-app-strong">{titulo}</h2>
    {children}
  </section>
);

const nada = () => undefined;

const DesignSystemPage: FC = () => {
  const [cajon, setCajon] = useState<AnchoDrawer | null>(null);

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 bg-base-100 p-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm uppercase tracking-[0.18em] text-app-muted">
          Solo desarrollo
        </p>
        <h1 className="text-3xl font-semibold text-secondary">
          Sistema de diseño
        </h1>
        <p className="text-sm text-ayuda">
          Las piezas comunes del Cuadro de Colores, con datos inventados.
        </p>
      </header>

      <Seccion titulo="Escalas">
        <div className="flex flex-wrap gap-4">
          {RADIOS.map((radio) => (
            <div
              key={radio}
              className={`flex h-20 w-36 items-center justify-center border border-base-300 bg-base-200 text-13 ${radio}`}
            >
              {radio}
            </div>
          ))}
          {SOMBRAS.map((sombra) => (
            <div
              key={sombra}
              className={`flex h-20 w-36 items-center justify-center rounded-card bg-base-100 text-13 ${sombra}`}
            >
              {sombra}
            </div>
          ))}
        </div>
        <ul className="flex flex-col gap-1">
          {TEXTOS.map(([clase, uso]) => (
            <li key={clase} className={`${clase} text-app-strong`}>
              {uso}
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Paleta de estados">
        <div className="flex flex-wrap gap-3">
          {FAMILIAS.map((familia) => (
            <div
              key={familia}
              className={`rounded-control border px-3 py-2 text-13 font-semibold ${MUESTRA_FAMILIA[familia]}`}
            >
              {familia}
            </div>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Botones">
        {TAMANOS.map((tamano) => (
          <div key={tamano} className="flex flex-wrap items-center gap-2">
            <span className="w-8 text-13 text-app-muted">{tamano}</span>
            {VARIANTES_BOTON.map((variante) => (
              <Boton
                key={variante}
                variante={variante}
                tamano={tamano}
                onClick={nada}
              >
                {variante}
              </Boton>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-8 text-13 text-app-muted">apag.</span>
          <Boton variante="primario" motivoDeshabilitado="Sin cambios">
            Guardar
          </Boton>
          <Boton motivoDeshabilitado="No aplica">Exportar</Boton>
        </div>
      </Seccion>

      <Seccion titulo="Insignias y estados">
        <div className="flex flex-wrap gap-2">
          {INSIGNIAS.map((variante) => (
            <Insignia key={variante} variante={variante}>
              {variante}
            </Insignia>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {ESTADOS.map((estado) => (
            <StatusBadge key={estado} estado={estado} />
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Avisos en línea (tenues)">
        {AVISOS.map((variante) => (
          <AvisoEnLinea
            key={variante}
            variante={variante}
            titulo={`Aviso ${variante}`}
          >
            Texto del aviso en el color fuerte de siempre; el color va en el
            fondo, el borde y el icono.
          </AvisoEnLinea>
        ))}
      </Seccion>

      <Seccion titulo="Campos: ayuda o error">
        <div className="grid gap-4 md:grid-cols-2">
          <CampoDrawer etiqueta="Placa" requerido ayuda="Formato AAA-9999">
            <input
              className="input input-bordered w-full"
              defaultValue="PMA-3370"
            />
          </CampoDrawer>
          <CampoDrawer
            etiqueta="Placa"
            requerido
            ayuda="Formato AAA-9999"
            error="Ya existe un vehículo con esa placa."
          >
            <input
              className="input input-bordered input-error w-full"
              defaultValue="PMA-3370"
            />
          </CampoDrawer>
        </div>
      </Seccion>

      <Seccion titulo="Cajones">
        <div className="flex flex-wrap gap-2">
          {(["sm", "md", "lg"] as const).map((ancho) => (
            <Boton key={ancho} onClick={() => setCajon(ancho)}>
              Abrir cajón {ancho}
            </Boton>
          ))}
        </div>
      </Seccion>

      <PanelTabla titulo="Tabla de ejemplo">
        <div className="app-data-table-shell overflow-x-auto">
          <table className="app-data-table table table-sm w-full">
            <thead>
              <tr className="app-data-table-header-row text-xs uppercase tracking-[0.16em] text-app-label">
                <th scope="col">Identificador</th>
                <th scope="col">Tipo de control</th>
                <th scope="col">Institución</th>
                <th scope="col">Transporte</th>
                <th scope="col">Conductor</th>
                <th scope="col">Estado</th>
                <th scope="col" className="text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-mono">OCPMO-001</td>
                <td>Control de ventas</td>
                <td>Policía Nacional</td>
                <td>Completo</td>
                <td className={CLASE_CELDA_SIN_ASIGNAR}>{TEXTO_SIN_ASIGNAR}</td>
                <td>
                  <StatusBadge estado="Pendiente" />
                </td>
                <td>
                  <AccionesFila
                    nombre="OCPMO-001"
                    modo="icono"
                    editar={{ onClick: nada }}
                    propia={{
                      texto: "Agregar adicional",
                      icono: "agregar",
                      onClick: nada,
                    }}
                    eliminar={{ onClick: nada }}
                  />
                </td>
              </tr>
              <tr>
                <td className="font-mono">OCPMO-002</td>
                <td>Espacio público</td>
                <td>—</td>
                <td>Propios medios</td>
                <td>
                  <EstadoTransporte texto="Propios medios" tono="neutro" />
                </td>
                <td>
                  <StatusBadge estado="Aprobado" />
                </td>
                <td>
                  <AccionesFila
                    nombre="OCPMO-002"
                    modo="icono"
                    editar={{
                      onClick: nada,
                      motivo: "La ventana de carga está cerrada.",
                    }}
                    estado={{ tipo: "desactivar", onClick: nada }}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </PanelTabla>

      <DrawerLateral
        abierto={cajon !== null}
        ancho={cajon ?? "md"}
        titulo={`Cajón ${cajon ?? ""}`}
        subtitulo="Ejemplo del sistema de diseño"
        ayuda="Un solo primario en el pie; lo demás, en «Más acciones»."
        onCerrar={() => setCajon(null)}
        onGuardar={() => setCajon(null)}
        textoGuardar="Guardar"
        masAcciones={[
          { texto: "Reemitir", icono: "actualizar", onClick: nada },
          {
            texto: "Enviar por correo",
            icono: "correo",
            onClick: nada,
            motivo: "No hay firmadas.",
          },
        ]}
      >
        <CampoDrawer
          etiqueta="Nombre"
          requerido
          ayuda="Como figura en la cédula."
        >
          <input className="input input-bordered w-full" />
        </CampoDrawer>
      </DrawerLateral>
    </main>
  );
};

export default DesignSystemPage;
