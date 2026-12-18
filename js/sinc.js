// Sincronización entre dispositivos con un repositorio privado de GitHub.
// Un archivo por año de diario y de tareas, y otro con los paneles, para que ninguno crezca sin fin.
// De cada registro se recuerda el `at` que había en la nube la última vez (`base`): así se sabe quién ha cambiado qué,
// sin depender de que los relojes coincidan. La clave se guarda solo en este navegador y nunca entra en las copias.
import * as D from "./datos.js";

export const REPO = "christianvr57-jpg/brain-datos";
const API = `https://api.github.com/repos/${REPO}/`;
const CLAVE = "brain:token";
const RUTA = /^((diario|tareas)\/\d{4}|general)\.json$/;

export const conectado = () => !!localStorage.getItem(CLAVE);

/** Archivo al que pertenece un registro; null si no se sincroniza (los ajustes son de cada dispositivo). */
export function archivoDe(k) {
  const dia = k.match(/^dia:(\d{4})/), tarea = k.match(/^tarea:(\d{4})/);
  return dia ? `diario/${dia[1]}.json` : tarea ? `tareas/${tarea[1]}.json` : /^(tarea|panel):/.test(k) ? "general.json" : null;
}

/** Decide con qué registro quedarse. `base`: el `at` que tenía la nube la última vez que se miró. */
export function fusionar(k, local, nube, base, ahora = new Date().toISOString()) {
  if (!local) return nube;
  if (local.at === nube.at) return local;
  if (local.at === base) return nube;
  if (nube.at === base) return local;
  const [antes, despues] = local.at < nube.at ? [local, nube] : [nube, local];
  if (!k.startsWith("dia:")) return despues;
  // El mismo día escrito en dos sitios: no se pierde ningún texto.
  const a = local.borrado ? "" : local.texto, b = nube.borrado ? "" : nube.texto;
  if (a.includes(b)) return local;
  if (b.includes(a)) return nube;
  return { ...antes, ...despues, texto: `${antes.texto}\n\n${despues.texto}`, at: ahora };
}

// ——— Estado, para Ajustes y los avisos ———
let estado = { tipo: "espera", texto: "" };
const oyentes = new Set();
export const estadoActual = () => estado;
export const alCambiarEstado = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };
const poner = (tipo, texto) => { estado = { tipo, texto }; oyentes.forEach((fn) => fn(estado)); };

class Fallo extends Error { constructor(tipo, texto) { super(texto); this.tipo = tipo; } }

async function pedir(ruta, { crudo, cuerpo } = {}) {
  let r;
  try {
    r = await fetch(API + ruta, {
      method: cuerpo ? "PUT" : "GET", cache: "no-cache", body: cuerpo && JSON.stringify(cuerpo),
      headers: { Authorization: "Bearer " + localStorage.getItem(CLAVE), Accept: crudo ? "application/vnd.github.raw+json" : "application/vnd.github+json" },
    });
  } catch { throw new Fallo("red", "Sin conexión. Se sincronizará al volver."); }
  if (r.ok) return r.json();
  if (r.status === 401) throw new Fallo("clave", "La clave no es válida o ha caducado. Crea otra y vuelve a conectar.");
  if (cuerpo && (r.status === 409 || r.status === 422)) throw new Fallo("conflicto", "Otro dispositivo estaba guardando a la vez. Se volverá a intentar.");
  if (r.status === 429 || r.headers.get("x-ratelimit-remaining") === "0") throw new Fallo("red", "GitHub pide esperar un poco. Se volverá a intentar.");
  if (r.status === 403 || r.status === 404) throw new Fallo("clave", "La clave no da acceso a brain-datos. Al crearla, elige ese repositorio y el permiso Contents en lectura y escritura.");
  throw new Fallo("red", `GitHub no responde bien (error ${r.status}). Se volverá a intentar.`);
}

function aBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

