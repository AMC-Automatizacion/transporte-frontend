/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Horarios
 * Archivo: horario.util.ts
 * Responsabilidad: Espejo de RangoHorario, **solo para experiencia de usuario**.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ESTE ARCHIVO NO DECIDE NADA. Es un espejo, y el original está en el servidor.
 *
 * `RangoHorario` de M-09 es el archivo de mayor riesgo del sistema: un defecto en el
 * cruce de medianoche no produce un error visible, produce un funcionario asignado a
 * dieciséis horas seguidas. La versión autorizada vive allí y **la verificación real
 * ocurre allí**.
 *
 * Lo que hace este archivo es evitarle al funcionario un viaje al servidor para
 * enterarse de que 08:15 no es una hora válida. Si alguna vez discrepan, **manda el
 * servidor**: aquí no se toma ninguna decisión que el backend no vuelva a tomar.
 *
 * Por eso no se copia el solapamiento ni la condición nocturna: son las dos operaciones
 * de las que depende una regla de descanso, y tenerlas aquí invitaría a usarlas para
 * decidir en lugar de para adelantar un aviso.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/** RN-07. Horas completas y medias horas, nada más. */
const PATRON_HORA = /^([01][0-9]|2[0-3]):(00|30)$/;

const MINUTOS_POR_DIA = 1440;
const MINUTOS_POR_HORA = 60;

/** Si la hora respeta la granularidad de treinta minutos. */
export const esHoraValida = (hora: string): boolean => PATRON_HORA.test(hora);

/**
 * `18:00` → `18H00`. La notación institucional del cuadro: la de los textos que arma o resuelve el
 * servidor (el mensaje de una ventana). Lo que se MUESTRA va en 12 h (`formatHora12`, D2).
 */
export const comoHoraInstitucional = (hora: string): string =>
  hora.replace(":", "H");

/**
 * `18:00` y `23:30` → `18H00 A 23H30`, el formato del servidor (`horario` de un operativo). Se pinta
 * con `horarioEn12`; aquí se arma para que el renglón de una persona se lea y se filtre igual.
 */
export const comoHorario = (horaInicio: string, horaFin: string): string =>
  `${comoHoraInstitucional(horaInicio)} A ${comoHoraInstitucional(horaFin)}`;

/** La hora de fin es menor que la de inicio: el operativo termina al día siguiente. */
export const cruzaMedianoche = (horaInicio: string, horaFin: string): boolean =>
  aMinutos(horaFin) < aMinutos(horaInicio);

/**
 * Horas efectivas, contemplando el cruce de medianoche.
 *
 * Se muestra mientras el funcionario escribe, para que vea la duración antes de guardar.
 * El valor que se persiste es **el que calcula el servidor**.
 */
export const duracionEnHoras = (horaInicio: string, horaFin: string): number => {
  if (!esHoraValida(horaInicio) || !esHoraValida(horaFin)) return 0;

  const inicio = aMinutos(horaInicio);
  const fin = aMinutos(horaFin);

  if (inicio === fin) return 0;

  const minutos = inicio < fin ? fin - inicio : MINUTOS_POR_DIA - inicio + fin;

  return minutos / MINUTOS_POR_HORA;
};

/**
 * `7.5` → `7 h 30` · `8` → `8 h` · `0.5` → `0 h 30`.
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL DECIMAL NO ES DE ESTA FAMILIA. Añadida el 2026-08-26.
 *
 * `duracionEnHoras` devuelve un número —y hace bien: es lo que se calcula—, pero la
 * pantalla lo pintaba tal cual y con `08:00 → 15:30` decía **«7.5 h»**. El sistema
 * escribe horarios como `08H00 A 15H30` en la matriz, en la orden de servicio y en la
 * tabla del cuadro; «7.5» es la única cifra de todo el módulo que se lee en decimal.
 *
 * VA AQUÍ Y NO EN EL COMPONENTE porque es la forma de decir una duración, no una
 * decisión de una pantalla: el día que la orden de servicio quiera imprimirla, la toma
 * de este archivo en lugar de reinventar el redondeo.
 *
 * RN-07 solo admite horas en punto y medias, así que los minutos son siempre 0 o 30.
 * Se redondea de todos modos: si algún día la granularidad cambia, esto sigue diciendo
 * la verdad en lugar de arrastrar un decimal a la pantalla.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const comoDuracion = (horas: number): string => {
  const totalMinutos = Math.round(horas * MINUTOS_POR_HORA);
  const enteras = Math.floor(totalMinutos / MINUTOS_POR_HORA);
  const minutos = totalMinutos % MINUTOS_POR_HORA;

  return minutos === 0
    ? `${enteras} h`
    : `${enteras} h ${String(minutos).padStart(2, "0")}`;
};

/**
 * Motivo por el que el horario no sirve, o `null` si está bien.
 *
 * El texto acompaña al campo mientras se escribe; el rechazo definitivo, con su mensaje
 * definitivo, lo emite el servidor.
 */
