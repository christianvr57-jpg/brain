import * as D from "./datos.js";
import * as E from "./entreno.js";
import * as S from "./sinc.js";
import { visibles } from "./catalogo.js";
import { hoyISO, semanaDe, fechaLarga, fechaConAnio, diaSemana, nombreMes } from "./fechas.js";
import { h, forma, icono, campoDiario } from "./ui.js";
import { listaTareas } from "./tareas.js";

export const miles = (n) => n.toLocaleString("es-ES", { useGrouping: "always" });

function semana(hoy) {
  return h("ol", { class: "semana", "aria-label": "Esta semana" }, semanaDe(hoy).map((f) => {
    const s = E.sesion(f), apuntado = D.leer("dia:" + f) || s?.estado === "hecha";
    const clase = f === hoy ? "hoy" : f < hoy ? "pasado" : "";
    return h("li", {}, h("a", { href: "#/dia/" + f, class: clase, "aria-current": f === hoy && "date", "aria-label": fechaLarga(f) + (s ? ": " + s.titulo : "") },
      h("span", { class: "ds" }, diaSemana(f)), h("b", {}, String(Number(f.slice(8)))),
      h("span", { class: "que" }, s?.titulo),
      apuntado && h("i", { class: "huella", title: "Con algo apuntado" })));
  }));
}

function detalleVivo(p, hoy) {
  if (p.id === "gastos") return `Presupuesto de ${nombreMes(hoy)}`;
  const s = p.id === E.ID && E.sesion(hoy);
  return s ? s.titulo + (s.estado ? `, ${s.estado}` : "") : p.detalle;
}

const sesionGrande = (s) => h("span", { class: "sesion" },
  h("span", { class: "cuando" }, ["Hoy", s.duracion, s.estado].filter(Boolean).join(" · ")),
  h("strong", {}, s.titulo),
  h("span", { class: "pasos" }, s.pasos.slice(0, 4).map((x) => h("span", {}, x))),
  h("span", { class: "pie" }, `Semana ${s.semana}, fase de ${s.fase.toLowerCase()}. Objetivo: ${miles(s.kcal)} kcal`));

function puertas(hoy) {
  const abiertas = D.tareasDe(D.tareas(), hoy, hoy).filter((t) => !t.hecha);
  return h("div", { class: "puertas" },
    visibles().map((p, i) => {
      const grande = i === 0, s = grande && p.id === E.ID && E.sesion(hoy), n = abiertas.filter((t) => t.panel === p.id).length;
      return h("a", { class: `puerta c-${p.color}${grande ? " grande" : ""}`, "data-panel": p.id, href: p.dentro ? "#/app/" + p.id : p.url, target: !p.dentro && "_blank", rel: !p.dentro && "noopener noreferrer" },
        forma(p),
        h("span", { class: "nombre" }, p.nombre, !p.dentro && icono("fuera")),
        s ? sesionGrande(s) : h("span", { class: "detalle" }, detalleVivo(p, hoy)),
        n > 0 && h("span", { class: "cuenta" }, n === 1 ? "1 tarea hoy" : `${n} tareas hoy`));
    }),
    h("a", { class: "puerta otra", href: "#/ajustes/nuevo" }, h("span", { class: "nombre" }, "Añadir proyecto"), icono("mas")));
}

export function inicio() {
  const hoy = hoyISO();
  const zona = h("section", { class: "zona", "aria-label": "Tus paneles" }, puertas(hoy));
  return h("div", { class: "inicio" },
    h("div", { class: "fecha" }, h("h1", {}, fechaLarga(hoy)), semana(hoy)),
    S.conectado() && ["clave", "datos"].includes(S.estadoActual().tipo) && h("p", { class: "nota" }, S.estadoActual().texto + " ", h("a", { href: "#/ajustes" }, "Ir a Ajustes")),
    !S.conectado() && D.copiaPendiente() && h("p", { class: "nota" }, "Hace más de un mes que no guardas una copia de tu diario y tus tareas. ", h("a", { href: "#/ajustes" }, "Guardar copia")),
    h("div", { class: "cuerpo" }, zona,
      h("aside", { class: "lado" },
        h("section", {}, h("h2", {}, "Tareas de hoy"), listaTareas(hoy, hoy, () => zona.replaceChildren(puertas(hoy)))),
        h("section", {}, h("h2", {}, "Diario"), campoDiario(() => D.dia(hoy).texto, (t) => D.ponerTexto(hoy, t), `Diario del ${fechaConAnio(hoy)}`, "¿Qué quieres recordar de hoy?")))));
}
