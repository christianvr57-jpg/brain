import * as D from "./datos.js";
import * as E from "./entreno.js";
import { hoyISO, sumar, diasDelMes, mesCorto, fechaConAnio, fechaLarga, esFecha } from "./fechas.js";
import { h, boton, campoDiario } from "./ui.js";
import { listaTareas } from "./tareas.js";
import { miles } from "./inicio.js";

const ir = (ruta) => () => { location.hash = ruta; };
const dos = (n) => String(n).padStart(2, "0");

/** El año en una rejilla: una fila por mes, una casilla por día. Más llena cuanto más hay apuntado. */
function mapa(anio, hoy) {
  const hechas = {};
  for (const t of D.tareas()) if (t.hecha) hechas[t.hecha] = (hechas[t.hecha] || 0) + 1;
  const casilla = (f) => {
    const escrito = !!D.leer("dia:" + f), n = hechas[f] || 0, entrenado = E.sesion(f)?.estado === "hecha";
    const nivel = Number(escrito) + Number(n > 0) + Number(entrenado);
    const que = [escrito && "diario", n > 0 && (n === 1 ? "1 tarea hecha" : `${n} tareas hechas`), entrenado && "entreno hecho"].filter(Boolean).join(", ");
    const nombre = fechaLarga(f) + (que ? ": " + que : "");
    return h("a", { href: "#/dia/" + f, class: `n${nivel}${f === hoy ? " hoy" : f > hoy ? " futuro" : ""}`, title: nombre, "aria-label": nombre, tabindex: nivel || f === hoy ? "0" : "-1" });
  };
  return h("div", { class: "mapa" }, Array.from({ length: 12 }, (_, m) => h("div", { class: "mes" }, h("span", {}, mesCorto(m)),
    Array.from({ length: diasDelMes(anio, m) }, (_, i) => casilla(`${anio}-${dos(m + 1)}-${dos(i + 1)}`)))));
}

export function diario(arg) {
  const hoy = hoyISO(), actual = Number(hoy.slice(0, 4)), anio = /^[12]\d{3}$/.test(arg || "") ? Number(arg) : actual;
  const escritos = D.diasEscritos().filter((d) => d.id.startsWith(anio + "-"));
  return h("div", { class: "diario" },
    h("div", { class: "titulo" }, h("h1", {}, String(anio)),
      boton("izquierda", "Año anterior", ir("#/diario/" + (anio - 1))), boton("derecha", "Año siguiente", ir("#/diario/" + (anio + 1)), { disabled: anio >= actual })),
    mapa(anio, hoy),
    h("p", { class: "leyenda" }, h("span", { class: "mapa" }, h("i", { class: "n1" }), h("i", { class: "n2" }), h("i", { class: "n3" })), "Cada casilla es un día. Se llena con el diario, las tareas hechas y los entrenos."),
    h("div", { class: "entradas" }, escritos.map((d) => h("a", { href: "#/dia/" + d.id }, h("b", {}, fechaLarga(d.id)), h("p", {}, d.texto)))),
    !escritos.length && (anio === actual ? h("a", { class: "bot", href: "#/dia/" + hoy }, "Escribir el día de hoy") : h("p", { class: "vacio" }, "No hay nada escrito en este año.")));
}

export function dia(arg) {
  const hoy = hoyISO(), f = esFecha(arg) ? arg : hoy;
  const s = E.sesion(f), kcal = E.comida(f);
  const otros = D.diasEscritos().filter((d) => d.id.slice(5) === f.slice(5) && d.id !== f);
  return h("div", { class: "dia" },
    h("div", { class: "titulo" }, h("h1", {}, fechaConAnio(f)),
      boton("izquierda", "Día anterior", ir("#/dia/" + sumar(f, -1))), boton("derecha", "Día siguiente", ir("#/dia/" + sumar(f, 1))),
      f !== hoy && h("a", { class: "bot suave", href: "#/dia/" + hoy }, "Ir a hoy")),
    h("div", { class: "dos" },
      h("div", {},
        f <= hoy && h("section", {}, h("h2", {}, "Diario"), campoDiario(() => D.dia(f).texto, (t) => D.ponerTexto(f, t), `Diario del ${fechaConAnio(f)}`, "¿Qué quieres recordar de este día?")),
        h("section", {}, h("h2", {}, "Tareas"), listaTareas(f, hoy))),
      h("div", {},
        s && h("section", { class: "bloque c-coral" }, h("h2", {}, s.titulo),
          h("p", {}, [s.duracion, s.estado && `Sesión ${s.estado}`].filter(Boolean).join(" · ")),
          h("ul", {}, s.pasos.map((x) => h("li", {}, x))), h("a", { href: "#/app/" + E.ID }, "Abrir el entrenador")),
        (s || kcal) && h("section", {}, h("h2", {}, "Comida"), h("p", {}, kcal ? `${miles(kcal)} kcal registradas${s ? ` de ${miles(s.kcal)} previstas` : ""}.` : `Objetivo del día: ${miles(s.kcal)} kcal.`)),
        otros.length > 0 && h("section", { class: "entradas" }, h("h2", {}, "Este día, otros años"), otros.map((d) => h("a", { href: "#/dia/" + d.id }, h("b", {}, d.id.slice(0, 4)), h("p", {}, d.texto)))))));
}
