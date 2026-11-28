// Copies player data from the wordlecup.today game repo into src/data/,
// keeping only the fields the MCP tools return.
// Usage: node scripts/sync-data.mjs [path/to/wordlecuptoday/data]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const src = resolve(process.argv[2] || "../wordlecuptoday/data");
const out = resolve("src/data");
mkdirSync(out, { recursive: true });

const load = (f) => {
  const raw = JSON.parse(readFileSync(resolve(src, f), "utf8"));
  return Array.isArray(raw) ? raw : raw.players;
};

const pick = (p, keys) => Object.fromEntries(keys.filter((k) => p[k] !== undefined && p[k] !== null && p[k] !== "").map((k) => [k, p[k]]));

const sets = {
  football: ["players.json", ["name", "nationality", "continent", "league", "club", "position", "positionGroup", "age", "height", "shirtNumber", "preferredFoot"]],
  nba: ["players_basketball.json", ["name", "nationality", "club", "conference", "division", "position", "positionGroup", "age", "height", "shirtNumber", "experience"]],
  nfl: ["players_nfl.json", ["name", "nationality", "club", "conference", "division", "position", "positionGroup", "age", "height", "shirtNumber", "experience"]],
};

for (const [sport, [file, keys]] of Object.entries(sets)) {
  const seen = new Set();
  const rows = [];
  for (const p of load(file)) {
    if (!p.name || seen.has(p.name)) continue;
    seen.add(p.name);
    rows.push(pick(p, keys));
  }
  writeFileSync(resolve(out, `${sport}.json`), JSON.stringify(rows));
  console.log(`${sport}: ${rows.length} players`);
}
