import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseHouses } from "../src/data/houses.ts";

const data = JSON.parse(await readFile(new URL("../public/data/houses.json", import.meta.url), "utf8"));

test("la casa cero cumple el contrato de datos", () => {
  const parsed = parseHouses(data);
  assert.equal(parsed.houses.length, 1);
  assert.equal(parsed.houses[0].id, "casa-cero");
  assert.equal(parsed.houses[0].audio.tipo, "procedural");
  assert.equal(parsed.houses[0].artwork.tipo, "generativo");
  assert.equal(parsed.houses[0].letra.demo, true);
});

test("se rechazan ids duplicados", () => {
  const duplicate = structuredClone(data);
  duplicate.houses.push(duplicate.houses[0]);
  assert.throws(() => parseHouses(duplicate), /duplicado/);
});

test("se rechaza una casa fuera del mundo", () => {
  const outside = structuredClone(data);
  outside.houses[0].posicion.x = 20;
  assert.throws(() => parseHouses(outside), /márgenes/);
});

test("se aceptan assets reales sin cambiar el parser", () => {
  const real = structuredClone(data);
  real.demo = false;
  real.houses[0].audio = { tipo: "archivo", url: "audio/casa-cero.ogg", demo: false };
  real.houses[0].artwork = { tipo: "imagen", url: "artwork/casa-cero.webp", demo: false };
  real.houses[0].letra.demo = false;
  const parsed = parseHouses(real);
  assert.equal(parsed.houses[0].audio.tipo, "archivo");
  assert.equal(parsed.houses[0].artwork.tipo, "imagen");
});
