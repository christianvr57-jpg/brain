// Paneles de serie. Para incorporar un proyecto publicado, añade aquí una entrada: aparecerá sola.
// `ruta` es relativa a la web donde viven todas las apps. Lo que cambies desde Ajustes
// (nombre, color, orden, ocultar) se guarda aparte y manda sobre esto.
// Este archivo es público cuando se publica BRAIN: los proyectos privados o locales se añaden desde la propia app.
import * as D from "./datos.js";

const WEB = "https://christianvr57-jpg.github.io/";
export const MISMA_WEB = location.origin + "/" === WEB;

export const CATALOGO = [
  { id: "entreno", nombre: "Entrenador personal", detalle: "Plan, fuerza, comida y progreso", ruta: "mi-planning/#/hoy", color: "coral", forma: "pista" },
  { id: "inversiones", nombre: "Inversiones", detalle: "Cartera y largo plazo", ruta: "planificador-financiero/", seccion: "inversiones", color: "verde", forma: "barras" },
  { id: "gastos", nombre: "Gastos", detalle: "Presupuesto del mes", ruta: "planificador-financiero/", seccion: "presupuesto", color: "amarillo", forma: "monedas" },
  { id: "casa", nombre: "Casa", detalle: "Rutina y tareas del hogar", ruta: "coffee-make/#/hogar", color: "cielo", forma: "casa" },
  { id: "cocina", nombre: "Cocina", detalle: "Menú, recetas y compra", ruta: "coffee-make/#/cocina", color: "rosa", forma: "cuenco" },
  { id: "calendario", nombre: "Calendario", detalle: "Turnos y notas de la familia", ruta: "coffee-make/#/calendario", color: "azul", forma: "puntos" },
  { id: "bebe", nombre: "Vigilabebé", detalle: "Cámara del bebé", ruta: "camara-bebe/", color: "lila", forma: "ondas" },
  { id: "openhybrid", nombre: "openHybrid", detalle: "Planes abiertos de HYROX y running", ruta: "openhybrid/", color: "menta", forma: "cruce" },
];
export const COLORES = ["coral", "verde", "amarillo", "cielo", "rosa", "azul", "lila", "menta", "noche"];
const colorValido = (c) => (COLORES.includes(c) ? c : "noche");

/** Solo direcciones http(s): nunca javascript:, data:, etc. */
export function urlSegura(texto) {
  let t = String(texto || "").trim();
  if (!t) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t) || /^[\w.-]+:\d+(\/|$)/.test(t)) t = (/^(localhost|127\.|192\.168\.|10\.)/.test(t) ? "http://" : "https://") + t;
  try { const u = new URL(t); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
}

export function paneles() {
  const propios = new Map(D.todosPaneles().map((p) => [p.id, p]));
  const lista = CATALOGO.map((c, i) => {
    const p = propios.get(c.id) || {};
    propios.delete(c.id);
    return { orden: i, dentro: true, oculto: false, ...c, ...p, url: (MISMA_WEB ? "/" : WEB) + c.ruta, serie: true };
  });
  for (const p of propios.values()) {
    if (p.nombre && urlSegura(p.url)) lista.push({ orden: 999, dentro: false, oculto: false, ...p, forma: null, url: urlSegura(p.url), serie: false });
  }
  return lista.map((p) => ({ ...p, color: colorValido(p.color) })).sort((a, b) => a.orden - b.orden);
}
export const visibles = () => paneles().filter((p) => !p.oculto);
export const panel = (id) => paneles().find((p) => p.id === id);
export function cambiarPanel(id, parche) { D.guardar("panel:" + id, { ...(D.leer("panel:" + id) || {}), ...parche }); }
export function mover(id, salto) {
  const l = paneles(), i = l.findIndex((p) => p.id === id), j = i + salto;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  l.forEach((p, n) => { if (p.orden !== n) cambiarPanel(p.id, { orden: n }); });
}
export function nuevoPanel(datos) {
  const base = datos.nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "panel";
  let id = base, n = 2;
  while (panel(id)) id = `${base}-${n++}`;
  cambiarPanel(id, { ...datos, orden: paneles().length });
}

/** Deja el planificador financiero en la sección que toca: es donde él mismo recuerda la última que abriste. */
export function prepararSeccion(p) {
  if (!p.seccion || !MISMA_WEB) return;
  const k = "planificador-financiero/ui/christian";
  try { localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || "{}"), seccion: p.seccion })); } catch { /* se abrirá en la última sección */ }
}
