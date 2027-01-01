export interface WorldSize {
  ancho: number;
  alto: number;
}

export interface HousePosition {
  x: number;
  y: number;
}

export type AudioAsset =
  | {
      tipo: "procedural";
      semilla: number;
      bpm: number;
      root: number;
      scale: number[];
      demo: boolean;
    }
  | {
      tipo: "archivo";
      url: string;
      demo: boolean;
    };

export type ArtworkAsset =
  | {
      tipo: "generativo";
      semilla: number;
      demo: boolean;
    }
  | {
      tipo: "imagen";
      url: string;
      demo: boolean;
    };

export interface LyricAsset {
  lineas: string[];
  demo: boolean;
}

export type BonusAsset =
  | {
      tipo: "texto";
      titulo: string;
      contenido: string;
      demo: boolean;
    }
  | {
      tipo: "enlace";
      titulo: string;
      url: string;
      demo: boolean;
    };

export interface House {
  id: string;
  nombreTrack: string;
  posicion: HousePosition;
  audio: AudioAsset;
  artwork: ArtworkAsset;
  letra: LyricAsset;
  color: string;
  bonus: BonusAsset;
}

export interface HousesFile {
  version: 1;
  demo: boolean;
  mundo: WorldSize;
  houses: House[];
}

export type SceneName = "title" | "exterior" | "interior";

export interface ReactiveLevels {
  bass: number;
  mid: number;
  treble: number;
}
