import "./style.css";
import { AudioEngine } from "./audio/AudioEngine.ts";
import { renderArtwork } from "./art/artwork.ts";
import { loadHouses } from "./data/houses.ts";
import { Game } from "./game/Game.ts";
import { clearProgress, loadProgress, saveProgress, unlockHouse } from "./game/progress.ts";
import type { Progress, ProgressStorage } from "./game/progress.ts";
import type { House, HousesFile, ReactiveLevels, SceneName } from "./types.ts";

const app = document.querySelector<HTMLElement>("#app");
if (!app) {
  throw new Error("No se encontró el contenedor principal");
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) {
    throw new Error(`Falta el elemento #${id}`);
  }
  return found as T;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

const canvas = element<HTMLCanvasElement>("game-canvas");
const startScreen = element<HTMLElement>("start-screen");
const startButton = element<HTMLButtonElement>("start-button");
const hud = element<HTMLElement>("hud");
const fftPanel = element<HTMLElement>("fft-panel");
const prompt = element<HTMLElement>("prompt");
const toast = element<HTMLElement>("toast");
const modal = element<HTMLElement>("modal");
const modalContent = element<HTMLElement>("modal-content");
const mobileControls = element<HTMLElement>("mobile-controls");
const actionButton = element<HTMLButtonElement>("action-button");
const loadingScreen = element<HTMLElement>("loading-screen");
const loadingMessage = element<HTMLElement>("loading-message");
const collectionCount = element<HTMLElement>("collection-count");
const muteButton = element<HTMLButtonElement>("mute-button");
const sceneLabel = element<HTMLElement>("scene-label");
const trackLabel = element<HTMLElement>("track-label");

let data: HousesFile;
let game: Game;
let audio: AudioEngine;
let progress: Progress;
let selectedHouseId: string | null = null;
let modalOpen = false;
let toastTimer: number | null = null;
let started = false;

const storage: ProgressStorage = (() => {
  try {
    return window.localStorage;
  } catch {
    const values = new Map<string, string>();
    return {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => { values.set(key, value); },
      removeItem: (key) => { values.delete(key); },
    };
  }
})();

function showToast(message: string, duration = 3600): void {
  toast.textContent = message;
  toast.classList.remove("is-hidden");
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => toast.classList.add("is-hidden"), duration);
}

function updateCollectionCount(): void {
  collectionCount.textContent = `${progress.unlockedHouseIds.length}/${data.houses.length}`;
}

function setModal(open: boolean): void {
  modalOpen = open;
  modal.classList.toggle("is-hidden", !open);
  game?.setPaused(open);
  if (!open) {
    modalContent.replaceChildren();
  }
}

function demoLabel(house: House): string {
  const demo = house.audio.demo || house.artwork.demo || house.letra.demo || house.bonus.demo;
  return demo ? '<span class="demo-label">DEMO · MATERIAL PROVISIONAL</span>' : "";
}

function bonusMarkup(house: House): string {
  const complete = data.houses.every((item) => progress.unlockedHouseIds.includes(item.id));
  if (!complete) {
    return '<div class="bonus-box"><strong>BONUS BLOQUEADO</strong>Completa todas las casas para abrir el material extra del álbum.</div>';
  }
  if (house.bonus.tipo === "enlace") {
    const url = escapeHtml(house.bonus.url);
    return `<div class="bonus-box"><strong>${escapeHtml(house.bonus.titulo)}</strong><a href="${url}" target="_blank" rel="noreferrer">Abrir material extra ↗</a></div>`;
  }
  return `<div class="bonus-box"><strong>${escapeHtml(house.bonus.titulo)}</strong>${escapeHtml(house.bonus.contenido)}</div>`;
}

function selectHouse(houseId: string): void {
  selectedHouseId = houseId;
  renderCollection();
}

