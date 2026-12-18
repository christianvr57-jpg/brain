// Lee lo que publica el entrenador (mi-planning): el plan por días, la comida registrada y,
// si BRAIN está en la misma web, las sesiones marcadas en este dispositivo. Solo lectura.
import { MISMA_WEB } from "./catalogo.js";

export const ID = "entreno";
const BASE = MISMA_WEB ? "/mi-planning/" : "https://christianvr57-jpg.github.io/mi-planning/";
const CACHE = "brain:entreno";
let datos = { plan: {}, comida: {} };
try { datos = { ...datos, ...JSON.parse(localStorage.getItem(CACHE) || "{}") }; } catch { /* sin caché */ }

/** Trae la versión publicada. Devuelve true si ha cambiado algo. */
export async function actualizar() {
  const traer = (f) => fetch(BASE + "data/" + f, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const [plan, diario] = await Promise.allSettled([traer("plan-dias.json"), traer("diario.json")]);
  const nuevo = { ...datos };
  if (plan.status === "fulfilled") nuevo.plan = plan.value;
  if (diario.status === "fulfilled") {
    nuevo.comida = Object.fromEntries(Object.entries(diario.value).filter(([, d]) => Array.isArray(d?.items))
      .map(([f, d]) => [f, Math.round(d.items.reduce((s, i) => s + (Number(i.k) || 0), 0))]));
  }
  const ahora = JSON.stringify(nuevo);
  if (JSON.stringify(datos) === ahora) return false;
  datos = nuevo;
  try { localStorage.setItem(CACHE, ahora); } catch { /* sin sitio: se queda en memoria */ }
  return true;
}

const ESTADOS = { done: "hecha", partial: "a medias", skipped: "saltada" };
let crudo = null, registros = {};
function estado(id) {
  try {
    const t = localStorage.getItem("mi-planning");
    if (t !== crudo) { registros = JSON.parse(t || "{}").logs || {}; crudo = t; }
    return ESTADOS[registros[id]?.status] || null;
  } catch { return null; }
}
export function sesion(fecha) {
  const s = datos.plan[fecha];
  return s ? { titulo: s.t, pasos: s.s || [], duracion: s.d === "—" ? "" : s.d, fase: s.ph, semana: s.w, tipo: s.k, kcal: s.kcal, estado: estado(s.id) } : null;
}
export const comida = (fecha) => datos.comida[fecha] || null;
