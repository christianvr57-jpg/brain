import { panel, visibles, prepararSeccion } from "./catalogo.js";
import { h, icono, forma } from "./ui.js";

const PERMISOS = "camera; microphone; fullscreen; screen-wake-lock; autoplay; clipboard-write";

/** Una app abierta dentro de BRAIN: barra para volver o saltar a otro panel, y la app a pantalla completa. */
export function marco(id) {
  const p = panel(id);
  if (!p) return h("div", { class: "perdido" }, h("h1", {}, "Este panel ya no existe"), h("a", { class: "bot", href: "#/" }, "Volver al panel"));
  prepararSeccion(p);
  const fuera = (hijo, clase) => h("a", { class: clase, href: p.url, target: "_blank", rel: "noopener noreferrer", "aria-label": "Abrir en otra pestaña", title: "Abrir en otra pestaña" }, hijo);
  const cargando = h("p", { class: "cargando" }, `Abriendo ${p.nombre}…`);
  const tarde = setTimeout(() => cargando.replaceChildren(`${p.nombre} tarda en abrir. Comprueba la conexión o `, fuera("ábrela en otra pestaña"), "."), 8000);
  // Los permisos de cámara y micrófono solo se ceden a tus propias apps, no a webs añadidas a mano.
  const web = h("iframe", { title: p.nombre, src: p.url, allow: p.serie ? PERMISOS : "fullscreen", onload: () => { clearTimeout(tarde); cargando.remove(); } });
  return h("div", { class: "marco" },
    h("div", { class: `barra c-${p.color}` },
      h("a", { class: "volver", href: "#/" }, icono("izquierda"), "Panel"),
      h("b", {}, p.nombre),
      h("nav", { "aria-label": "Cambiar de panel" }, visibles().filter((x) => x.dentro && x.id !== p.id)
        .map((x) => h("a", { href: "#/app/" + x.id, class: `salto c-${x.color}`, title: x.nombre, "aria-label": x.nombre }, forma(x)))),
      fuera(icono("fuera"), "bico")),
    h("div", { class: "hueco" }, cargando, web));
}
