/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Jornada laboral
 * Archivo: DrawerJornadaLaboral.tsx
 * Responsabilidad: Crear o editar una jornada laboral en el cajón estándar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-23
 *
 * Una jornada es un nombre, sus días y, si los tiene, un horario. Sin horario se admite cualquier
 * hora de esos días: así es la «Lunes a Domingo 24/7». Las horas se eligen en :00 y :30, como el
 * resto del cuadro (RN-07): son el `TimePicker` del DS con minutos cada 30 (2026-12-02, antes dos
 * listas de 48 horas), en 12 h, y bajo «Hasta» la duración (sin «+1 día» desde el 2026-12-04); lo que viaja sigue en «HH:mm». La validación es espejo de la del servidor (`erroresDeJornada`) y se muestra tras
 * intentar guardar; el nombre repetido, en cuanto aparece, porque bloquea el guardado.
 *
 * CAJÓN DEL DESIGN SYSTEM (2026-11-26): `ui/Drawer` `ancho="md"`, pie con su estado y descarte con
 * aviso; el cuerpo en `Card` con `Field`. Los días son casillas (`ui/Checkbox`).
 */

import { useId, useState, type FC } from "react";

import Card from "../ui/Card.tsx";
import Checkbox from "../ui/Checkbox.tsx";
import Drawer from "../ui/Drawer.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import TimePicker from "../ui/TimePicker.tsx";
import type { GuardarJornadaLaboral, JornadaLaboral } from "../../interfaces/JornadaLaboral.ts";
import { estadoPieDrawer, motivoSinCambios } from "../../utils/estadoPieDrawer.util.ts";
import {
  DIAS_SEMANA,
  erroresDeJornada,
  textoJornada,
} from "../../utils/jornadaLaboral.util.ts";

type DrawerJornadaLaboralProps = {
  /** La jornada a editar, o `null` para una nueva. */
  jornada: JornadaLaboral | null;
  /** Todas, para avisar del nombre repetido. */
  jornadas: readonly JornadaLaboral[];
  guardando: boolean;
  errorServidor: string | null;
  onGuardar: (datos: GuardarJornadaLaboral) => void;
  onCerrar: () => void;
};

const NOMBRE_CAMPO = { nombre: "nombre", dias: "días", horario: "horario" } as const;

const inicialesDe = (jornada: JornadaLaboral | null): GuardarJornadaLaboral => ({
  nombre: jornada?.nombre ?? "",
  dias: jornada?.dias ?? [1, 2, 3, 4, 5],
  horaInicio: jornada ? jornada.horaInicio : "08:00",
  horaFin: jornada ? jornada.horaFin : "16:00",
});

const DrawerJornadaLaboral: FC<DrawerJornadaLaboralProps> = ({
  jornada,
  jornadas,
  guardando,
  errorServidor,
  onGuardar,
  onCerrar,
}) => {
  const id = useId();
  const esAlta = jornada === null;
  const [base] = useState(() => inicialesDe(jornada));
  const [valores, setValores] = useState(base);
  const [intentado, setIntentado] = useState(false);

  const conHorario = valores.horaInicio !== null || valores.horaFin !== null;
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(base);
  const errores = erroresDeJornada(valores, jornadas, jornada?.id);
  const repetido = errores.nombre === "Ya existe una jornada laboral con ese nombre.";
  const hayErrores = Object.keys(errores).length > 0;

  const faltan = (Object.keys(NOMBRE_CAMPO) as (keyof typeof NOMBRE_CAMPO)[])
    .filter((campo) => Boolean(errores[campo]))
    .map((campo) => NOMBRE_CAMPO[campo]);

  const guardar = () => {
    setIntentado(true);
    if (hayErrores) return;
    onGuardar({ ...valores, nombre: valores.nombre.trim().replace(/\s+/g, " ") });
  };

  const alternarDia = (dia: number) =>
    setValores((antes) => ({
      ...antes,
      dias: antes.dias.includes(dia)
        ? antes.dias.filter((d) => d !== dia)
        : [...antes.dias, dia].sort((a, b) => a - b),
    }));

  const errorDe = (campo: keyof typeof NOMBRE_CAMPO): string | null =>
    intentado || (campo === "nombre" && repetido) ? (errores[campo] ?? null) : null;

  return (
    <Drawer
      abierto
      ancho="md"
      titulo={esAlta ? "Nueva jornada laboral" : "Editar jornada laboral"}
      subtitulo={
        valores.dias.length > 0
          ? textoJornada(valores)
          : "Elija los días y, si corresponde, el horario"
      }
      onCerrar={onCerrar}
      sucio={hayCambios}
      guardando={guardando}
      onGuardar={guardar}
      estadoPie={
        repetido
          ? { tono: "error", texto: "Nombre repetido: corríjalo para guardar" }
          : estadoPieDrawer({ esEdicion: !esAlta, hayCambios, intentado, faltan })
      }
      motivoGuardar={motivoSinCambios(!esAlta, hayCambios)}
      guardarPendiente={hayErrores}
      errorServidor={errorServidor}
    >
      <Card titulo="Jornada">
        <Field
          id={`${id}-nombre`}
          etiqueta="Nombre"
          obligatorio
          ayuda="Así se elige en la ficha del personal y del conductor."
          error={errorDe("nombre")}
        >
          <Input
            placeholder="Ej. Lunes a Viernes 8 horas"
            maxLength={80}
            value={valores.nombre}
            error={Boolean(errorDe("nombre"))}
            onChange={(evento) =>
              setValores((antes) => ({ ...antes, nombre: evento.target.value }))
            }
          />
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="ds-field-label">
            Días
            <span className="ds-field-obligatorio" aria-hidden="true">
              {" "}
              *
            </span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {DIAS_SEMANA.map((dia) => (
              <Checkbox
                key={dia.dia}
                etiqueta={<span className="capitalize">{dia.nombre}</span>}
                checked={valores.dias.includes(dia.dia)}
                onChange={() => alternarDia(dia.dia)}
              />
            ))}
          </div>
          {errorDe("dias") && (
            <span className="ds-field-error" role="alert">
              {errorDe("dias")}
            </span>
          )}
        </fieldset>
      </Card>

      <Card titulo="Horario">
        <Checkbox
          etiqueta="Con horario (sin horario, se la convoca a cualquier hora de sus días)"
          checked={conHorario}
          onChange={(evento) =>
            setValores((antes) => ({
              ...antes,
              horaInicio: evento.target.checked ? "08:00" : null,
              horaFin: evento.target.checked ? "16:00" : null,
            }))
          }
        />

        {conHorario && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TimePicker
              id={`${id}-inicio`}
              etiqueta="Desde"
              obligatorio
              pasoMinutos={30}
              error={errorDe("horario")}
              valor={valores.horaInicio ?? ""}
              onCambio={(hora) => setValores((antes) => ({ ...antes, horaInicio: hora }))}
            />
            <TimePicker
              id={`${id}-fin`}
              etiqueta="Hasta"
              obligatorio
              pasoMinutos={30}
              ayuda="Si es menor que «Desde», termina al día siguiente."
              horaInicio={valores.horaInicio ?? ""}
              valor={valores.horaFin ?? ""}
              onCambio={(hora) => setValores((antes) => ({ ...antes, horaFin: hora }))}
            />
          </div>
        )}
      </Card>
    </Drawer>
  );
};

export default DrawerJornadaLaboral;
