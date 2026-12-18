import * as D from "./datos.js";
import * as E from "./entreno.js";
import * as S from "./sinc.js";
import { visibles } from "./catalogo.js";
import { hoyISO } from "./fechas.js";
import { h, aviso } from "./ui.js";
import { inicio } from "./inicio.js";
import { diario, dia } from "./diario.js";
import { marco } from "./marco.js";
import { ajustes, aplicarTema } from "./ajustes.js";

const main = document.getElementById("vista");
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const SECCION = { app: "app", diario: "diario", dia: "diario", ajustes: "ajustes" };
const VISTA = { app: marco, diario, dia, ajustes };
let diaPintado = "", ultimaRuta = "", pendiente = false;

function pintar(cambiaPagina) {
  const [v, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const seccion = SECCION[v] || "inicio";
  // Lo que se esté escribiendo se guarda al perder el foco, antes de quitarlo de la pantalla.
  if (main.contains(document.activeElement)) document.activeElement.blur();
  document.body.dataset.vista = seccion;
  document.querySelectorAll("[data-nav]").forEach((a) => (a.dataset.nav === seccion ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  main.replaceChildren((VISTA[v] || inicio)(arg));
  document.title = seccion === "inicio" ? "BRAIN" : `${main.querySelector(".barra b, h1")?.textContent} · BRAIN`;
  diaPintado = hoyISO();
  if (cambiaPagina) { main.focus({ preventScroll: true }); scrollTo(0, 0); }
}

/** Al entrar en un panel, su bloque de color crece hasta ser la barra de la app; al volver, hace el camino inverso. */
function navegar() {
  const id = (r) => r.match(/^#\/app\/(.+)/)?.[1];
  const entra = id(location.hash), sale = id(ultimaRuta);
  ultimaRuta = location.hash;
  if (sale) revisarCache();
  if (!document.startViewTransition || quieto.matches || !!entra === !!sale) return pintar(true);
  const marcar = (sel) => document.querySelector(sel)?.classList.add("crece");
  const puerta = (x) => `.puerta[data-panel="${CSS.escape(x)}"]`;
  marcar(entra ? puerta(entra) : ".barra");
  const t = document.startViewTransition(() => { pintar(true); marcar(entra ? ".barra" : puerta(sale)); });
  t.finished.catch(() => {}).then(() => document.querySelectorAll(".crece").forEach((e) => e.classList.remove("crece")));
}

const escribiendo = () => document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
const refrescar = () => {
  if (!["inicio", "diario"].includes(document.body.dataset.vista)) return;
  pendiente = !!escribiendo(); // no se repinta mientras escribes: se hará en cuanto se pueda
  if (!pendiente) pintar();
};
const revisarCache = () => navigator.serviceWorker?.controller?.postMessage("revisar-cache");
async function ponerAlDia() { revisarCache(); if ((await E.actualizar()) || diaPintado !== hoyISO()) refrescar(); }
const alDiario = (evento) => document.querySelectorAll("textarea.papel").forEach((t) => t.dispatchEvent(new Event(evento)));
const guardarYa = () => alDiario("guardar");

function teclado(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || escribiendo()) return;
  if (e.key === "Escape") location.hash = "#/";
  else if (/^[1-9]$/.test(e.key)) {
    const p = visibles()[e.key - 1];
    if (p?.dentro) location.hash = "#/app/" + p.id;
    else if (p) open(p.url, "_blank", "noopener");
  } else if (e.key.toLowerCase() === "n") {
    const c = main.querySelector(".nueva input");
    if (c) { e.preventDefault(); c.focus(); }
  }
}

try {
  await D.abrir();
  aplicarTema();
  ultimaRuta = location.hash;
  pintar();
  addEventListener("hashchange", navegar);
  addEventListener("keydown", teclado);
  addEventListener("pagehide", guardarYa);
  D.alCambiar((motivo) => {
    if (motivo === "error") return aviso("No se ha podido guardar. Revisa el espacio libre del dispositivo.");
    aplicarTema();
    alDiario("refrescar");
    refrescar();
  });
  document.addEventListener("visibilitychange", () => (document.visibilityState === "visible" ? ponerAlDia() : guardarYa()));
  setInterval(() => { if (pendiente || diaPintado !== hoyISO()) refrescar(); }, 10000);
  let antes = "";
  S.alCambiarEstado(({ tipo }) => { if (tipo !== antes && [tipo, antes].some((x) => x === "clave" || x === "datos") && tipo !== "sincronizando") refrescar(); if (tipo !== "sincronizando") antes = tipo; });
  S.iniciar(guardarYa);
  ponerAlDia();
} catch (e) {
  console.error(e);
  main.replaceChildren(h("div", { class: "perdido" }, h("h1", {}, "BRAIN no puede abrir sus datos"),
    h("p", {}, "Suele pasar en ventanas privadas. Ábrelo en una ventana normal y vuelve a cargar la página.")));
}
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
