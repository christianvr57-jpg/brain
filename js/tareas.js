import * as D from "./datos.js";
import { paneles, visibles } from "./catalogo.js";
import { sumar, fechaCorta } from "./fechas.js";
import { h, icono, boton, aviso } from "./ui.js";

/** Lista de tareas de un día, con su campo para añadir. Se repinta sola sin tocar el resto de la pantalla. */
export function listaTareas(fecha, hoy, alCambiar = () => {}) {
  const lista = h("ul", { class: "tareas" });
  const pasado = fecha < hoy;

  const fila = (t, p) => {
    const notas = [p?.nombre, !t.hecha && t.fecha < fecha && `desde el ${fechaCorta(t.fecha)}`].filter(Boolean).join(" · ");
    return h("li", { class: t.hecha ? "hecha" : "" },
      h("label", {},
        h("input", { type: "checkbox", checked: !!t.hecha, onchange: () => { D.cambiarTarea(t.id, { hecha: t.hecha ? null : hoy }); repintar(); } }),
        h("span", { class: "casilla" }, icono("hecho")),
        h("span", { class: "txt" }, t.texto, notas && h("small", {}, p && h("i", { class: "punto c-" + p.color }), notas))),
      !t.hecha && fecha === hoy && boton("manana", `Pasar a mañana: ${t.texto}`, () => {
        D.cambiarTarea(t.id, { fecha: sumar(hoy, 1) });
        repintar();
        aviso("Pasada a mañana", () => { D.cambiarTarea(t.id, { fecha: t.fecha }); repintar(); });
      }),
      boton("quitar", `Borrar: ${t.texto}`, () => {
        const { id, ...copia } = t;
        D.borrarTarea(id);
        repintar();
        aviso("Tarea borrada", () => { D.guardar("tarea:" + id, copia); repintar(); });
      }));
  };
  const pintar = () => {
    const ps = new Map(paneles().map((p) => [p.id, p]));
    const ts = D.tareasDe(D.tareas(), fecha, hoy);
    lista.replaceChildren(...ts.map((t) => fila(t, ps.get(t.panel))));
    if (!ts.length) lista.append(h("li", { class: "vacio" }, pasado ? "No marcaste ninguna tarea este día." : "Nada pendiente."));
  };
  const repintar = () => { pintar(); alCambiar(); };
  pintar();
  if (pasado) return lista;

  const texto = h("input", { type: "text", class: "campo", placeholder: "Añadir una tarea", "aria-label": "Nueva tarea", maxlength: "200", enterkeyhint: "done", autocomplete: "off" });
  const de = h("select", { class: "campo", "aria-label": "Proyecto de la tarea" }, h("option", { value: "" }, "Sin proyecto"), visibles().map((p) => h("option", { value: p.id }, p.nombre)));
  const anadir = (e) => {
    e.preventDefault();
    const t = texto.value.trim();
    if (t) { D.nuevaTarea(t, fecha, de.value); texto.value = ""; repintar(); }
    texto.focus();
  };
  return h("div", {}, lista, h("form", { class: "nueva", onsubmit: anadir }, texto, de, h("button", { class: "bot cuad", "aria-label": "Añadir tarea", title: "Añadir tarea" }, icono("mas"))));
}
