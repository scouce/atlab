import type { House } from "../types.ts";
import { resolveAssetUrl } from "../data/houses.ts";
import { seededRandom } from "../game/math.ts";

export async function renderArtwork(canvas: HTMLCanvasElement, house: House): Promise<void> {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D no disponible para artwork");
  }
  if (house.artwork.tipo === "imagen") {
    const image = new Image();
    image.src = resolveAssetUrl(house.artwork.url);
    await image.decode();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return;
  }
  drawGenerativeArtwork(context, canvas.width, canvas.height, house);
}

function drawGenerativeArtwork(context: CanvasRenderingContext2D, width: number, height: number, house: House): void {
  const random = seededRandom(house.artwork.tipo === "generativo" ? house.artwork.semilla : 1);
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#29233d");
  gradient.addColorStop(0.45, "#9e4f5d");
  gradient.addColorStop(0.78, "#ed8b5c");
  gradient.addColorStop(1, "#f6c86b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  const sunX = width * (0.25 + random() * 0.5);
  const sunY = height * 0.43;
  const sunRadius = width * 0.13;
  context.fillStyle = "#ffe6a3";
  context.beginPath();
  context.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#6e3e52";
  context.beginPath();
  context.moveTo(0, height * 0.68);
  for (let x = 0; x <= width; x += width / 12) {
    context.lineTo(x, height * (0.52 + random() * 0.17));
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();
  context.fillStyle = "#3b2b40";
  context.beginPath();
  context.moveTo(0, height * 0.8);
  for (let x = 0; x <= width; x += width / 9) {
    context.lineTo(x, height * (0.68 + random() * 0.12));
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();
  context.fillStyle = "#241f31";
  context.fillRect(width * 0.42, height * 0.57, width * 0.22, height * 0.2);
  context.beginPath();
  context.moveTo(width * 0.37, height * 0.59);
  context.lineTo(width * 0.53, height * 0.43);
  context.lineTo(width * 0.69, height * 0.59);
  context.closePath();
  context.fill();
  context.fillStyle = house.color;
  context.fillRect(width * 0.5, height * 0.66, width * 0.06, height * 0.11);
  context.fillStyle = "#ffd77e";
  context.fillRect(width * 0.45, height * 0.63, width * 0.035, height * 0.035);
  context.fillRect(width * 0.59, height * 0.63, width * 0.035, height * 0.035);
  context.strokeStyle = "#d98a5f";
  context.lineWidth = Math.max(2, width * 0.008);
  context.beginPath();
  context.moveTo(width * 0.52, height);
  context.quadraticCurveTo(width * 0.42, height * 0.83, width * 0.55, height * 0.75);
  context.stroke();
  for (let index = 0; index < width * 0.7; index += 1) {
    const x = random() * width;
    const y = random() * height;
    context.fillStyle = random() > 0.5 ? "rgba(255,239,196,0.12)" : "rgba(31,24,43,0.12)";
    context.fillRect(x, y, 2, 2);
  }
  context.fillStyle = "rgba(255,244,218,0.75)";
  context.font = `${Math.max(10, width * 0.025)}px monospace`;
  context.textAlign = "left";
  context.fillText("MAI ATMO · DEMO", width * 0.04, height * 0.95);
}
