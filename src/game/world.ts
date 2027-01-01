import type { House, HousesFile, ReactiveLevels, WorldSize } from "../types.ts";
import { clamp, distance, intersects, seededRandom } from "./math.ts";
import type { Point, Rect } from "./math.ts";
import { drawCactus, drawHouse, drawPlayer, drawPole, drawRock } from "../art/sprites.ts";
import type { Direction } from "../art/sprites.ts";

export interface PlayerState extends Point {
  direction: Direction;
  walking: boolean;
}

interface Decor {
  kind: "cactus" | "pole" | "rock";
  x: number;
  y: number;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export function startingPosition(data: HousesFile): Point {
  const first = data.houses[0];
  return {
    x: first.posicion.x,
    y: clamp(first.posicion.y + 120, 16, data.mundo.alto - 16),
  };
}

export function houseRect(house: House): Rect {
  return { x: house.posicion.x - 56, y: house.posicion.y - 48, width: 112, height: 96 };
}

export function houseDoor(house: House): Point {
  return { x: house.posicion.x, y: house.posicion.y + 49 };
}

export function nearbyHouse(player: Point, houses: House[], radius = 42): House | null {
  let closest: House | null = null;
  let closestDistance = radius;
  for (const house of houses) {
    const currentDistance = distance(player, houseDoor(house));
    if (currentDistance <= closestDistance) {
      closest = house;
      closestDistance = currentDistance;
    }
  }
  return closest;
}

export function cameraFor(player: Point, viewWidth: number, viewHeight: number, world: WorldSize): Point {
  return {
    x: clamp(player.x - viewWidth / 2, 0, Math.max(0, world.ancho - viewWidth)),
    y: clamp(player.y - viewHeight / 2, 0, Math.max(0, world.alto - viewHeight)),
  };
}

export function canOccupy(player: Point, houses: House[], world: WorldSize): boolean {
  const body: Rect = { x: player.x - 6, y: player.y - 7, width: 12, height: 15 };
  if (body.x < 8 || body.y < 8 || body.x + body.width > world.ancho - 8 || body.y + body.height > world.alto - 8) {
    return false;
  }
  return !houses.some((house) => intersects(body, houseRect(house)));
}

export class WorldRenderer {
  private readonly decor: Decor[] = [];
  private readonly data: HousesFile;

  constructor(data: HousesFile) {
    this.data = data;
    const random = seededRandom(909);
    for (let index = 0; index < 85; index += 1) {
      const x = 40 + random() * (data.mundo.ancho - 80);
      const y = 60 + random() * (data.mundo.alto - 100);
      const nearRoad = (y > 735 && y < 875) || data.houses.some((house) => Math.abs(x - house.posicion.x) < 80 && y > house.posicion.y);
      const nearHouse = data.houses.some((house) => Math.abs(x - house.posicion.x) < 110 && Math.abs(y - house.posicion.y) < 110);
      if (nearRoad || nearHouse) {
        continue;
      }
      const roll = random();
      this.decor.push({
        kind: roll < 0.52 ? "cactus" : roll < 0.78 ? "rock" : "pole",
        x,
        y,
        scale: 0.65 + random() * 0.75,
      });
    }
  }

  render(context: CanvasRenderingContext2D, player: PlayerState, camera: Point, time: number, levels: ReactiveLevels, particles: Particle[]): void {
    const viewWidth = context.canvas.width;
    const viewHeight = context.canvas.height;
    context.fillStyle = "#b66d52";
    context.fillRect(0, 0, viewWidth, viewHeight);
    context.save();
    context.translate(-Math.round(camera.x), -Math.round(camera.y));
    this.drawGround(context, camera, viewWidth, viewHeight, levels, time);
    this.drawRoads(context);
    for (const item of this.decor) {
      if (item.x < camera.x - 80 || item.x > camera.x + viewWidth + 80 || item.y < camera.y - 80 || item.y > camera.y + viewHeight + 80) {
        continue;
      }
      if (item.kind === "cactus") {
        drawCactus(context, item.x, item.y, item.scale);
      } else if (item.kind === "pole") {
        drawPole(context, item.x, item.y);
      } else {
        drawRock(context, item.x, item.y, item.scale);
      }
    }
    const orderedHouses = [...this.data.houses].sort((a, b) => a.posicion.y - b.posicion.y);
    for (const house of orderedHouses) {
      drawHouse(context, house, time, levels);
    }
    this.drawParticles(context, particles);
    drawPlayer(context, player.x, player.y, player.direction, player.walking, time);
    context.restore();
    this.drawAtmosphere(context, levels, time);
  }

