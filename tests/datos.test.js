import test from "node:test";
import assert from "node:assert/strict";
import { tareasDe, mezclar } from "../js/datos.js";
import { sumar, semanaDe, esFecha, diasDelMes } from "../js/fechas.js";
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

test("direcciones: solo http y https", () => {
  assert.equal(urlSegura("mi-app.com"), "https://mi-app.com/");
  assert.equal(urlSegura("localhost:8765"), "http://localhost:8765/");
  assert.equal(urlSegura("127.0.0.1:8765/x"), "http://127.0.0.1:8765/x");
  for (const mala of ["", "javascript:alert(1)", "data:text/html,x", "file:///c:/x"]) assert.equal(urlSegura(mala), null);
});