function renderCollection(): void {
  const selected = data.houses.find((house) => house.id === selectedHouseId) ?? data.houses[0];
  selectedHouseId = selected.id;
  const unlocked = progress.unlockedHouseIds.includes(selected.id);
  const tabs = data.houses.map((house, index) => {
    const isUnlocked = progress.unlockedHouseIds.includes(house.id);
    return `<button type="button" class="house-tab ${house.id === selected.id ? "is-selected" : ""} ${isUnlocked ? "" : "is-locked"}" data-house-id="${escapeHtml(house.id)}"><small>CASA ${String(index + 1).padStart(2, "0")} · ${isUnlocked ? "ABIERTA" : "CERRADA"}</small><span>${isUnlocked ? escapeHtml(house.nombreTrack) : "Memoria por descubrir"}</span></button>`;
  }).join("");
  const detail = unlocked
    ? `${demoLabel(selected)}<div class="artwork-frame"><canvas id="collection-artwork" width="512" height="512" aria-label="Artwork de ${escapeHtml(selected.nombreTrack)}"></canvas></div><p class="eyebrow">ARTWORK + LETRA · MEMORIA DESBLOQUEADA</p><div class="lyric">${selected.letra.lineas.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>${bonusMarkup(selected)}`
    : '<div class="locked-detail"><strong>MEMORIA CERRADA</strong><br />Entra en esta casa para desbloquear su artwork y su letra. El nombre del track ya está visible en el mapa.</div>';
  modalContent.innerHTML = `<div class="modal-inner"><p class="eyebrow">MEMORIAS DEL VIAJE</p><h2 id="modal-title">Colección</h2><p class="modal-intro">Cada casa guarda una canción. Lo que desbloqueas se queda en este navegador.</p><div class="collection-layout"><div class="collection-list">${tabs}</div><div class="memory-detail"><h2>${unlocked ? escapeHtml(selected.nombreTrack) : "Casa sin abrir"}</h2>${detail}</div></div><div class="collection-footer"><span>${progress.unlockedHouseIds.length} de ${data.houses.length} memorias recuperadas</span><button type="button" class="danger-button" id="reset-progress">Reiniciar progreso</button></div></div>`;
  modalContent.querySelectorAll<HTMLButtonElement>("[data-house-id]").forEach((button) => {
    button.addEventListener("click", () => selectHouse(button.dataset.houseId ?? selected.id));
  });
  document.getElementById("reset-progress")?.addEventListener("click", () => {
    if (window.confirm("¿Borrar las memorias desbloqueadas en este navegador?")) {
      clearProgress(storage);
      progress = loadProgress(storage, data.houses.map((house) => house.id));
      updateCollectionCount();
      renderCollection();
      showToast("Progreso reiniciado");
    }
  });
  const artwork = document.getElementById("collection-artwork");
  if (artwork instanceof HTMLCanvasElement && unlocked) {
    void renderArtwork(artwork, selected).catch(() => showToast("No se pudo cargar el artwork"));
  }
}

function openCollection(houseId?: string): void {
  selectedHouseId = houseId ?? selectedHouseId ?? data.houses[0].id;
  renderCollection();
  setModal(true);
}

function openCredits(): void {
  modalContent.innerHTML = `<div class="modal-inner"><p class="eyebrow">MAI ATMO · CASA CERO</p><h2 id="modal-title">Créditos</h2><div class="credits-box"><p><strong>Dirección de prototipo:</strong> equipo MAI ATMO.</p><p><strong>Código y sprites placeholder:</strong> generados por código con TypeScript y Canvas 2D.</p><p><strong>Audio:</strong> Web Audio API nativa. Track y viento procedural marcados como DEMO.</p><p><strong>Material real:</strong> pendiente de entrega por dirección. El contrato de sustitución está en <code>docs/ASSETS.md</code>.</p><p>Sin motor de juego, sin librerías de audio y sin assets de pago.</p></div></div>`;
  setModal(true);
}

function updateScene(scene: SceneName, house: House | null): void {
  document.body.dataset.scene = scene;
  if (scene === "interior" && house) {
    const houseNumber = data.houses.findIndex((item) => item.id === house.id) + 1;
    sceneLabel.textContent = `CASA ${String(houseNumber).padStart(2, "0")} · ${house.id.toUpperCase()}`;
    trackLabel.textContent = house.nombreTrack;
    fftPanel.classList.remove("is-hidden");
  } else {
    sceneLabel.textContent = "CARRETERA · CASA CERO";
    trackLabel.textContent = data.houses[0]?.nombreTrack ?? "MAI ATMO";
    fftPanel.classList.add("is-hidden");
  }
}

