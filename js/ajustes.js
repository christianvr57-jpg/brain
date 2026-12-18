import * as D from "./datos.js";
import { paneles, panel, cambiarPanel, mover, nuevoPanel, urlSegura, COLORES } from "./catalogo.js";
import * as S from "./sinc.js";
import { hoyISO, fechaConAnio } from "./fechas.js";
import { h, boton, aviso } from "./ui.js";

const TEMAS = { auto: "Como el dispositivo", claro: "Claro", oscuro: "Oscuro" };
export function aplicarTema() { document.documentElement.dataset.tema = D.ajustes().tema; }

function dialogo(p, alGuardar) {
  const propio = !p?.serie;
  const error = h("p", { class: "error", role: "alert" });
  const campo = (nombre, name, extra) => h("label", {}, nombre, h("input", { class: "campo", name, autocomplete: "off", value: p?.[name] || "", ...extra }));
  const cerrar = () => d.close();
  const enviar = (e) => {
    e.preventDefault();
    const c = new FormData(form), datos = { nombre: c.get("nombre").trim(), detalle: c.get("detalle").trim(), color: c.get("color"), dentro: c.has("dentro") };
    if (!datos.nombre) return error.replaceChildren("Ponle un nombre.");
    if (propio) {
      datos.url = urlSegura(c.get("url"));
      if (!datos.url) return error.replaceChildren("Esa dirección no es válida. Copia la que sale en el navegador, por ejemplo https://mi-app.com");
    }
    if (p) cambiarPanel(p.id, datos); else nuevoPanel(datos);
    cerrar();
    aviso(p ? "Cambios guardados" : `${datos.nombre} ya está en tu panel`);
    alGuardar();
  };
  const form = h("form", { onsubmit: enviar, novalidate: "" },
    h("h2", {}, p ? `Editar ${p.nombre}` : "Añadir proyecto"),
    campo("Nombre", "nombre", { maxlength: "40" }),
    propio && campo("Dirección web", "url", { inputmode: "url", placeholder: "https://", autocapitalize: "off", spellcheck: "false" }),
    campo("Qué es (opcional)", "detalle", { maxlength: "60" }),
    h("fieldset", {}, h("legend", {}, "Color"), h("div", { class: "colores" }, COLORES.map((c) =>
      h("label", { class: "c-" + c, title: c }, h("input", { type: "radio", name: "color", value: c, "aria-label": c, checked: c === (p?.color || "noche") }))))),
    h("label", { class: "fila" }, h("input", { type: "checkbox", name: "dentro", checked: !!p?.dentro }),
      h("span", {}, "Abrir dentro de BRAIN", h("small", {}, "Algunas webs no lo permiten. Si sale en blanco, desactívalo."))),
    error,
    h("div", { class: "acciones" }, h("button", { type: "button", class: "bot suave", onclick: cerrar }, "Cancelar"), h("button", { class: "bot" }, p ? "Guardar" : "Añadir proyecto")));
  const d = h("dialog", { class: "dialogo", "aria-label": p ? `Editar ${p.nombre}` : "Añadir proyecto" }, form);
  d.addEventListener("close", () => { d.remove(); if (location.hash === "#/ajustes/nuevo") history.replaceState(null, "", "#/ajustes"); });
  addEventListener("hashchange", cerrar, { once: true });
  document.body.append(d);
  d.showModal();
}

function seccionPaneles(abrirNuevo) {
  const lista = h("ul", { class: "gestion" });
  const enlace = (texto, de, onclick) => h("button", { type: "button", class: "enlace", "aria-label": `${texto} ${de}`, onclick }, texto);
  const quitar = (p) => {
    const copia = D.leer("panel:" + p.id);
    D.borrar("panel:" + p.id);
    pintar();
    aviso(`${p.nombre} quitado`, () => { D.guardar("panel:" + p.id, copia); pintar(); });
  };
  const pintar = () => {
    const ps = paneles();
    lista.replaceChildren(...ps.map((p, i) => h("li", { class: p.oculto ? "oculto" : "" },
      h("i", { class: "muestra c-" + p.color }),
      h("span", { class: "txt" }, p.nombre, h("small", {}, p.oculto ? "Oculto" : p.detalle || new URL(p.url, location.href).host)),
      h("span", { class: "mandos" },
        boton("arriba", `Subir ${p.nombre}`, () => { mover(p.id, -1); pintar(); }, { disabled: i === 0 }),
        boton("abajo", `Bajar ${p.nombre}`, () => { mover(p.id, 1); pintar(); }, { disabled: i === ps.length - 1 }),
        enlace("Editar", p.nombre, () => dialogo(panel(p.id), pintar)),
        p.serie ? enlace(p.oculto ? "Mostrar" : "Ocultar", p.nombre, () => { cambiarPanel(p.id, { oculto: !p.oculto }); pintar(); }) : enlace("Quitar", p.nombre, () => quitar(p))))));
  };
  pintar();
  if (abrirNuevo) setTimeout(() => dialogo(null, pintar));
  return [h("section", {}, h("h2", {}, "Paneles"), h("p", {}, "El primero es el que se ve grande."), lista,
    h("button", { type: "button", class: "bot", onclick: () => dialogo(null, pintar) }, "Añadir proyecto")), pintar];
}

