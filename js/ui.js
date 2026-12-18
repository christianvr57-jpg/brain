// Piezas comunes: crear elementos, formas de los paneles y avisos. Todo el texto entra como texto, nunca como HTML.
export function h(tag, props = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (typeof v !== "string" && k in el) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...hijos.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== ""));
  return el;
}

const NS = "http://www.w3.org/2000/svg";
function svg(clase, caja, trozos) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", caja);
  s.setAttribute("class", clase);
  s.setAttribute("aria-hidden", "true");
  for (const [tag, at] of trozos) {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    s.append(e);
  }
  return s;
}
const carril = (r) => ["circle", { cx: 100, cy: 100, r, class: "linea" }];
const bola = (cx, cy, r) => ["circle", { cx, cy, r }];
const caja = (x, y, width, height, rx = 0) => ["rect", { x, y, width, height, rx }];
const FORMAS = {
  pista: [carril(90), carril(70), carril(50), carril(30)],
  barras: [caja(4, 68, 20, 32), caja(29, 48, 20, 52), caja(54, 58, 20, 42), caja(79, 16, 21, 84)],
  monedas: [bola(70, 70, 30), bola(24, 82, 18), bola(34, 46, 12)],
  casa: [["path", { d: "M50 12 100 54V100H66V70H34V100H0V54Z" }]],
  cuenco: [["path", { d: "M4 52H100A48 48 0 0 1 4 52Z" }], caja(30, 16, 8, 26, 4), caja(48, 8, 8, 34, 4), caja(66, 16, 8, 26, 4)],
  puntos: [12, 37, 62, 87].flatMap((y) => [12, 37, 62, 87].map((x) => bola(x, y, x === 62 && y === 37 ? 12 : 7))),
  ondas: [bola(50, 80, 11), ["path", { d: "M24 60a36 36 0 0 1 52 0", class: "linea" }], ["path", { d: "M6 40a62 62 0 0 1 88 0", class: "linea" }]],
  cruce: [["circle", { cx: 34, cy: 62, r: 32, class: "media" }], ["circle", { cx: 68, cy: 62, r: 32, class: "media" }]],
};
/** Dibujo del panel; los paneles añadidos por ti llevan su inicial. */
export const forma = (p) => (FORMAS[p.forma] ? svg("forma", "0 0 100 100", FORMAS[p.forma])
  : h("span", { class: "forma inicial", "aria-hidden": "true" }, [...p.nombre][0].toUpperCase()));

const TRAZOS = {
  izquierda: "M15 5 8 12l7 7", derecha: "M9 5l7 7-7 7", arriba: "M6 15l6-6 6 6", abajo: "M6 9l6 6 6-6",
  fuera: "M14 5h5v5M19 5l-8 8M10 6H6v12h12v-4", mas: "M12 5v14M5 12h14", quitar: "M6 6l12 12M18 6 6 18",
  manana: "M4 12h14M12 6l6 6-6 6", hecho: "M5 12.5l4.5 4.5L19 7.5",
};
export const icono = (n) => svg("ico", "0 0 24 24", [["path", { d: TRAZOS[n] }]]);
export const boton = (ico, nombre, onclick, extra = {}) => h("button", { type: "button", class: "bico", "aria-label": nombre, title: nombre, onclick, ...extra }, icono(ico));

let reloj;
export function aviso(texto, deshacer) {
  const sitio = document.getElementById("aviso");
  clearTimeout(reloj);
  sitio.replaceChildren(h("div", { class: "aviso" }, h("span", {}, texto),
    deshacer && h("button", { type: "button", onclick: () => { sitio.replaceChildren(); deshacer(); } }, "Deshacer")));
  reloj = setTimeout(() => sitio.replaceChildren(), 6000);
}

/** Área de texto que crece y se guarda sola (medio segundo después de escribir, al salir del campo o al cerrar).
    Con el evento "refrescar" muestra lo que haya llegado de otro dispositivo sin mover el cursor. */
export function campoDiario(leer, guardar, etiqueta, pista) {
  const ta = h("textarea", { class: "papel", rows: 3, "aria-label": etiqueta, placeholder: pista });
  ta.value = leer();
  let t = null;
  const crecer = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
  const ya = () => { if (t !== null) { clearTimeout(t); t = null; guardar(ta.value); } };
  ta.addEventListener("input", () => { crecer(); clearTimeout(t); t = setTimeout(ya, 500); });
  ta.addEventListener("blur", ya);
  ta.addEventListener("guardar", ya);
  ta.addEventListener("refrescar", () => {
    if (t !== null || leer().trim() === ta.value.trim()) return;
    const { selectionStart: a, selectionEnd: b } = ta;
    ta.value = leer();
    ta.setSelectionRange(a, b);
    crecer();
  });
  requestAnimationFrame(crecer);
  return ta;
}
