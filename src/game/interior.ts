import type { House, ReactiveLevels } from "../types.ts";
import { drawPlayer } from "../art/sprites.ts";
import type { PlayerState, Particle } from "./world.ts";

export const INTERIOR_DOOR = { x: 240, y: 226 };
export const INTERIOR_BOUNDS = { left: 74, right: 406, top: 72, bottom: 232 };

export function canOccupyInterior(player: { x: number; y: number }): boolean {
  return player.x > INTERIOR_BOUNDS.left && player.x < INTERIOR_BOUNDS.right && player.y > INTERIOR_BOUNDS.top && player.y < INTERIOR_BOUNDS.bottom;
}

export function renderInterior(context: CanvasRenderingContext2D, house: House, player: PlayerState, time: number, levels: ReactiveLevels, particles: Particle[]): void {
  const width = context.canvas.width;
  const height = context.canvas.height;
  context.fillStyle = "#211b2d";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#4b3040";
  context.fillRect(58, 30, 364, 214);
  context.fillStyle = "#9a5c4c";
  context.fillRect(66, 70, 348, 164);
  for (let y = 76; y < 234; y += 16) {
    context.fillStyle = y % 32 === 0 ? "#a96650" : "#9e5e4b";
    context.fillRect(66, y, 348, 2);
  }
  context.fillStyle = "#3b2938";
  context.fillRect(58, 30, 364, 42);
  context.fillStyle = "#6e4148";
  context.fillRect(66, 64, 348, 8);
  const sky = context.createLinearGradient(0, 38, 0, 82);
  sky.addColorStop(0, levels.treble > 0.25 ? "#63406d" : "#34304f");
  sky.addColorStop(1, levels.treble > 0.25 ? "#f49a62" : "#c66b5d");
  context.fillStyle = sky;
  context.fillRect(292, 39, 82, 37);
  context.fillStyle = "#f7d58a";
  context.beginPath();
  context.arc(344, 60, 10 + levels.treble * 4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#2d2333";
  context.fillRect(289, 36, 4, 43);
  context.fillRect(373, 36, 4, 43);
  context.fillRect(289, 75, 88, 4);
  context.fillStyle = "#2b2232";
  context.fillRect(91, 40, 78, 34);
  context.fillStyle = house.color;
  context.fillRect(95, 44, 70, 26);
  context.fillStyle = "#f7c76d";
  context.beginPath();
  context.arc(145, 54, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#4b3040";
  context.beginPath();
  context.moveTo(95, 70);
  context.lineTo(120, 52);
  context.lineTo(143, 70);
  context.lineTo(165, 55);
  context.lineTo(165, 70);
  context.closePath();
  context.fill();
  const rugPulse = 1 + levels.bass * 0.08;
  context.save();
  context.translate(240, 164);
  context.scale(rugPulse, rugPulse);
  context.fillStyle = "#5b3546";
  context.fillRect(-70, -28, 140, 56);
  context.fillStyle = "#c56b52";
  context.fillRect(-64, -22, 128, 44);
  context.fillStyle = "#e7a05e";
  for (let x = -54; x < 60; x += 18) {
    context.fillRect(x, -18, 8, 2);
    context.fillRect(x, 16, 8, 2);
  }
  context.restore();
  context.fillStyle = "#3a2937";
  context.fillRect(278, 134, 78, 9);
  context.fillRect(284, 143, 5, 28);
  context.fillRect(345, 143, 5, 28);
  context.fillStyle = "#1f1c29";
  context.fillRect(293, 119, 48, 15);
  context.fillStyle = "#b75c4d";
  context.beginPath();
  context.arc(317, 126, 12 + levels.mid * 2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#f4cf7d";
  context.beginPath();
  context.arc(317, 126, 3, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#f4cf7d";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(317, 126);
  context.lineTo(317 + Math.cos(time * 3) * 10, 126 + Math.sin(time * 3) * 10);
  context.stroke();
  context.fillStyle = "#e8c47e";
  context.fillRect(112, 133, 44, 32);
  context.fillStyle = "#6d4650";
  for (let line = 0; line < 4; line += 1) {
    context.fillRect(118, 140 + line * 5, 30 - line * 3, 1);
  }
  for (const particle of particles) {
    context.fillStyle = `rgba(255, 225, 155, ${Math.max(0, particle.life / particle.maxLife) * 0.7})`;
    context.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  drawPlayer(context, player.x, player.y, player.direction, player.walking, time);
  context.fillStyle = "#2b2231";
  context.fillRect(218, 224, 44, 8);
  context.fillStyle = house.color;
  context.fillRect(224, 226, 32, 3);
  context.fillStyle = "#f7d78d";
  context.font = "8px monospace";
  context.textAlign = "center";
  context.fillText("PULSA E JUNTO A LA PUERTA PARA SALIR", 240, 253);
}
