export const PROGRESS_KEY = "mai-atmo.progress.v1";

export interface Progress {
  version: 1;
  unlockedHouseIds: string[];
}

export interface ProgressStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function emptyProgress(): Progress {
  return { version: 1, unlockedHouseIds: [] };
}

export function parseProgress(value: string | null, validHouseIds: string[]): Progress {
  if (!value) {
    return emptyProgress();
  }
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) {
      return emptyProgress();
    }
    const candidate = parsed as Record<string, unknown>;
    if (candidate.version !== 1 || !Array.isArray(candidate.unlockedHouseIds)) {
      return emptyProgress();
    }
    const validIds = new Set(validHouseIds);
    const unlockedHouseIds = candidate.unlockedHouseIds.filter(
      (id): id is string => typeof id === "string" && validIds.has(id),
    );
    return { version: 1, unlockedHouseIds: [...new Set(unlockedHouseIds)] };
  } catch {
    return emptyProgress();
  }
}

export function loadProgress(storage: ProgressStorage, validHouseIds: string[]): Progress {
  try {
    return parseProgress(storage.getItem(PROGRESS_KEY), validHouseIds);
  } catch {
    return emptyProgress();
  }
}

export function unlockHouse(progress: Progress, houseId: string): { progress: Progress; changed: boolean } {
  if (progress.unlockedHouseIds.includes(houseId)) {
    return { progress, changed: false };
  }
  return {
    progress: {
      version: 1,
      unlockedHouseIds: [...progress.unlockedHouseIds, houseId],
    },
    changed: true,
  };
}

export function saveProgress(storage: ProgressStorage, progress: Progress): boolean {
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(storage: ProgressStorage): void {
  try {
    storage.removeItem(PROGRESS_KEY);
  } catch {
    return;
  }
}
