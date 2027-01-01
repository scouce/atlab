import type { AudioAsset, ArtworkAsset, BonusAsset, House, HousesFile } from "../types.ts";

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${path} debe ser un objeto`);
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${path} debe ser un texto no vacío`);
  }
  return value;
}

function numberValue(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${path} debe ser un número finito`);
  }
  return value;
}

function booleanValue(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`${path} debe ser booleano`);
  }
  return value;
}

function parseAudio(value: unknown, path: string): AudioAsset {
  const audio = record(value, path);
  const demo = booleanValue(audio.demo, `${path}.demo`);
  if (audio.tipo === "archivo") {
    return { tipo: "archivo", url: text(audio.url, `${path}.url`), demo };
  }
  if (audio.tipo === "procedural") {
    if (!Array.isArray(audio.scale) || audio.scale.length === 0) {
      throw new Error(`${path}.scale debe contener intervalos`);
    }
    return {
      tipo: "procedural",
      semilla: numberValue(audio.semilla, `${path}.semilla`),
      bpm: numberValue(audio.bpm, `${path}.bpm`),
      root: numberValue(audio.root, `${path}.root`),
      scale: audio.scale.map((note, index) => numberValue(note, `${path}.scale[${index}]`)),
      demo,
    };
  }
  throw new Error(`${path}.tipo no está soportado`);
}

function parseArtwork(value: unknown, path: string): ArtworkAsset {
  const artwork = record(value, path);
  const demo = booleanValue(artwork.demo, `${path}.demo`);
  if (artwork.tipo === "imagen") {
    return { tipo: "imagen", url: text(artwork.url, `${path}.url`), demo };
  }
  if (artwork.tipo === "generativo") {
    return {
      tipo: "generativo",
      semilla: numberValue(artwork.semilla, `${path}.semilla`),
      demo,
    };
  }
  throw new Error(`${path}.tipo no está soportado`);
}

function parseBonus(value: unknown, path: string): BonusAsset {
  const bonus = record(value, path);
  const demo = booleanValue(bonus.demo, `${path}.demo`);
  const titulo = text(bonus.titulo, `${path}.titulo`);
  if (bonus.tipo === "enlace") {
    return { tipo: "enlace", titulo, url: text(bonus.url, `${path}.url`), demo };
  }
  if (bonus.tipo === "texto") {
    return {
      tipo: "texto",
      titulo,
      contenido: text(bonus.contenido, `${path}.contenido`),
      demo,
    };
  }
  throw new Error(`${path}.tipo no está soportado`);
}

function parseHouse(value: unknown, index: number): House {
  const path = `houses[${index}]`;
  const house = record(value, path);
  const color = text(house.color, `${path}.color`);
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new Error(`${path}.color debe usar formato #RRGGBB`);
  }
  const lyric = record(house.letra, `${path}.letra`);
  if (!Array.isArray(lyric.lineas) || lyric.lineas.length === 0) {
    throw new Error(`${path}.letra.lineas debe contener al menos una línea`);
  }
  const position = record(house.posicion, `${path}.posicion`);
  return {
    id: text(house.id, `${path}.id`),
    nombreTrack: text(house.nombreTrack, `${path}.nombreTrack`),
    posicion: {
      x: numberValue(position.x, `${path}.posicion.x`),
      y: numberValue(position.y, `${path}.posicion.y`),
    },
    audio: parseAudio(house.audio, `${path}.audio`),
    artwork: parseArtwork(house.artwork, `${path}.artwork`),
    letra: {
      lineas: lyric.lineas.map((line, lineIndex) => text(line, `${path}.letra.lineas[${lineIndex}]`)),
      demo: booleanValue(lyric.demo, `${path}.letra.demo`),
    },
    color,
    bonus: parseBonus(house.bonus, `${path}.bonus`),
  };
}

export function parseHouses(value: unknown): HousesFile {
  const data = record(value, "houses.json");
  if (data.version !== 1) {
    throw new Error("houses.json: versión no soportada");
  }
  const world = record(data.mundo, "mundo");
  const mundo = {
    ancho: numberValue(world.ancho, "mundo.ancho"),
    alto: numberValue(world.alto, "mundo.alto"),
  };
  if (mundo.ancho <= 0 || mundo.alto <= 0) {
    throw new Error("Las dimensiones del mundo deben ser positivas");
  }
  if (!Array.isArray(data.houses) || data.houses.length === 0) {
    throw new Error("houses.json debe contener al menos una casa");
  }
  const houses = data.houses.map(parseHouse);
  const ids = new Set<string>();
  for (const house of houses) {
    if (ids.has(house.id)) {
      throw new Error(`Id de casa duplicado: ${house.id}`);
    }
    ids.add(house.id);
    if (
      house.posicion.x < 120 ||
      house.posicion.y < 120 ||
      house.posicion.x > mundo.ancho - 120 ||
      house.posicion.y > mundo.alto - 120
    ) {
      throw new Error(`La casa ${house.id} queda fuera de los márgenes del mundo`);
    }
  }
  return {
    version: 1,
    demo: booleanValue(data.demo, "demo"),
    mundo,
    houses,
  };
}

export async function loadHouses(): Promise<HousesFile> {
  const url = new URL("data/houses.json", document.baseURI);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`No se pudo cargar houses.json (${response.status})`);
  }
  return parseHouses(await response.json());
}

export function resolveAssetUrl(path: string): string {
  return new URL(path, document.baseURI).href;
}
