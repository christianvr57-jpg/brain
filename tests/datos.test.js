import test from "node:test";
import assert from "node:assert/strict";
import { tareasDe, mezclar } from "../js/datos.js";
import { sumar, semanaDe, esFecha, diasDelMes } from "../js/fechas.js";
import { fusionar, archivoDe } from "../js/sinc.js";
globalThis.location = { origin: "http://localhost" };
const { urlSegura } = await import("../js/catalogo.js");

test("fechas: cambios de hora, bisiestos y semana de lunes a domingo", () => {
  assert.equal(sumar("2026-03-28", 1), "2026-03-29");
  assert.equal(sumar("2026-10-25", 1), "2026-10-26");
  assert.equal(sumar("2028-02-28", 1), "2028-02-29");
  assert.deepEqual(semanaDe("2026-12-20"), ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
  assert.equal(semanaDe("2027-01-01")[0], "2026-12-28");
  assert.equal(esFecha("2026-02-30"), false);
  assert.equal(diasDelMes(2028, 1), 29);
});

test("tareas: hoy arrastra lo pendiente y cada día guarda lo que se hizo", () => {
  const t = [
    { id: "a", fecha: "2026-12-10", hecha: null }, { id: "b", fecha: "2026-12-18", hecha: null },
    { id: "c", fecha: "2026-12-10", hecha: "2026-12-12" }, { id: "d", fecha: "2026-12-19", hecha: null }, { id: "e", fecha: "2026-12-01", hecha: "2026-12-18" },
  ];
  const ids = (f) => tareasDe(t, f, "2026-12-18").map((x) => x.id);
  assert.deepEqual(ids("2026-12-18"), ["a", "b", "e"]);
  assert.deepEqual(ids("2026-12-12"), ["c"]);
  assert.deepEqual(ids("2026-12-10"), []);
  assert.deepEqual(ids("2026-12-19"), ["d"]);
});

test("copias: gana lo más reciente y se ignora lo que no es de BRAIN", () => {
  const actual = new Map([["dia:2026-12-18", { texto: "nuevo", at: "2026-12-18T10" }]]);
  const datos = { "dia:2026-12-18": { texto: "viejo", at: "2026-12-17" }, "dia:2026-12-17": { texto: "ayer", at: "2026-12-17" }, "otra:cosa": { at: "2027" }, "tarea:1": { at: "2027" } };
  assert.deepEqual(mezclar(actual, JSON.stringify({ app: "brain", datos })).map(([k]) => k), ["dia:2026-12-17"]);
  assert.throws(() => mezclar(actual, '{"app":"otra"}'), /no es una copia/);
});

test("copias: recuperan lo borrado", () => {
  const actual = new Map([["dia:2026-12-18", { borrado: true, at: "2026-12-19" }]]);
  const [[, v]] = mezclar(actual, JSON.stringify({ app: "brain", datos: { "dia:2026-12-18": { texto: "x", at: "2026-12-18" } } }));
  assert.equal(v.texto, "x");
  assert.notEqual(v.at, "2026-12-18");
});

test("sincronización: quién gana en cada caso", () => {
  const d = (texto, at) => ({ texto, at }), K = "dia:2026-12-18";
  const l = d("local", "2"), n = d("nube", "3");
  assert.equal(fusionar(K, undefined, n, undefined), n);
  assert.equal(fusionar(K, l, n, "2"), n, "solo cambió la nube");
  assert.equal(fusionar(K, d("local", "1"), n, "3").texto, "local", "solo cambió el local, aunque su reloj vaya atrasado");
  assert.deepEqual(fusionar(K, l, n, "1", "9"), { texto: "local\n\nnube", at: "9" }, "cambiaron los dos: se guardan ambos textos");
  const largo = d("nube y algo más", "2");
  assert.equal(fusionar(K, largo, n, "1"), largo, "si uno contiene al otro, no se repite");
  assert.equal(fusionar(K, { borrado: true, at: "4" }, n, "1"), n, "borrar no se lleva lo escrito en otro sitio");
  assert.equal(fusionar("tarea:2026a", l, n, "1"), n, "en tareas gana lo último");
});

test("sincronización: archivo de cada registro", () => {
  assert.deepEqual(["dia:2027-01-01", "tarea:20261218abc", "panel:x", "ajustes", "sinc"].map(archivoDe), ["diario/2027.json", "tareas/2026.json", "general.json", null, null]);
});

test("direcciones: solo http y https", () => {
  assert.equal(urlSegura("mi-app.com"), "https://mi-app.com/");
  assert.equal(urlSegura("localhost:8765"), "http://localhost:8765/");
  assert.equal(urlSegura("127.0.0.1:8765/x"), "http://127.0.0.1:8765/x");
  for (const mala of ["", "javascript:alert(1)", "data:text/html,x", "file:///c:/x"]) assert.equal(urlSegura(mala), null);
});
