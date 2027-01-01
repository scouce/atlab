import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseHouses } from "../src/data/houses.ts";
import { cameraFor, canOccupy, houseDoor, nearbyHouse, startingPosition } from "../src/game/world.ts";
import { canOccupyInterior, INTERIOR_DOOR } from "../src/game/interior.ts";

const data = parseHouses(JSON.parse(await readFile(new URL("../public/data/houses.json", import.meta.url), "utf8")));
const house = data.houses[0];

test("la posición inicial se deriva de la primera casa", () => {
  assert.deepEqual(startingPosition(data), { x: house.posicion.x, y: house.posicion.y + 120 });
});

test("la puerta permite interactuar desde fuera, no atravesar la casa", () => {
  const door = houseDoor(house);
  assert.equal(nearbyHouse(door, data.houses)?.id, house.id);
  assert.equal(nearbyHouse({ x: door.x + 100, y: door.y }, data.houses), null);
  assert.equal(canOccupy({ x: house.posicion.x, y: house.posicion.y }, data.houses, data.mundo), false);
  assert.equal(canOccupy({ x: door.x, y: door.y + 20 }, data.houses, data.mundo), true);
});

test("la cámara se limita a los bordes del mundo", () => {
  assert.deepEqual(cameraFor({ x: 0, y: 0 }, 480, 270, data.mundo), { x: 0, y: 0 });
  assert.deepEqual(cameraFor({ x: 5000, y: 5000 }, 480, 270, data.mundo), { x: 1440, y: 810 });
});

test("el interior tiene límites y una puerta usable", () => {
  assert.equal(canOccupyInterior({ x: 240, y: 192 }), true);
  assert.equal(canOccupyInterior({ x: 10, y: 192 }), false);
  assert.equal(canOccupyInterior(INTERIOR_DOOR), true);
});
