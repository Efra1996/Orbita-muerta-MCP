// Local validation report from the sessions file. No server needed.
// Usage: GAME_DATA_FILE=data/sessions.json npm run metrics
import fs from "node:fs";
import path from "node:path";
import { aggregateMetrics } from "../dist-server/src/game/metrics.js";

const dataFile = process.env.GAME_DATA_FILE
  ? path.resolve(process.env.GAME_DATA_FILE)
  : path.resolve(process.cwd(), "data", "sessions.json");
let sessions = [];
try {
  sessions = JSON.parse(fs.readFileSync(dataFile, "utf8"));
} catch {
  console.error(`No sessions file at ${dataFile}; reporting zeros.`);
}
console.log(JSON.stringify(aggregateMetrics(sessions), null, 2));