async function vuelta(antesDeFusionar) {
  const { tree } = await pedir("git/trees/main?recursive=1");
  const meta = structuredClone(D.leer("sinc") || { shas: {}, base: {} });
  const nube = new Map(tree.filter((f) => RUTA.test(f.path)).map((f) => [f.path, f.sha]));

  // 1. Bajar lo que ha cambiado en la nube y fusionarlo.
  const bajados = await Promise.all([...nube].filter(([ruta, sha]) => meta.shas[ruta] !== sha)
    .map(async ([ruta, sha]) => [ruta, sha, await pedir("git/blobs/" + sha, { crudo: true })]));
  antesDeFusionar(); // guarda lo que se esté escribiendo; desde aquí hasta aplicar no hay esperas
  const cambios = [];
  for (const [ruta, sha, archivo] of bajados) {
    if (archivo?.app !== "brain" || !archivo.datos) throw new Fallo("datos", `El archivo ${ruta} de brain-datos no se puede leer. No se ha tocado nada.`);
    for (const [k, r] of Object.entries(archivo.datos)) {
      if (!D.registroValido(k, r) || archivoDe(k) !== ruta) continue;
      const l = D.crudos().get(k), q = fusionar(k, l, r, meta.base[k]);
      if (q !== l) cambios.push([k, q]);
      meta.base[k] = r.at;
    }
    meta.shas[ruta] = sha;
  }
  // Un archivo que ya no está en la nube se vuelve a subir entero.
  for (const ruta of Object.keys(meta.shas)) {
    if (nube.has(ruta)) continue;
    delete meta.shas[ruta];
    for (const k of Object.keys(meta.base)) if (archivoDe(k) === ruta) delete meta.base[k];
  }
  if (bajados.length) await D.aplicar(cambios, meta);

  // 2. Subir los archivos que tengan algo distinto a lo que hay en la nube.
  const grupos = new Map();
  for (const [k, v] of D.crudos()) {
    const ruta = archivoDe(k);
    if (ruta) grupos.set(ruta, [...(grupos.get(ruta) || []), [k, v]]);
  }
  for (const [ruta, regs] of grupos) {
    if (regs.every(([k, v]) => meta.base[k] === v.at)) continue;
    regs.sort(([a], [b]) => (a < b ? -1 : 1));
    const texto = JSON.stringify({ app: "brain", version: 1, datos: Object.fromEntries(regs) }, null, 1);
    const r = await pedir("contents/" + ruta, { cuerpo: { message: "Datos de BRAIN", branch: "main", content: aBase64(texto), sha: meta.shas[ruta] } });
    meta.shas[ruta] = r.content.sha;
    for (const [k, v] of regs) meta.base[k] = v.at;
    await D.aplicar([], meta);
  }
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let antes = () => {}, enCurso = null, repetir = false, reloj = null;

async function hacer() {
  poner("sincronizando", "Sincronizando…");
  const trabajo = async () => {
    for (let i = 0; ; i++) {
      try { return await vuelta(antes); }
      catch (e) { if (e.tipo !== "conflicto" || i === 4) throw e; await espera(600 * (i + 1)); }
    }
  };
  try {
    await (navigator.locks ? navigator.locks.request("brain-sinc", trabajo) : trabajo());
    poner("bien", `Sincronizado a las ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}.`);
  } catch (e) {
    if (!e.tipo) console.error(e);
    poner(e.tipo || "datos", e.tipo ? e.message : "No se ha podido sincronizar. Tus datos siguen en este dispositivo.");
  }
}
export function sincronizar() {
  if (!conectado()) return Promise.resolve();
  clearTimeout(reloj);
  if (enCurso) { repetir = true; return enCurso; }
  enCurso = hacer().finally(() => { enCurso = null; if (repetir) { repetir = false; programar(500); } });
  return enCurso;
}
function programar(ms) { clearTimeout(reloj); reloj = setTimeout(sincronizar, ms); }

/** Guarda la clave y prueba. Si no sirve, la olvida. Devuelve el mensaje de error o null. */
export async function conectar(clave) {
  const t = clave.trim();
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(t)) return "Eso no parece una clave de GitHub. Empieza por github_pat_.";
  await enCurso;
  localStorage.setItem(CLAVE, t);
  await sincronizar();
  if (estado.tipo === "bien") return null;
  if (estado.tipo !== "red") localStorage.removeItem(CLAVE);
  return estado.texto;
}
export function desconectar() {
  localStorage.removeItem(CLAVE);
  clearTimeout(reloj);
  poner("espera", "");
}

/** Arranca: al abrir, al volver a la app, al recuperar la red, tras cada cambio y cada minuto mientras esté a la vista. */
export function iniciar(guardarLoEscrito) {
  antes = guardarLoEscrito;
  D.alGuardar(() => { if (conectado()) programar(3000); });
  addEventListener("online", sincronizar);
  document.addEventListener("visibilitychange", sincronizar);
  setInterval(() => { if (document.visibilityState === "visible" && estado.tipo !== "clave") sincronizar(); }, 60000);
  sincronizar();
}
