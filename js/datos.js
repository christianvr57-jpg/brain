// Almacén de BRAIN: IndexedDB "brain", un registro por cosa, todo en memoria al arrancar.
// Claves: "dia:AAAA-MM-DD" · "tarea:<id>" · "panel:<id>" · "ajustes" · "sinc" (lo que se sabe de la nube, ver sinc.js)
// Lo borrado deja una marca { borrado, at } para que los demás dispositivos también lo borren.
// Cada registro lleva `at` (última modificación): al importar una copia gana el más reciente.
import { hoyISO } from "./fechas.js";

const mem = new Map();
const oyentes = new Set();
let bd = null, canal = null, trasGuardar = () => {};

const pedir = (req) => new Promise((ok, mal) => { req.onsuccess = () => ok(req.result); req.onerror = () => mal(req.error); });

export async function abrir() {
  const req = indexedDB.open("brain", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("datos");
  bd = await pedir(req);
  await recargar();
  navigator.storage?.persist?.().catch(() => {});
  if ("BroadcastChannel" in globalThis) {
    canal = new BroadcastChannel("brain");
    canal.onmessage = async () => { await recargar(); avisar("otra-pestana"); };
  }
}
async function recargar() {
  const t = bd.transaction("datos").objectStore("datos");
  const [claves, valores] = await Promise.all([pedir(t.getAllKeys()), pedir(t.getAll())]);
  mem.clear();
  claves.forEach((k, i) => mem.set(k, valores[i]));
}
const avisar = (motivo) => oyentes.forEach((fn) => fn(motivo));
export const alCambiar = (fn) => oyentes.add(fn);
export const alGuardar = (fn) => { trasGuardar = fn; };

async function escribir(cambios) {
  const tx = bd.transaction("datos", "readwrite"), t = tx.objectStore("datos");
  for (const [k, v] of cambios) t.put(v, k);
  await new Promise((ok, mal) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => mal(tx.error); });
  canal?.postMessage(1);
}
export function guardar(clave, valor) {
  const v = { ...valor, at: new Date().toISOString() };
  mem.set(clave, v);
  escribir([[clave, v]]).catch(() => avisar("error"));
  trasGuardar();
  return v;
}
export const borrar = (clave) => { guardar(clave, { borrado: true }); };
export const leer = (clave) => { const v = mem.get(clave); return v && !v.borrado ? v : null; };
const conPrefijo = (p) => [...mem].filter(([k, v]) => k.startsWith(p) && !v.borrado).map(([k, v]) => ({ ...v, id: k.slice(p.length) }));
export const todosPaneles = () => conPrefijo("panel:");

// ——— Ajustes ———
export const ajustes = () => ({ tema: "auto", copia: null, ...(leer("ajustes") || {}) });
export const ponerAjuste = (parche) => guardar("ajustes", { ...ajustes(), ...parche });

// ——— Diario ———
export const dia = (f) => leer("dia:" + f) || { texto: "" };
export function ponerTexto(f, texto) {
  if (texto.trim()) guardar("dia:" + f, { ...dia(f), texto });
  else if (leer("dia:" + f)) borrar("dia:" + f);
}
export const diasEscritos = () => conPrefijo("dia:").sort((a, b) => (a.id < b.id ? 1 : -1));

// ——— Tareas: { texto, fecha (día al que está asignada), hecha (día en que se hizo o null), panel, creada } ———
export const tareas = () => conPrefijo("tarea:");
export function nuevaTarea(texto, fecha, panel = "") {
  const creada = new Date().toISOString();
  const id = creada.replace(/\D/g, "") + Math.random().toString(36).slice(2, 6);
  guardar("tarea:" + id, { texto, fecha, hecha: null, panel, creada });
}
export function cambiarTarea(id, parche) {
  const t = leer("tarea:" + id);
  if (t) guardar("tarea:" + id, { ...t, ...parche });
}
export const borrarTarea = (id) => borrar("tarea:" + id);

/** Lo que se ve en un día. Hoy arrastra lo pendiente de días anteriores; un día pasado enseña lo que se hizo. */
export function tareasDe(lista, fecha, hoy) {
  const clave = (t) => (t.hecha ? "1" : "0") + t.fecha + (t.creada || "");
  return lista.filter((t) => {
    if (t.hecha) return t.hecha === fecha;
    return fecha === hoy ? t.fecha <= hoy : fecha > hoy && t.fecha === fecha;
  }).sort((a, b) => (clave(a) < clave(b) ? -1 : 1));
}

// ——— Copias ———
export const exportar = () => JSON.stringify({ app: "brain", version: 1, exportado: new Date().toISOString(), datos: Object.fromEntries([...mem].filter(([k, v]) => k !== "sinc" && !v.borrado)) }, null, 1);
const CLAVE_OK = /^(dia:\d{4}-\d{2}-\d{2}|tarea:[a-z0-9]+|panel:[a-z0-9-]+|ajustes)$/;
const textoOk = (k, v) => (k.startsWith("dia:") || k.startsWith("tarea:") ? typeof v.texto === "string" : true) && (k.startsWith("tarea:") ? typeof v.fecha === "string" : true);
export const registroValido = (k, v) => CLAVE_OK.test(k) && !!v && typeof v === "object" && typeof v.at === "string" && (v.borrado === true || textoOk(k, v));
/** Registros de la copia que son nuevos, más recientes que los actuales o que se habían borrado. */
export function mezclar(actual, texto) {
  const c = JSON.parse(texto);
  if (c?.app !== "brain" || !c.datos || typeof c.datos !== "object") throw new Error("Este archivo no es una copia de BRAIN.");
  const ahora = new Date().toISOString();
  return Object.entries(c.datos).filter(([k, v]) => registroValido(k, v) && !v.borrado && (actual.get(k)?.borrado || v.at > (actual.get(k)?.at || "")))
    .map(([k, v]) => [k, actual.get(k)?.borrado ? { ...v, at: ahora } : v]);
}
export async function importar(texto) {
  const cambios = mezclar(mem, texto);
  await escribir(cambios);
  cambios.forEach(([k, v]) => mem.set(k, v));
  trasGuardar();
  return cambios.length;
}

// ——— Para la sincronización ———
export const crudos = () => mem;
export async function aplicar(cambios, sinc) {
  const todo = [...cambios, ["sinc", sinc]];
  todo.forEach(([k, v]) => mem.set(k, v));
  if (cambios.length) avisar("nube");
  await escribir(todo);
}
/** Toca recordar la copia: hay algo que perder y han pasado 30 días desde la última. */
export function copiaPendiente() {
  const n = conPrefijo("dia:").length + conPrefijo("tarea:").length;
  const { copia } = ajustes();
  return n >= 10 && (!copia || (Date.parse(hoyISO()) - Date.parse(copia)) / 864e5 >= 30);
}