const CREAR_CLAVE = "https://github.com/settings/personal-access-tokens/new?name=BRAIN&description=Sincronizar+BRAIN&target_name=christianvr57-jpg&expires_in=365&contents=write";
function seccionSinc() {
  const sitio = h("section", {});
  const fuera = (texto, href) => h("a", { href, target: "_blank", rel: "noopener noreferrer" }, texto);
  const pintar = () => {
    if (S.conectado()) {
      const linea = h("p", { role: "status" }, S.estadoActual().texto);
      const dejar = S.alCambiarEstado(({ texto }) => (linea.isConnected ? linea.replaceChildren(texto) : dejar()));
      sitio.replaceChildren(h("h2", {}, "Sincronización"), linea,
        h("p", {}, "El diario, las tareas y los paneles van a tu repositorio privado ", fuera("brain-datos", "https://github.com/" + S.REPO), " y de ahí a tus otros dispositivos."),
        h("div", { class: "acciones izq" }, h("button", { type: "button", class: "bot", onclick: () => S.sincronizar() }, "Sincronizar ahora"),
          h("button", { type: "button", class: "bot suave", onclick: () => { S.desconectar(); pintar(); aviso("Este dispositivo ya no se sincroniza. Tus datos siguen aquí."); } }, "Desconectar")));
      return;
    }
    const clave = h("input", { class: "campo", type: "password", "aria-label": "Clave de GitHub", placeholder: "github_pat_…", autocomplete: "off", spellcheck: "false" });
    const error = h("p", { class: "error", role: "alert" }), bot = h("button", { class: "bot" }, "Conectar");
    const enviar = async (e) => {
      e.preventDefault();
      bot.disabled = true; bot.textContent = "Conectando…"; error.replaceChildren();
      const mal = await S.conectar(clave.value);
      if (!mal) { pintar(); return aviso("Dispositivo conectado"); }
      bot.disabled = false; bot.textContent = "Conectar"; error.replaceChildren(mal);
    };
    sitio.replaceChildren(h("h2", {}, "Sincronización"),
      h("p", {}, "Conecta cada dispositivo para tener el mismo diario, tareas y paneles en todos."),
      h("ol", { class: "pasos-clave" },
        h("li", {}, fuera("Crea una clave en GitHub", CREAR_CLAVE), "."),
        h("li", {}, "En «Repository access» elige «Only select repositories» y marca solo brain-datos."),
        h("li", {}, "En «Permissions», comprueba que Contents está en «Read and write»."),
        h("li", {}, "Genera la clave, cópiala y pégala aquí. Sirve la misma para todos tus dispositivos.")),
      h("form", { class: "conectar", onsubmit: enviar }, clave, bot), error);
  };
  pintar();
  return sitio;
}

function seccionDatos(alRecuperar) {
  const ultima = h("span", {});
  const pintar = () => { const c = D.ajustes().copia; ultima.textContent = c ? `Última copia: ${fechaConAnio(c).toLowerCase()}.` : "Aún no has guardado ninguna."; };
  pintar();
  const guardar = () => {
    D.ponerAjuste({ copia: hoyISO() });
    const url = URL.createObjectURL(new Blob([D.exportar()], { type: "application/json" }));
    h("a", { href: url, download: `brain-copia-${hoyISO()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    pintar();
  };
  const recuperar = async () => {
    const f = archivo.files[0];
    if (!f) return;
    try {
      const n = await D.importar(await f.text());
      alRecuperar(); pintar();
      aviso(n ? `Copia recuperada: ${n} ${n === 1 ? "registro" : "registros"}` : "Ya lo tenías todo al día");
    } catch (e) { aviso(e instanceof SyntaxError ? "Ese archivo no se puede leer. Elige una copia de BRAIN." : e.message); }
    archivo.value = "";
  };
  const archivo = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: recuperar });
  return h("section", {}, h("h2", {}, "Tus datos"),
    h("p", {}, "El diario, las tareas y los paneles se guardan en este navegador, y en la nube si está conectado. Una copia en archivo nunca sobra. ", ultima),
    h("div", { class: "acciones izq" }, h("button", { type: "button", class: "bot", onclick: guardar }, "Guardar copia"), h("button", { type: "button", class: "bot suave", onclick: () => archivo.click() }, "Recuperar copia"), archivo));
}

export function ajustes(arg) {
  const [paneles_, repintar] = seccionPaneles(arg === "nuevo");
  return h("div", { class: "ajustes" }, h("h1", {}, "Ajustes"), paneles_,
    h("section", {}, h("h2", {}, "Aspecto"), h("div", { class: "seg" }, Object.entries(TEMAS).map(([k, n]) =>
      h("label", {}, h("input", { type: "radio", name: "tema", value: k, checked: D.ajustes().tema === k, onchange: () => { D.ponerAjuste({ tema: k }); aplicarTema(); } }), h("span", {}, n))))),
    seccionSinc(),
    seccionDatos(() => { aplicarTema(); repintar(); }),
    h("section", { class: "solo-teclado" }, h("h2", {}, "Teclado"), h("p", {}, h("kbd", {}, "1"), " a ", h("kbd", {}, "9"), " abre un panel, ", h("kbd", {}, "N"), " añade una tarea y ", h("kbd", {}, "Esc"), " vuelve al panel.")));
}