function updateLevels(levels: ReactiveLevels): void {
  element<HTMLElement>("fft-bass").style.width = `${Math.round(levels.bass * 100)}%`;
  element<HTMLElement>("fft-mid").style.width = `${Math.round(levels.mid * 100)}%`;
  element<HTMLElement>("fft-treble").style.width = `${Math.round(levels.treble * 100)}%`;
}

function bindHold(button: HTMLButtonElement, code: string): void {
  const release = () => game?.setKey(code, false);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    game?.setKey(code, true);
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

async function startJourney(): Promise<void> {
  startButton.disabled = true;
  try {
    await audio.unlock();
    audio.setOutside();
    started = true;
    startScreen.classList.add("is-hidden");
    hud.classList.remove("is-hidden");
    prompt.classList.remove("is-hidden");
    mobileControls.classList.remove("is-hidden");
    game.start();
    showToast("Sigue la carretera hasta la casa · pulsa E junto a la puerta", 4800);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "No se pudo iniciar el audio", 6000);
    startButton.disabled = false;
  }
}

async function bootstrap(): Promise<void> {
  try {
    data = await loadHouses();
    audio = new AudioEngine();
    progress = loadProgress(storage, data.houses.map((house) => house.id));
    updateCollectionCount();
    game = new Game(canvas, data, audio, {
      onPrompt: (text, active) => {
        prompt.textContent = text;
        prompt.classList.toggle("is-active", active);
        actionButton.disabled = !active;
        actionButton.textContent = text.startsWith("E · Salir") ? "↑" : "E";
      },
      onScene: updateScene,
      onEnterHouse: (house) => {
        const result = unlockHouse(progress, house.id);
        progress = result.progress;
        if (result.changed) {
          const saved = saveProgress(storage, progress);
          updateCollectionCount();
          showToast(`Memoria desbloqueada · ${house.nombreTrack}${saved ? " · pulsa C" : " · no se pudo guardar"}`, 5200);
        }
      },
      onExitHouse: () => showToast("La carretera vuelve a sonar · ambiente exterior", 2600),
      onLevels: updateLevels,
      onError: (message) => showToast(message, 6000),
    });
    startButton.addEventListener("click", () => void startJourney());
    element<HTMLButtonElement>("collection-button").addEventListener("click", () => openCollection());
    element<HTMLButtonElement>("start-collection-button").addEventListener("click", () => openCollection());
    element<HTMLButtonElement>("credits-button").addEventListener("click", openCredits);
    element<HTMLButtonElement>("modal-close").addEventListener("click", () => setModal(false));
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        setModal(false);
      }
    });
    muteButton.addEventListener("click", () => {
      const muted = audio.toggleMute();
      muteButton.textContent = muted ? "Sonido · off" : "Sonido · on";
    });
    actionButton.addEventListener("click", () => game.interact());
    document.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((button) => bindHold(button, button.dataset.key ?? ""));
    window.addEventListener("keydown", (event) => {
      if (event.code === "KeyC" && started && !event.repeat) {
        event.preventDefault();
        if (modalOpen) {
          setModal(false);
        } else {
          openCollection(game.getCurrentHouse()?.id);
        }
      }
      if (event.code === "KeyM" && started && !event.repeat) {
        const muted = audio.toggleMute();
        muteButton.textContent = muted ? "Sonido · off" : "Sonido · on";
      }
      if (event.code === "Escape" && modalOpen) {
        setModal(false);
      }
    });
    loadingScreen.classList.add("is-hidden");
    canvas.dataset.ready = "true";
  } catch (error) {
    loadingMessage.className = "error-message";
    loadingMessage.textContent = error instanceof Error ? error.message : "No se pudo cargar MAI ATMO";
  }
}

void bootstrap();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(new URL("sw.js", document.baseURI).href).catch(() => undefined);
  });
}
