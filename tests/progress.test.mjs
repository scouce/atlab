import test from "node:test";
import assert from "node:assert/strict";
import {
  PROGRESS_KEY,
  clearProgress,
  loadProgress,
  parseProgress,
  saveProgress,
  unlockHouse,
} from "../src/game/progress.ts";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("el progreso vacío no desbloquea casas", () => {
  assert.deepEqual(parseProgress(null, ["casa-cero"]), { version: 1, unlockedHouseIds: [] });
});

test("desbloquear es idempotente", () => {
  const first = unlockHouse({ version: 1, unlockedHouseIds: [] }, "casa-cero");
  const second = unlockHouse(first.progress, "casa-cero");
  assert.equal(first.changed, true);
  assert.equal(second.changed, false);
  assert.deepEqual(second.progress.unlockedHouseIds, ["casa-cero"]);
});

test("el guardado sobrevive a una nueva carga", () => {
  const storage = memoryStorage();
  const unlocked = unlockHouse({ version: 1, unlockedHouseIds: [] }, "casa-cero");
  assert.equal(saveProgress(storage, unlocked.progress), true);
  assert.deepEqual(loadProgress(storage, ["casa-cero"]), unlocked.progress);
  assert.ok(storage.values.has(PROGRESS_KEY));
});

test("se descartan datos corruptos e ids desconocidos", () => {
  assert.deepEqual(parseProgress("{bad json", ["casa-cero"]).unlockedHouseIds, []);
  const parsed = parseProgress(
    JSON.stringify({ version: 1, unlockedHouseIds: ["casa-cero", "otra", "casa-cero", 4] }),
    ["casa-cero"],
  );
  assert.deepEqual(parsed.unlockedHouseIds, ["casa-cero"]);
});

test("borrar progreso elimina la colección guardada", () => {
  const storage = memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 1, unlockedHouseIds: ["casa-cero"] }) });
  clearProgress(storage);
  assert.deepEqual(loadProgress(storage, ["casa-cero"]).unlockedHouseIds, []);
});