  private drawGround(context: CanvasRenderingContext2D, camera: Point, width: number, height: number, levels: ReactiveLevels, time: number): void {
    const tile = 32;
    const startX = Math.floor(camera.x / tile) * tile;
    const startY = Math.floor(camera.y / tile) * tile;
    for (let x = startX; x < camera.x + width + tile; x += tile) {
      for (let y = startY; y < camera.y + height + tile; y += tile) {
        const variation = ((x * 13 + y * 7) % 5 + 5) % 5;
        const pulse = this.data.houses.reduce((strongest, house) => {
          const strength = Math.max(0, 1 - distance({ x: x + 16, y: y + 16 }, house.posicion) / 500);
          return Math.max(strongest, strength);
        }, 0) * levels.bass;
        context.fillStyle = variation % 2 === 0 ? "#b96f54" : "#b3684f";
        context.fillRect(x, y, tile, tile);
        if (pulse > 0.02) {
          context.fillStyle = `rgba(245, 174, 94, ${pulse * 0.18})`;
          context.fillRect(x, y, tile, tile);
        }
        context.fillStyle = "rgba(91, 52, 55, 0.16)";
        if (variation === 1) {
          context.fillRect(x + 7, y + 19, 2, 5);
          context.fillRect(x + 11, y + 16, 2, 4);
        } else if (variation === 3) {
          context.fillRect(x + 23, y + 8, 4, 2);
        }
      }
    }
    context.strokeStyle = `rgba(255, 193, 108, ${0.04 + levels.bass * 0.1})`;
    context.lineWidth = 2;
    for (const house of this.data.houses) {
      context.beginPath();
      context.arc(house.posicion.x, house.posicion.y, 90 + Math.sin(time * 2) * 5 + levels.bass * 22, 0, Math.PI * 2);
      context.stroke();
    }
  }

  private drawRoads(context: CanvasRenderingContext2D): void {
    context.fillStyle = "#594353";
    context.fillRect(0, 760, this.data.mundo.ancho, 104);
    for (const house of this.data.houses) {
      context.fillRect(house.posicion.x - 48, house.posicion.y + 48, 96, Math.max(0, 864 - house.posicion.y - 48));
    }
    context.fillStyle = "#6c4c56";
    context.fillRect(0, 770, this.data.mundo.ancho, 84);
    for (const house of this.data.houses) {
      context.fillRect(house.posicion.x - 38, house.posicion.y + 48, 76, Math.max(0, 864 - house.posicion.y - 48));
    }
    context.fillStyle = "#d99a62";
    for (let x = 20; x < this.data.mundo.ancho; x += 64) {
      context.fillRect(x, 808, 30, 3);
    }
    for (const house of this.data.houses) {
      for (let y = house.posicion.y + 70; y < 850; y += 52) {
        context.fillRect(house.posicion.x - 2, y, 3, 24);
      }
    }
    context.fillStyle = "rgba(255, 190, 110, 0.22)";
    context.fillRect(0, 760, this.data.mundo.ancho, 3);
    for (const house of this.data.houses) {
      context.fillRect(house.posicion.x - 48, house.posicion.y + 48, 3, Math.max(0, 864 - house.posicion.y - 48));
    }
  }

  private drawParticles(context: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const particle of particles) {
      context.fillStyle = `rgba(255, 222, 153, ${Math.max(0, particle.life / particle.maxLife) * 0.65})`;
      context.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
  }

  private drawAtmosphere(context: CanvasRenderingContext2D, levels: ReactiveLevels, time: number): void {
    const gradient = context.createLinearGradient(0, 0, 0, context.canvas.height);
    gradient.addColorStop(0, `rgba(64, 42, 85, ${0.2 + levels.treble * 0.12})`);
    gradient.addColorStop(0.55, "rgba(239, 129, 85, 0.02)");
    gradient.addColorStop(1, `rgba(255, 183, 92, ${0.08 + levels.mid * 0.05})`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.fillStyle = `rgba(255, 215, 143, ${0.025 + Math.sin(time * 0.7) * 0.01})`;
    context.fillRect(0, 0, context.canvas.width, 3);
  }
}
