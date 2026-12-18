// Fechas locales como texto "AAAA-MM-DD" (sin husos: un día es un día).
const dos = (n) => String(n).padStart(2, "0");
export const aISO = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const hoyISO = () => aISO(new Date());
// Mediodía: así los cambios de hora nunca mueven la fecha.
export const deISO = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
export const sumar = (s, n) => { const d = deISO(s); d.setDate(d.getDate() + n); return aISO(d); };
export const semanaDe = (s) => { const lunes = sumar(s, -((deISO(s).getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => sumar(lunes, i)); };
export const diasDelMes = (a, m) => new Date(a, m + 1, 0).getDate();
export const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && aISO(deISO(s)) === s;

const f = (o) => new Intl.DateTimeFormat("es-ES", o);
const largo = f({ weekday: "long", day: "numeric", month: "long" });
const conAnio = f({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const corto = f({ day: "numeric", month: "short" });
const sem = f({ weekday: "short" }), mes = f({ month: "long" }), mesC = f({ month: "short" });
const may = (t) => t[0].toUpperCase() + t.slice(1);
export const fechaLarga = (s) => may(largo.format(deISO(s)).replace(",", ""));
export const fechaConAnio = (s) => may(conAnio.format(deISO(s)).replace(",", ""));
export const fechaCorta = (s) => corto.format(deISO(s));
export const diaSemana = (s) => may(sem.format(deISO(s)).replace(".", ""));
export const nombreMes = (s) => mes.format(deISO(s));
export const mesCorto = (m) => may(mesC.format(new Date(2026, m, 15)).slice(0, 3));
