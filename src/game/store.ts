import fs from "node:fs";
import path from "node:path";
import { GameError, migrateSession, type Session } from "./engine.js";

const dataFile = process.env.GAME_DATA_FILE
  ? path.resolve(process.env.GAME_DATA_FILE)
  : path.resolve(process.cwd(), "data", "sessions.json");

let cache: Map<string, Session> | undefined;

function load(): Map<string, Session> {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(dataFile, "utf8");
    const parsed = JSON.parse(raw) as Session[];
    cache = new Map(parsed.map((session) => [session.id, migrateSession(session)]));
  } catch {
    cache = new Map();
  }
  return cache;
}

function persist() {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  const tmp = `${dataFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify([...load().values()], null, 2));
  fs.renameSync(tmp, dataFile);
}

export const store = {
  create(session: Session): Session {
    load().set(session.id, session);
    persist();
    return session;
  },
  get(id: string): Session {
    const session = load().get(id);
    if (!session) throw new GameError(`Sesión inexistente o expirada: ${id}.`);
    return migrateSession(session);
  },
  all(): Session[] {
    return [...load().values()];
  },
  save(session: Session): Session {
    load().set(session.id, session);
    persist();
    return session;
  },
  /** Test helper: clears in-memory cache so the next read reloads from disk. */
  resetCache() {
    cache = undefined;
  },
};