export const motivoDeHorarioInvalido = (
  horaInicio: string,
  horaFin: string,
): string | null => {
  if (!esHoraValida(horaInicio)) {
    return "La hora de inicio debe ser una hora en punto o y media.";
  }

  if (!esHoraValida(horaFin)) {
    return "La hora de fin debe ser una hora en punto o y media.";
  }

  if (horaInicio === horaFin) {
    return "El horario no tiene duración: indique una hora de fin distinta a la de inicio.";
  }

  return null;
};

/**
 * LA VENTANA DEL OPERATIVO A PARTIR DE LA DE SU GENTE (2026-10-19, compartir unidad). Espejo de
 * `RangoHorario.envolvente` del servidor: el arco más corto que cubre todas las franjas, respetando
 * el cruce de medianoche (se toma el hueco libre más grande del día y la ventana es el resto). Solo
 * para PREGUNTAR por coincidencias mientras se registra: la ventana que vale la deriva el servidor.
 * `null` si no hay ninguna franja válida o si cubren el día entero.
 */
export const envolventeDeHorarios = (
  franjas: ReadonlyArray<{ horaInicio?: string | null; horaFin?: string | null }>,
): { horaInicio: string; horaFin: string } | null => {
  const tramos: [number, number][] = [];
  for (const { horaInicio, horaFin } of franjas) {
    if (!horaInicio || !horaFin || !esHoraValida(horaInicio) || !esHoraValida(horaFin)) continue;
    const inicio = aMinutos(horaInicio);
    const fin = aMinutos(horaFin);
    if (inicio === fin) continue;
    if (fin > inicio) {
      tramos.push([inicio, fin]);
    } else {
      tramos.push([inicio, MINUTOS_POR_DIA]);
      if (fin > 0) tramos.push([0, fin]);
    }
  }
  if (tramos.length === 0) return null;

  tramos.sort((a, b) => a[0] - b[0]);
  const fusionados: [number, number][] = [];
  for (const [desde, hasta] of tramos) {
    const ultimo = fusionados[fusionados.length - 1];
    if (ultimo && desde <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], hasta);
    else fusionados.push([desde, hasta]);
  }
  if (fusionados.length === 1 && fusionados[0][0] === 0 && fusionados[0][1] === MINUTOS_POR_DIA) {
    return null;
  }

  // El hueco mayor, contando el que da la vuelta por la medianoche.
  let hueco = {
    desde: fusionados[fusionados.length - 1][1],
    hasta: fusionados[0][0] + MINUTOS_POR_DIA,
  };
  for (let i = 0; i < fusionados.length - 1; i += 1) {
    const candidato = { desde: fusionados[i][1], hasta: fusionados[i + 1][0] };
    if (candidato.hasta - candidato.desde > hueco.hasta - hueco.desde) hueco = candidato;
  }

  return {
    horaInicio: aHora(hueco.hasta % MINUTOS_POR_DIA),
    horaFin: aHora(hueco.desde % MINUTOS_POR_DIA),
  };
};

const aHora = (minutos: number): string =>
  `${String(Math.floor(minutos / MINUTOS_POR_HORA)).padStart(2, "0")}:${String(
    minutos % MINUTOS_POR_HORA,
  ).padStart(2, "0")}`;

const aMinutos = (hora: string): number => {
  const [horas, minutos] = hora.split(":").map(Number);
  return horas * MINUTOS_POR_HORA + minutos;
};

