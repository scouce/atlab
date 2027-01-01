import type { House, HousesFile, ReactiveLevels, SceneName } from "../types.ts";
import type { AudioEngine } from "../audio/AudioEngine.ts";
import { cameraFor, canOccupy, houseDoor, nearbyHouse, startingPosition, WorldRenderer } from "./world.ts";
import type { Particle, PlayerState } from "./world.ts";
import { canOccupyInterior, INTERIOR_DOOR, renderInterior } from "./interior.ts";
import { distance } from "./math.ts";

interface Transition {
  kind: "enter" | "exit";
  house: House;
  elapsed: number;
  duration: number;
  switched: boolean;
}

export interface GameCallbacks {
  onPrompt(text: string, active: boolean): void;
  onScene(scene: SceneName, house: House | null): void;
  onEnterHouse(house: House): void;
  onExitHouse(house: House): void;
  onLevels(levels: ReactiveLevels): void;
  onError(message: string): void;
}

const ZERO_LEVELS: ReactiveLevels = { bass: 0, mid: 0, treble: 0 };

export class Game {
  private readonly context: CanvasRenderingContext2D;
  private readonly world: WorldRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly data: HousesFile;
  private readonly audio: AudioEngine;
  private readonly callbacks: GameCallbacks;
  private readonly keys = new Set<string>();
  private readonly particles: Particle[] = [];
  private scene: SceneName = "title";
  private player: PlayerState;
  private currentHouse: House | null = null;
  private transition: Transition | null = null;
  private paused = false;
  private started = false;
  private time = 0;
  private lastFrame = 0;
  private levelClock = 0;
  private particleClock = 0;
  private lastPrompt = "";
  private lastPromptActive = false;

