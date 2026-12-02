/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: DrawerConductor.tsx
 * Responsabilidad: El cajón de alta y edición de un conductor, en «Flota y garajes» y en
 *                  «Planificar el día».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA SOLA FICHA (D6). Desde el cajón estándar (2026-10-15) también la abre «Planificar el día» para
 * completar a un conductor incompleto (`CompletarConductor`); se retiraron `ModalConductor` y
 * `ModalCompletarConductor`. Mismo componente para crear y para editar: cambian el título, el
 * subtítulo y que la cédula quede fija.
 *
 * LA CÉDULA REPETIDA SE AVISA EN VIVO y bloquea: se compara contra el maestro entero, incluidos
 * los dados de baja, porque el servidor también los cuenta (y lo que procede es reactivarlo). El
 * resto de errores aparece solo después de intentar guardar. Cerrar con cambios pregunta.
 *
 * Al editar a un conductor activo con la ficha incompleta, arriba se dice qué le falta (los
 * `faltantes` del servidor: vehículo habitual, jornada laboral, patrón), que es por lo que se abre.
 *
 * LO QUE FALTA SE SEÑALA (`senalarFaltantes`, 2026-10-06, desde «Planificar el día»). Sector,
 * jornada laboral y acta de parqueadero vigente (`faltantesDeConductor`, espejo del paso 1) llevan borde
 * de error y «Falta este dato» (regla 6), y el foco va al primero. Es una SEÑAL, no una
 * validación: se puede guardar sin completarlos. Se apaga en cuanto el campo cambia.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Drawer` y el aviso de faltantes en `Alert`; los campos
 * son los de `CamposConductor` (`Card` + `Field`).
 *
 * EL ALTA LEE A LA PERSONA DE AUTH CENTRAL (2026-12-01, plan `PLAN-conductor-desde-auth.md`), como
 * «Nuevo funcionario»: con `directorio`, dos pasos con los puntos del DS. Paso 1, el MISMO
 * `PasoBuscarPersona` de Personal (`paraConductor`: arranca en la Dirección Administrativa
 * Financiera, oculta a quien ya es conductor y no deja elegirlo); paso 2, la ficha de siempre con la
 * cédula y el nombre de Auth bloqueados («Cambiar persona» vuelve al paso 1) y el teléfono de su
 * ficha de Personal si la tiene. «¿No aparece? Registro manual» abre el paso 2 con todo editable y un
 * aviso. Lo que viaja suma `authId`; el servidor responde 409 «Ya es conductor» con una cédula repetida.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useMemo, useState, type FC } from "react";
import PasoBuscarPersona from "../personal/PasoBuscarPersona.tsx";
import { paraConductor } from "../personal/propositoDirectorio.ts";
import Button from "../ui/Button.tsx";
import { PasosCapa } from "../ui/Modal.tsx";
import type { FilaDirectorio } from "../../interfaces/DirectorioAuth.ts";

import CamposConductor from "./CamposConductor.tsx";
import Drawer from "../ui/Drawer.tsx";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import { faltantesDeConductor, textoFaltantes } from "../../utils/flota.util.ts";
import {
  cedulaRepetida,
  erroresConductor,
  estadoDelPie,
  obligatoriosVaciosConductor,
  pendientesConductor,
  textoCedulaRepetida,
  valoresConductor,
  type ValoresConductor,
} from "../../utils/formularioFlota.util.ts";
import Alert from "../ui/Alert.tsx";

/** Los campos que señala cada dato faltante, en el orden en que se enfocan. */
const camposFaltantes = (conductor: Conductor | null): (keyof ValoresConductor)[] => {
  if (!conductor?.activo) return [];
  const faltan = faltantesDeConductor(conductor);
  const campos: (keyof ValoresConductor)[] = [];
  if (faltan.includes("sector")) campos.push("sector");
  if (faltan.includes("jornada")) campos.push("jornadaLaboralId");
  if (faltan.includes("parqueadero")) {
    campos.push("actaParqueaderoNumero", "actaParqueaderoDesde", "actaParqueaderoHasta");
  }
  return campos;
};

/** El directorio de Auth para el alta (lo consulta la página, como en Personal y disponibilidad). */
export type DirectorioParaAlta = {
  filas: FilaDirectorio[];
  disponible: boolean;
  motivo: string | null;
  cargando: boolean;
  onActualizar: () => void;
};

/** Los rótulos de los puntos de paso del alta. */
const PASOS = ["Buscar persona", "Completar ficha"];

type DrawerConductorProps = {
  /** El que se edita; `null` es un alta. */
  conductor: Conductor | null;
  /** El maestro entero (con los de baja), para la cédula repetida. */
  conductores: Conductor[];
  vehiculos: Vehiculo[];
  guardando: boolean;
  errorServidor: string | null;
  /** `authId`: el usuario de Auth del que salió la persona; sin él, registro manual. */
  onGuardar: (valores: ValoresConductor, authId?: number) => void;
  /** Con él, el alta empieza buscando a la persona en Auth central (2026-12-01). */
  directorio?: DirectorioParaAlta;
  onCerrar: () => void;
  /** Desde «Planificar el día»: señala lo que le falta para planificar y enfoca el primero. */
  senalarFaltantes?: boolean;
};

const DrawerConductor: FC<DrawerConductorProps> = ({
  conductor,
  conductores,
  vehiculos,
  guardando,
  errorServidor,
  onGuardar,
  onCerrar,
  senalarFaltantes = false,
  directorio,
}) => {
  const idBase = useId();
  const esAlta = conductor === null;
  const conPasos = esAlta && directorio !== undefined;
  const iniciales = useMemo(() => valoresConductor(conductor), [conductor]);
  const [valores, setValores] = useState<ValoresConductor>(iniciales);
  // ── El alta desde Auth: paso, persona elegida (o registro manual) y la búsqueda del paso 1.
  const [paso, setPaso] = useState<1 | 2>(conPasos ? 1 : 2);
  const [elegidaId, setElegidaId] = useState<number | null>(null);
  const [persona, setPersona] = useState<FilaDirectorio | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const proposito = useMemo(() => paraConductor(conductores), [conductores]);
  const [intentado, setIntentado] = useState(false);
  const faltantes = useMemo(
    () => (senalarFaltantes ? camposFaltantes(conductor) : []),
    [senalarFaltantes, conductor],
  );

  const errores = erroresConductor(valores, conductor, conductores);
  const pendientes = pendientesConductor(errores);
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(iniciales);
  const repetido = esAlta ? cedulaRepetida(valores.cedula, conductores, null) : undefined;
  const sinCambios = !esAlta && !hayCambios;

  // El foco al primer faltante, después del foco inicial del cajón.
  const primero = faltantes[0];
  useEffect(() => {
    if (!primero) return;
    const espera = window.setTimeout(() => {
      document.getElementById(`${idBase}-${primero}`)?.focus();
    }, 0);
    return () => window.clearTimeout(espera);
  }, [idBase, primero]);

  const cambiar = <K extends keyof ValoresConductor>(campo: K, valor: ValoresConductor[K]) =>
    setValores((antes) => ({ ...antes, [campo]: valor }));

  const errorDe = (campo: keyof ValoresConductor): string | null => {
    if (campo === "cedula" && repetido) return textoCedulaRepetida(repetido);
    return intentado ? (errores[campo] ?? null) : null;
  };

  const guardar = () => {
    setIntentado(true);
    if (pendientes.length > 0 || guardando) return;
    if (sinCambios) return;
    onGuardar(valores, persona?.authId);
  };

  /** Paso 1 → 2 con la persona de Auth: cédula y nombre de Auth; teléfono de su ficha de Personal. */
  const continuarCon = (fila: FilaDirectorio) => {
    setPersona(fila);
    setElegidaId(fila.authId);
    setValores({
      ...iniciales,
      cedula: fila.cedula,
      nombreCompleto: fila.nombre.toUpperCase(),
      telefono: fila.ficha?.telefono ?? "",
    });
    setIntentado(false);
    setPaso(2);
  };
  const continuar = () => {
    const fila = directorio?.filas.find((una) => una.authId === elegidaId);
    if (fila) continuarCon(fila);
  };
  /** «¿No aparece? Registro manual»: el paso 2 con cédula y nombre editables. */
  const registroManual = () => {
    setPersona(null);
    setElegidaId(null);
    setValores(iniciales);
    setIntentado(false);
    setPaso(2);
  };
  const volverAlPaso1 = () => {
    setIntentado(false);
    setPaso(1);
  };
  const enPaso1 = conPasos && paso === 1;
  const manual = conPasos && paso === 2 && persona === null;

  return (
    <Drawer
      abierto
      ancho="lg"
      titulo={esAlta ? "Nuevo conductor" : "Editar conductor"}
      subtitulo={
        esAlta
          ? "La DAF le asigna el transporte de los operativos."
          : `${conductor.nombreCompleto} · C.I. ${conductor.cedula}`
      }
      ayuda={
        senalarFaltantes
          ? "La misma ficha de «Flota y garajes». Lo que se guarde aquí vale para toda la flota."
          : undefined
      }
      onCerrar={onCerrar}
      sucio={hayCambios || elegidaId !== null}
      guardando={guardando}
      onGuardar={enPaso1 ? continuar : guardar}
      textoGuardar={enPaso1 ? "Continuar →" : undefined}
      estadoPie={
        enPaso1
          ? { tono: elegidaId === null ? "pendiente" : "listo", texto: elegidaId === null ? "Elija una persona" : "1 persona seleccionada" }
          : estadoDelPie(
              intentado,
              pendientes,
              obligatoriosVaciosConductor(valores, esAlta),
              !esAlta,
              hayCambios,
            )
      }
      motivoGuardar={enPaso1 ? (elegidaId === null ? "Elija a una persona del directorio." : null) : sinCambios ? "Sin cambios" : null}
      guardarPendiente={!enPaso1 && pendientes.length > 0}
      errorServidor={errorServidor}
      extraPie={
        enPaso1 ? (
          <Button variante="ghost" tamano="sm" onClick={registroManual}>
            ¿No aparece? Registro manual
          </Button>
        ) : undefined
      }
      accionesPie={
        conPasos && paso === 2 ? (
          <Button variante="outline" onClick={volverAlPaso1} deshabilitado={guardando}>
            ← Volver
          </Button>
        ) : undefined
      }
    >
      {conPasos && <PasosCapa etiquetas={PASOS} actual={paso - 1} />}
      {enPaso1 && directorio ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <PasoBuscarPersona
            proposito={proposito}
            filas={directorio.filas}
            disponible={directorio.disponible}
            motivo={directorio.motivo}
            cargando={directorio.cargando}
            onActualizar={directorio.onActualizar}
            elegidaId={elegidaId}
            onSeleccionar={(fila) => setElegidaId(fila.authId)}
            onAvanzar={continuarCon}
            onRegistroManual={registroManual}
            busqueda={busqueda}
            onBuscar={setBusqueda}
          />
        </div>
      ) : (
      <>
      {manual && (
        <div data-registro-manual>
          <Alert variante="info">
            <strong>Registro manual:</strong> esta persona no se encontró en Auth central. Escriba la cédula y el
            nombre.
          </Alert>
        </div>
      )}
      {conductor?.activo && textoFaltantes(conductor.faltantes) && (
        <Alert variante="advertencia">{textoFaltantes(conductor.faltantes)}.</Alert>
      )}
      <CamposConductor
        idBase={idBase}
        valores={valores}
        cambiar={cambiar}
        errorDe={errorDe}
        esAlta={esAlta}
        teniaVehiculo={Boolean(conductor?.vehiculoHabitual)}
        vehiculos={vehiculos}
        senalado={(campo) => faltantes.includes(campo) && valores[campo] === iniciales[campo]}
        desdeAuth={
          persona
            ? {
                dependencia: persona.dependencia,
                telefonoPrecargado: Boolean(persona.ficha?.telefono),
                onCambiar: volverAlPaso1,
              }
            : null
        }
      />
      </>
      )}
    </Drawer>
  );
};

export default DrawerConductor;