/** Un horario en minutos del día, partido en la medianoche: «22:00–02:00» → [1320,1440] y [0,120]. */
const intervalosDe = (horaInicio: string, horaFin: string): [number, number][] => {
  const inicio = aMinutos(horaInicio);
  const fin = aMinutos(horaFin);
  if (fin > inicio) return [[inicio, fin]];
  return [
    [inicio, MINUTOS_POR_DIA],
    ...(fin > 0 ? ([[0, fin]] as [number, number][]) : []),
  ];
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * ¿SE CRUZAN DOS HORARIOS? (2026-10-31) Espejo de `RangoHorario.seSolapaCon` (RN-28) del servidor,
 * para DECIR «Se cruza» antes de agregar a alguien. El servidor sigue siendo la autoridad al guardar.
 *
 *   · Intervalos SEMIABIERTOS: 08H00–12H00 y 12H00–16H00 NO se cruzan (encadenar no es coincidir).
 *   · Con cruce de medianoche: 22H00–02H00 se parte en dos tramos, así choca con 01H00–05H00.
 * Una hora mal escrita no se juzga: `false`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const seCruzan = (
  a: { horaInicio: string; horaFin: string },
  b: { horaInicio: string; horaFin: string },
): boolean => {
  if (![a.horaInicio, a.horaFin, b.horaInicio, b.horaFin].every(esHoraValida)) return false;
  return intervalosDe(a.horaInicio, a.horaFin).some(([desdeA, hastaA]) =>
    intervalosDe(b.horaInicio, b.horaFin).some(
      ([desdeB, hastaB]) => desdeA < hastaB && desdeB < hastaA,
    ),
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA HORA DE CIERRE EN 12 HORAS (2026-11-24, plan de ajustes del registro F9). «13:49» → «1:49 PM»,
 * «08:30» → «8:30 AM», «12:00» → «12:00 PM», «00:15» → «12:15 AM»: la hora sin cero a la izquierda,
 * los minutos siempre con dos cifras y «AM»/«PM» en mayúsculas tras un espacio.
 *
 * Acepta la hora de reloj del servidor («HH:MM», 24 h), la institucional («13H49») o un `Date`, que
 * se lee en America/Guayaquil. Es SOLO presentación: lo guardado sigue en 24 h. Los horarios de
 * operativos (08H00–16H30) no la usan. Un texto que no es una hora vuelve tal cual.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const formatHora12 = (valor: string | Date): string => {
  let horas: number;
  let minutos: number;
  if (valor instanceof Date) {
    const partes = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Guayaquil",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(valor);
    horas = Number(partes.find((parte) => parte.type === "hour")?.value);
    minutos = Number(partes.find((parte) => parte.type === "minute")?.value);
  } else {
    const coincidencia = /^\s*(\d{1,2})\s*[:Hh]\s*(\d{2})\s*$/.exec(valor);
    if (!coincidencia) return valor;
    horas = Number(coincidencia[1]);
    minutos = Number(coincidencia[2]);
  }
  if (!Number.isInteger(horas) || horas > 23 || minutos > 59) {
    return valor instanceof Date ? "" : valor;
  }
  const sufijo = horas < 12 ? "AM" : "PM";
  const enDoce = horas % 12 === 0 ? 12 : horas % 12;
  return `${enDoce}:${String(minutos).padStart(2, "0")} ${sufijo}`;
};

/**
 * UN HORARIO EN 12 HORAS (2026-11-26, Design System de Ejecución, D2): «08:00»–«16:30» →
 * «8:00 AM – 4:30 PM». Toda hora que se MUESTRA pasa por aquí o por `formatHora12`; lo que se
 * envía al servidor sigue en «HH:MM» y los documentos del servidor conservan «08H00».
 */
export const rangoHora12 = (horaInicio: string, horaFin: string): string =>
  `${formatHora12(horaInicio)} – ${formatHora12(horaFin)}`;

/**
 * EL RÓTULO DE UNA REGLA HORARIA EN 12 HORAS (2026-11-26, D2): «06:00» → «6 AM», «18:30» →
 * «6:30 PM». Es `formatHora12` sin el «:00» de las horas en punto: las marcas de una regla caen en
 * horas enteras y van apretadas (la barra de 24 h de las ventanas, la línea de conductores).
 */
export const horaRegla12 = (hora: string): string => formatHora12(hora).replace(":00 ", " ");

/**
 * UN HORARIO TAL COMO LO ARMA EL SERVIDOR («08H00 A 16H30», «08:00–16:30») EN 12 HORAS:
 * «8:00 AM – 4:30 PM». Un texto que no es un rango vuelve tal cual. Única copia (2026-11-26):
 * la usaban Registro, Jornada, Matriz y Órdenes, cada una con la suya.
 */
export const horarioEn12 = (horario: string): string => {
  const partes = /^\s*(\d{1,2}[:Hh]\d{2})\s*(?:a|–|-)\s*(\d{1,2}[:Hh]\d{2})\s*$/i.exec(horario);
  return partes ? rangoHora12(partes[1], partes[2]) : horario;
};

/** Una hora de reloj completa, «HH:mm», con cualquier minuto (la granularidad la valida quien la usa). */
const PATRON_HORA_RELOJ = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Si es una hora de reloj «HH:mm» (de 00:00 a 23:59). RN-07 la valida aparte `esHoraValida`. */
export const esHoraDeReloj = (hora: string): boolean => PATRON_HORA_RELOJ.test(hora);

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA HORA ESCRITA A MANO (2026-12-02, selector de hora `ui/TimePicker`). Lo que se teclea en un campo
 * de hora se lleva a «HH:mm» (24 h, lo que viaja al servidor):
 *
 *   «8» → 08:00 · «8:30» → 08:30 · «830» → 08:30 · «8.30» → 08:30 · «8p» → 20:00
 *   «8:30 pm» → 20:30 · «20:30» → 20:30 · «4 pm» → 16:00 · «12 am» → 00:00 · «08H00» → 08:00
 *
 * Sin AM/PM se lee en 24 h (de 0 a 23). Con AM/PM la hora va de 1 a 12. Vacío devuelve «»; lo que no
 * es una hora devuelve `null`. No mira la granularidad: «8:20» es una hora (RN-07 la rechaza aparte).
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const interpretarHora = (texto: string): string | null => {
  let resto = texto.trim().toLowerCase().replace(/\s+/g, "");
  if (!resto) return "";
  let meridiano: "am" | "pm" | null = null;
  const sufijo = /(a\.?m\.?|p\.?m\.?|a|p)$/.exec(resto);
  if (sufijo) {
    meridiano = sufijo[1].startsWith("p") ? "pm" : "am";
    resto = resto.slice(0, sufijo.index);
  }
  resto = resto.replace(/[.h]/, ":");
  let horas: number;
  let minutos: number;
  const conSeparador = /^(\d{1,2}):(\d{1,2})$/.exec(resto);
  if (conSeparador) {
    horas = Number(conSeparador[1]);
    minutos = Number(conSeparador[2]);
    if (conSeparador[2].length === 1) return null;
  } else if (/^\d{3,4}$/.test(resto)) {
    horas = Number(resto.slice(0, -2));
    minutos = Number(resto.slice(-2));
  } else if (/^\d{1,2}$/.test(resto)) {
    horas = Number(resto);
    minutos = 0;
  } else {
    return null;
  }
  if (minutos > 59) return null;
  if (meridiano) {
    if (horas < 1 || horas > 12) return null;
    horas = (horas % 12) + (meridiano === "pm" ? 12 : 0);
  } else if (horas > 23) {
    return null;
  }
  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
};

/**
 * LA HORA EN 24 H (2026-12-03, solo los formularios de crear y editar operativo). Lo tecleado no
 * admite AM/PM: «8» → 08:00, «830» → 08:30, «1830» → 18:30, «18:30» y «18.30» → 18:30. Vacío
 * devuelve «»; lo demás, `null`.
 */
export const interpretarHora24 = (texto: string): string | null =>
  /[a-z]/i.test(texto.replace(/h/i, ":")) ? null : interpretarHora(texto);

/** La franja del día de una hora (0–23): la etiqueta de cada opción del buscador de hora. */
export type FranjaDelDia = "madrugada" | "mañana" | "tarde" | "noche";

export const franjaDelDia = (hora: number): FranjaDelDia =>
  hora <= 5 ? "madrugada" : hora <= 11 ? "mañana" : hora <= 18 ? "tarde" : "noche";

/** Una opción del buscador de hora: «HH:mm», su franja y qué posiciones de «HH:mm» coinciden. */
export type OpcionDeHora = { valor: string; franja: FranjaDelDia; posiciones: Set<number> };

/** Las 48 medias horas del día, «00:00» a «23:30». */
const MEDIAS_HORAS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

/** Dónde caen en «HH:mm» los dígitos «HHmm» (el «:» es la posición 2). */
const POSICION_DIGITO = [0, 1, 3, 4] as const;

const opcionDeHora = (valor: string, digitos: readonly number[]): OpcionDeHora => ({
  valor,
  franja: franjaDelDia(Number(valor.slice(0, 2))),
  posiciones: new Set(digitos.map((d) => POSICION_DIGITO[d])),
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL BUSCADOR DE HORA EN 24 H (2026-12-04, formularios de operativo). Lo tecleado filtra las medias
 * horas del día:
 *
 *   · 1 dígito: las horas que lo contienen. «8» → 08:00, 08:30, 18:00, 18:30.
 *   · 2 o más (se ignoran «:», «.» y la «H»): si los dos primeros forman una hora (00–23), el valor empieza
 *     así —«20» → 20:00, 20:30; «2030», «20:3», «20.30» → 20:30—; si no, se compara sin el cero
 *     inicial —«830» → 08:30—.
 *   · Una hora válida que no está en la lista («2015», `interpretarHora24`) va primera: 20:15.
 *
 * Sin opciones, `noValida`: «Hora no válida · usa 00:00 a 23:59».
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export const horasQueCoinciden = (texto: string): { opciones: OpcionDeHora[]; noValida: boolean } => {
  // «:», «.» y la «H» del cuadro (2026-12-04: «08H00», «08h00») no cuentan.
  const digitos = texto.trim().replace(/[:.Hh]/g, "");
  if (!/^\d+$/.test(digitos)) return { opciones: [], noValida: texto.trim() !== "" };
  let opciones: OpcionDeHora[];
  if (digitos.length === 1) {
    opciones = MEDIAS_HORAS.filter((valor) => valor.slice(0, 2).includes(digitos)).map((valor) =>
      opcionDeHora(
        valor,
        [0, 1].filter((i) => valor[i] === digitos),
      ),
    );
  } else if (Number(digitos.slice(0, 2)) <= 23) {
    const largo = Math.min(digitos.length, 4);
    opciones = MEDIAS_HORAS.filter((valor) => valor.replace(":", "").startsWith(digitos)).map((valor) =>
      opcionDeHora(valor, Array.from({ length: largo }, (_, i) => i)),
    );
  } else {
    const largo = Math.min(digitos.length, 3);
    opciones = MEDIAS_HORAS.filter((valor) => valor.replace(":", "").replace(/^0/, "").startsWith(digitos)).map(
      (valor) => opcionDeHora(valor, Array.from({ length: largo }, (_, i) => i + 1)),
    );
  }
  const interpretada = interpretarHora24(texto);
  if (interpretada && !opciones.some((opcion) => opcion.valor === interpretada)) {
    opciones = [opcionDeHora(interpretada, [0, 1, 2, 3]), ...opciones];
  }
  return { opciones, noValida: opciones.length === 0 };
};

/**
 * Los minutos de un horario de reloj (cualquier minuto), con el cruce de medianoche: 20:00 a 04:00
 * son 480. `null` si alguna hora no es de reloj o si son iguales (sin duración).
 */
export const minutosDelHorario = (horaInicio: string, horaFin: string): number | null => {
  if (!esHoraDeReloj(horaInicio) || !esHoraDeReloj(horaFin) || horaInicio === horaFin) return null;
  const minutos = (aMinutos(horaFin) - aMinutos(horaInicio) + MINUTOS_POR_DIA) % MINUTOS_POR_DIA;
  return minutos;
};