  constructor(canvas: HTMLCanvasElement, data: HousesFile, audio: AudioEngine, callbacks: GameCallbacks) {
    this.canvas = canvas;
    this.data = data;
    this.audio = audio;
    this.callbacks = callbacks;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D no disponible");
    }
    this.context = context;
    this.context.imageSmoothingEnabled = false;
    this.player = { ...startingPosition(data), direction: "up", walking: false };
    this.world = new WorldRenderer(data);
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  start(): void {
    this.started = true;
    this.scene = "exterior";
    this.paused = false;
    this.player = { ...startingPosition(this.data), direction: "up", walking: false };
    this.currentHouse = null;
    this.callbacks.onScene(this.scene, null);
    this.lastFrame = performance.now();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.player.walking = false;
    }
    this.lastFrame = performance.now();
  }

  setKey(code: string, pressed: boolean): void {
    if (pressed) {
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }

  interact(): void {
    if (!this.started || this.paused || this.transition) {
      return;
    }
    if (this.scene === "exterior") {
      const house = nearbyHouse(this.player, this.data.houses);
      if (house) {
        this.beginTransition("enter", house);
      }
      return;
    }
    if (this.scene === "interior" && this.currentHouse && distance(this.player, INTERIOR_DOOR) <= 34) {
      this.beginTransition("exit", this.currentHouse);
    }
  }

  getScene(): SceneName {
    return this.scene;
  }

  getCurrentHouse(): House | null {
    return this.currentHouse;
  }

  getPlayer(): PlayerState {
    return { ...this.player };
  }

  private beginTransition(kind: "enter" | "exit", house: House): void {
    this.transition = { kind, house, elapsed: 0, duration: 2, switched: false };
    this.keys.clear();
    this.player.walking = false;
    if (kind === "enter") {
      void this.audio.enterHouse(house).catch((error: unknown) => {
        this.callbacks.onError(error instanceof Error ? error.message : "No se pudo iniciar la canción");
      });
    } else {
      this.audio.exitHouse();
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const controlled = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "Space", "KeyE", "Enter"];
    if (controlled.includes(event.code) && this.started) {
      event.preventDefault();
    }
    if (!this.started || this.paused) {
      return;
    }
    this.keys.add(event.code);
    if (!event.repeat && (event.code === "KeyE" || event.code === "Enter" || event.code === "Space")) {
      this.interact();
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.player.walking = false;
  };

  private frame = (now: number): void => {
    const delta = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.time += delta;
    this.update(delta);
    this.render();
    requestAnimationFrame(this.frame);
  };

  private update(delta: number): void {
    if (this.transition) {
      this.updateTransition(delta);
    } else if (!this.paused && this.started) {
      this.updatePlayer(delta);
      this.updateParticles(delta);
    }
    this.levelClock += delta;
    if (this.levelClock >= 0.08) {
      this.levelClock = 0;
      this.callbacks.onLevels(this.audio.getLevels());
    }
    this.updatePrompt();
  }

  private updateTransition(delta: number): void {
    const transition = this.transition;
    if (!transition) {
      return;
    }
    transition.elapsed += delta;
    if (!transition.switched && transition.elapsed >= transition.duration / 2) {
      transition.switched = true;
      if (transition.kind === "enter") {
        this.scene = "interior";
        this.currentHouse = transition.house;
        this.player = { x: INTERIOR_DOOR.x, y: 192, direction: "up", walking: false };
        this.particles.length = 0;
        this.callbacks.onScene(this.scene, this.currentHouse);
        this.callbacks.onEnterHouse(transition.house);
      } else {
        const house = transition.house;
        const door = houseDoor(house);
        this.scene = "exterior";
        this.currentHouse = null;
        this.player = { x: door.x, y: door.y + 30, direction: "down", walking: false };
        this.particles.length = 0;
        this.callbacks.onScene(this.scene, null);
        this.callbacks.onExitHouse(house);
      }
    }
    if (transition.elapsed >= transition.duration) {
      this.transition = null;
    }
  }

  private updatePlayer(delta: number): void {
    let horizontal = 0;
    let vertical = 0;
    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) {
      horizontal -= 1;
    }
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) {
      horizontal += 1;
    }
    if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) {
      vertical -= 1;
    }
    if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) {
      vertical += 1;
    }
    this.player.walking = horizontal !== 0 || vertical !== 0;
    if (!this.player.walking) {
      return;
    }
    const length = Math.hypot(horizontal, vertical) || 1;
    horizontal /= length;
    vertical /= length;
    if (Math.abs(horizontal) > Math.abs(vertical)) {
      this.player.direction = horizontal < 0 ? "left" : "right";
    } else {
      this.player.direction = vertical < 0 ? "up" : "down";
    }
    const speed = this.scene === "interior" ? 78 : 112;
    const nextX = this.player.x + horizontal * speed * delta;
    const nextY = this.player.y + vertical * speed * delta;
    if (this.scene === "exterior") {
      if (canOccupy({ x: nextX, y: this.player.y }, this.data.houses, this.data.mundo)) {
        this.player.x = nextX;
      }
      if (canOccupy({ x: this.player.x, y: nextY }, this.data.houses, this.data.mundo)) {
        this.player.y = nextY;
      }
    } else {
      if (canOccupyInterior({ x: nextX, y: this.player.y })) {
        this.player.x = nextX;
      }
      if (canOccupyInterior({ x: this.player.x, y: nextY })) {
        this.player.y = nextY;
      }
    }
  }

  private updateParticles(delta: number): void {
    const levels = this.audio.getLevels();
    this.particleClock += delta * (2 + levels.mid * 32);
    while (this.particleClock >= 1 && this.particles.length < 90) {
      this.particleClock -= 1;
      const interior = this.scene === "interior";
      this.particles.push({
        x: interior ? 100 + Math.random() * 280 : this.player.x - 240 + Math.random() * 480,
        y: interior ? 90 + Math.random() * 130 : this.player.y - 150 + Math.random() * 300,
        vx: (Math.random() - 0.5) * (4 + levels.mid * 14),
        vy: -3 - Math.random() * (5 + levels.treble * 12),
        life: 1.8 + Math.random() * 2.4,
        maxLife: 4.2,
        size: Math.random() > 0.7 ? 2 : 1,
      });
    }
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      if (particle.life <= 0) {
        this.particles.splice(index, 1);
      }
    }
  }

  private updatePrompt(): void {
    let text = "";
    let active = false;
    if (this.started && !this.paused && !this.transition) {
      if (this.scene === "exterior") {
        const house = nearbyHouse(this.player, this.data.houses);
        if (house) {
          text = `E · Entrar en ${house.nombreTrack}`;
          active = true;
        } else {
          text = "WASD / flechas · explorar     C · colección";
        }
      } else if (this.currentHouse && distance(this.player, INTERIOR_DOOR) <= 34) {
        text = "E · Salir a la carretera";
        active = true;
      } else {
        text = `${this.currentHouse?.nombreTrack ?? ""} · C · abrir memoria`;
      }
    }
    if (text !== this.lastPrompt || active !== this.lastPromptActive) {
      this.lastPrompt = text;
      this.lastPromptActive = active;
      this.callbacks.onPrompt(text, active);
    }
  }

  private render(): void {
    const context = this.context;
    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const levels = this.audio.getLevels();
    if (this.scene === "title") {
      const first = this.data.houses[0];
      const titlePlayer: PlayerState = { ...startingPosition(this.data), direction: "up", walking: false };
      const titleCamera = cameraFor({ x: first.posicion.x, y: first.posicion.y + 25 }, this.canvas.width, this.canvas.height, this.data.mundo);
      this.world.render(context, titlePlayer, titleCamera, this.time, ZERO_LEVELS, []);
    } else if (this.scene === "exterior") {
      const lookAhead = this.player.direction === "up" ? -70 : this.player.direction === "down" ? 70 : 0;
      const camera = cameraFor({ x: this.player.x, y: this.player.y + lookAhead }, this.canvas.width, this.canvas.height, this.data.mundo);
      this.world.render(context, this.player, camera, this.time, levels, this.particles);
    } else if (this.currentHouse) {
      renderInterior(context, this.currentHouse, this.player, this.time, levels, this.particles);
    }
    if (this.transition) {
      const progress = Math.min(1, this.transition.elapsed / this.transition.duration);
      const alpha = 1 - Math.abs(progress * 2 - 1);
      context.fillStyle = `rgba(24, 18, 31, ${alpha})`;
      context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.canvas.dataset.scene = this.scene;
    this.canvas.dataset.house = this.currentHouse?.id ?? "";
  }
}
