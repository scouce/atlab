import type { House, ReactiveLevels } from "../types.ts";

export type Direction = "up" | "down" | "left" | "right";

export function drawPlayer(context: CanvasRenderingContext2D, x: number, y: number, direction: Direction, walking: boolean, time: number): void {
  const frame = walking ? Math.floor(time * 8) % 2 : 0;
  const bob = frame === 1 ? -1 : 0;
  context.save();
  context.translate(Math.round(x), Math.round(y + bob));
  context.fillStyle = "rgba(35, 24, 38, 0.28)";
  context.fillRect(-7, 8, 14, 4);
  context.fillStyle = "#392b3d";
  context.fillRect(-5, 3, 4, 7 + frame);
  context.fillRect(1, 3, 4, 8 - frame);
  context.fillStyle = "#e9b44c";
  context.fillRect(-6, -5, 12, 10);
  context.fillStyle = "#f4d8a0";
  context.fillRect(-4, -12, 8, 7);
  context.fillStyle = "#5b3540";
  context.fillRect(-5, -14, 10, 4);
  context.fillRect(-6, -11, 2, 5);
  context.fillStyle = "#2d2538";
  if (direction === "left") {
    context.fillRect(-5, -9, 2, 2);
  } else if (direction === "right") {
    context.fillRect(3, -9, 2, 2);
  } else if (direction === "down") {
    context.fillRect(-3, -9, 2, 2);
    context.fillRect(2, -9, 2, 2);
  }
  context.fillStyle = "#c65d4b";
  context.fillRect(direction === "left" ? 5 : -7, -3, 3, 8);
  context.restore();
}

export function drawHouse(context: CanvasRenderingContext2D, house: House, time: number, levels: ReactiveLevels): void {
  const x = Math.round(house.posicion.x);
  const y = Math.round(house.posicion.y);
  const pulse = 1 + levels.bass * 0.08;
  context.save();
  context.translate(x, y);
  context.fillStyle = "rgba(42, 25, 38, 0.25)";
  context.beginPath();
  context.ellipse(0, 43, 66, 14, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#6f3e3d";
  context.fillRect(-52, -22, 104, 65);
  context.fillStyle = "#a64f42";
  context.fillRect(-46, -18, 92, 57);
  context.fillStyle = "#492f3d";
  context.beginPath();
  context.moveTo(-64, -20);
  context.lineTo(0, -62);
  context.lineTo(64, -20);
  context.closePath();
  context.fill();
  context.fillStyle = "#d66b4d";
  context.beginPath();
  context.moveTo(-56, -22);
  context.lineTo(0, -56);
  context.lineTo(56, -22);
  context.closePath();
  context.fill();
  context.fillStyle = "#f6c86b";
  context.fillRect(-35, -3, 18, 17);
  context.fillRect(17, -3, 18, 17);
  context.fillStyle = "#fff0b0";
  context.fillRect(-32, 0, 12, 11);
  context.fillRect(20, 0, 12, 11);
  context.fillStyle = "#3b2937";
  context.fillRect(-10, 10, 20, 33);
  context.fillStyle = house.color;
  context.fillRect(-7, 14, 14, 29);
  context.fillStyle = "#f9d77e";
  context.beginPath();
  context.arc(5, 29, 2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#3d2b38";
  context.fillRect(-58, 43, 116, 5);
  context.fillStyle = `rgba(255, 190, 94, ${0.1 + levels.mid * 0.16})`;
  context.beginPath();
  context.arc(0, 26, 34 * pulse + Math.sin(time * 2) * 2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#2d2333";
  context.fillRect(-58, 58, 116, 16);
  context.fillStyle = "#ffe8b0";
  context.font = "8px monospace";
  context.textAlign = "center";
  context.fillText(house.nombreTrack.toUpperCase(), 0, 69);
  context.restore();
}

export function drawCactus(context: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(scale, scale);
  context.fillStyle = "rgba(45, 32, 43, 0.2)";
  context.fillRect(-9, 7, 20, 4);
  context.fillStyle = "#496548";
  context.fillRect(-3, -25, 7, 34);
  context.fillRect(-10, -14, 8, 5);
  context.fillRect(-10, -14, 4, 12);
  context.fillRect(4, -19, 8, 5);
  context.fillRect(8, -19, 4, 12);
  context.fillStyle = "#78906a";
  context.fillRect(-2, -24, 2, 29);
  context.restore();
}

export function drawPole(context: CanvasRenderingContext2D, x: number, y: number): void {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.fillStyle = "#4a3540";
  context.fillRect(-2, -38, 4, 43);
  context.fillRect(-10, -34, 20, 3);
  context.fillStyle = "#d49a62";
  context.fillRect(-8, -37, 3, 4);
  context.fillRect(5, -37, 3, 4);
  context.strokeStyle = "rgba(55, 38, 48, 0.65)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-7, -35);
  context.quadraticCurveTo(22, -25, 54, -35);
  context.moveTo(7, -35);
  context.quadraticCurveTo(35, -23, 70, -32);
  context.stroke();
  context.restore();
}

export function drawRock(context: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(scale, scale);
  context.fillStyle = "#76515a";
  context.beginPath();
  context.moveTo(-10, 4);
  context.lineTo(-6, -5);
  context.lineTo(2, -8);
  context.lineTo(10, 1);
  context.lineTo(7, 6);
  context.closePath();
  context.fill();
  context.fillStyle = "#a66b62";
  context.fillRect(-5, -4, 7, 3);
  context.restore();
}
