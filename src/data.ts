import footballRaw from "./data/football.json";
import nbaRaw from "./data/nba.json";
import nflRaw from "./data/nfl.json";

export const SITE = "https://wordlecup.today";

export type Sport = "football" | "nba" | "nfl";

export interface Player {
  name: string;
  nationality?: string;
  continent?: string;
  league?: string;
  club?: string;
  conference?: string;
  division?: string;
  position?: string;
  positionGroup?: string;
  age?: number;
  height?: number;
  shirtNumber?: number;
  preferredFoot?: string;
  experience?: number;
}

export const PLAYERS: Record<Sport, Player[]> = {
  football: footballRaw as Player[],
  nba: nbaRaw as Player[],
  nfl: nflRaw as Player[],
};

export const SPORT_LABEL: Record<Sport, string> = {
  football: "Football (soccer)",
  nba: "NBA basketball",
  nfl: "NFL American football",
};

export const DAILY_GAME_URL: Record<Sport, string> = {
  football: `${SITE}/en/football/`,
  nba: `${SITE}/en/nba/`,
  nfl: `${SITE}/en/nfl/`,
};

export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .replace(/ł/g, "l")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Exact (accent-insensitive) name match first, then the best partial match. */
export function findPlayer(sport: Sport, name: string): Player | undefined {
  const q = norm(name);
  if (!q) return undefined;
  const list = PLAYERS[sport];
  return (
    list.find((p) => norm(p.name) === q) ??
    list.find((p) => norm(p.name).split(" ").at(-1) === q) ??
    list.find((p) => norm(p.name).includes(q))
  );
}

export function suggestions(sport: Sport, name: string, limit = 5): string[] {
  const words = norm(name).split(" ").filter((w) => w.length >= 3);
  if (!words.length) return [];
  return PLAYERS[sport]
    .filter((p) => {
      const n = norm(p.name);
      return words.some((w) => n.includes(w));
    })
    .slice(0, limit)
    .map((p) => p.name);
}

export interface SearchFilters {
  query?: string;
  team?: string;
  league?: string;
  nationality?: string;
  position?: string;
  min_age?: number;
  max_age?: number;
}

export function searchPlayers(sport: Sport, f: SearchFilters): Player[] {
  const q = f.query ? norm(f.query) : "";
  const team = f.team ? norm(f.team) : "";
  const league = f.league ? norm(f.league) : "";
  const nat = f.nationality ? norm(f.nationality) : "";
  const pos = f.position ? norm(f.position) : "";
  return PLAYERS[sport].filter((p) => {
    if (q && !norm(p.name).includes(q)) return false;
    if (team && !norm(p.club ?? "").includes(team)) return false;
    if (league && !norm(p.league ?? "").includes(league)) return false;
    if (nat && norm(p.nationality ?? "") !== nat) return false;
    if (pos && !norm(p.position ?? "").includes(pos) && norm(p.positionGroup ?? "") !== pos) return false;
    if (f.min_age !== undefined && (p.age ?? -1) < f.min_age) return false;
    if (f.max_age !== undefined && (p.age ?? 999) > f.max_age) return false;
    return true;
  });
}

export function describePlayer(sport: Sport, p: Player): string {
  const parts: string[] = [`**${p.name}**`];
  const add = (label: string, v: unknown) => {
    if (v !== undefined && v !== null && v !== "") parts.push(`${label}: ${v}`);
  };
  if (sport === "football") {
    add("League", p.league);
    add("Club", p.club);
  } else {
    add("Team", p.club);
    add("Conference", p.conference);
    add("Division", p.division);
  }
  add("Nationality", p.nationality);
  add("Position", p.position);
  add("Age", p.age);
  add("Height", p.height ? `${p.height} cm` : undefined);
  add(sport === "football" ? "Shirt number" : "Jersey number", p.shirtNumber);
  if (sport === "football") add("Preferred foot", p.preferredFoot);
  else add("Years in league", p.experience);
  return parts.join(" · ");
}

// ---- Wordlecup football feedback (same rules as the daily game) ----

export type Color = "green" | "yellow" | "gray";
export interface Cell {
  dimension: string;
  value: string;
  color: Color;
  arrow: "up" | "down" | null;
}

const LEAGUE_COUNTRIES: Record<string, string> = {
  "Premier League": "England",
  "La Liga": "Spain",
  Bundesliga: "Germany",
  "Serie A": "Italy",
  "Ligue 1": "France",
  MLS: "USA",
  "Saudi Pro League": "Saudi Arabia",
  "Primeira Liga": "Portugal",
  Eredivisie: "Netherlands",
  "Liga MX": "Mexico",
};

const POSITION_GROUPS: Record<string, string> = {
  Forward: "ATK",
  Winger: "ATK",
  Midfielder: "MID",
  "Attacking Midfielder": "MID",
  "Central Midfielder": "MID",
  "Defensive Midfielder": "MID",
  Defender: "DEF",
  "Centre-Back": "DEF",
  "Full-Back": "DEF",
  "Wing-Back": "DEF",
  Goalkeeper: "GK",
};

function same(dimension: string, g: string | undefined, t: string | undefined, close: boolean): Cell {
  const value = g ?? "?";
  if (g !== undefined && g === t) return { dimension, value, color: "green", arrow: null };
  return { dimension, value, color: close ? "yellow" : "gray", arrow: null };
}

function numeric(dimension: string, g: number | undefined, t: number | undefined, threshold: number): Cell {
  if (g === undefined || t === undefined) return { dimension, value: String(g ?? "?"), color: "gray", arrow: null };
  const diff = g - t;
  return {
    dimension,
    value: String(g),
    color: diff === 0 ? "green" : Math.abs(diff) <= threshold ? "yellow" : "gray",
    arrow: diff === 0 ? null : diff > 0 ? "down" : "up",
  };
}

export function compareFootball(guess: Player, target: Player): Cell[] {
  const gCountry = LEAGUE_COUNTRIES[guess.league ?? ""] ?? "";
  const tCountry = LEAGUE_COUNTRIES[target.league ?? ""] ?? "";
  const gGroup = guess.positionGroup || POSITION_GROUPS[guess.position ?? ""] || "";
  const tGroup = target.positionGroup || POSITION_GROUPS[target.position ?? ""] || "";
  const bothFoot = guess.preferredFoot === "Both" || target.preferredFoot === "Both";
  return [
    same("League", guess.league, target.league, !!gCountry && gCountry === tCountry),
    same("Club", guess.club, target.club, !!guess.league && guess.league === target.league),
    same("Nation", guess.nationality, target.nationality, !!guess.continent && guess.continent === target.continent),
    same("Position", guess.position, target.position, !!gGroup && gGroup === tGroup),
    numeric("Age", guess.age, target.age, 2),
    numeric("Height", guess.height, target.height, 3),
    numeric("Shirt #", guess.shirtNumber, target.shirtNumber, 5),
    same("Foot", guess.preferredFoot, target.preferredFoot, bothFoot),
  ];
}

export const EMOJI: Record<Color, string> = { green: "🟩", yellow: "🟨", gray: "⬜" };

// ---- Games on wordlecup.today ----

export interface Game {
  name: string;
  sport: Sport;
  url: string;
  what: string;
}

export const GAMES: Game[] = [
  { sport: "football", name: "Football Wordle (daily)", url: `${SITE}/en/football/`, what: "Guess today's hidden footballer in 6 tries with 8-clue color feedback." },
  { sport: "football", name: "Football Chainle", url: `${SITE}/en/football-chainle/`, what: "Connect two footballers through club teammates." },
  { sport: "football", name: "Park the Bus", url: `${SITE}/en/park-the-bus/`, what: "Daily defending puzzle: place defenders to block every run and pass." },
  { sport: "football", name: "Football Career Path", url: `${SITE}/en/football-career-path/`, what: "Name the player from the clubs he played for." },
  { sport: "football", name: "Football Bingo", url: `${SITE}/en/football-bingo/`, what: "Fill a bingo card with players who match each category." },
  { sport: "football", name: "Football Tic Tac Toe", url: `${SITE}/en/football-tic-tac-toe/`, what: "Two-player grid: name a player who fits both the row and the column." },
  { sport: "football", name: "Football Heatmap", url: `${SITE}/en/football-heatmap/`, what: "Connect players across a hex pitch." },
  { sport: "football", name: "Football Logos From Memory", url: `${SITE}/en/football-logo-memory/`, what: "Draw famous club badges with no reference." },
  { sport: "football", name: "Football Kits From Memory", url: `${SITE}/en/football-kit-memory/`, what: "Rebuild classic home shirts with no reference." },
  { sport: "football", name: "Premier League Jersey Quiz", url: `${SITE}/en/football-jersey-quiz/`, what: "Guess the club from a revealed shirt." },
  { sport: "football", name: "Football Tier List Maker", url: `${SITE}/en/football-tier-list-maker/`, what: "Rank players into tiers and share the image." },
  { sport: "football", name: "Wordle Cup (multiplayer)", url: `${SITE}/en/wordle-cup/`, what: "Challenge friends head to head in a live player-guessing race." },
  { sport: "football", name: "World Cup Flag Quiz", url: `${SITE}/en/world-cup-flag-quiz/`, what: "Name the national flag of World Cup teams." },
  { sport: "nba", name: "NBA Wordle (daily)", url: `${SITE}/en/nba/`, what: "Guess today's hidden NBA player in 6 tries with 8-clue color feedback." },
  { sport: "nba", name: "NBA Chainle", url: `${SITE}/en/nba-chainle/`, what: "Connect NBA players through shared teammates." },
  { sport: "nba", name: "Pack the Paint", url: `${SITE}/en/basketball-pack-the-paint/`, what: "Daily defense puzzle: five defenders, take away every good shot." },
  { sport: "nba", name: "NBA Career Path", url: `${SITE}/en/nba-career-path/`, what: "Name the player from the teams he played for." },
  { sport: "nba", name: "NBA Heatmap", url: `${SITE}/en/nba-heatmap/`, what: "Connect players across a hex court." },
  { sport: "nba", name: "NBA Jersey Quiz", url: `${SITE}/en/nba-jersey-quiz/`, what: "Reveal and identify the jersey." },
  { sport: "nfl", name: "NFL Wordle (daily)", url: `${SITE}/en/nfl/`, what: "Guess today's hidden NFL player in 6 tries with 8-clue color feedback." },
  { sport: "nfl", name: "NFL Chainle", url: `${SITE}/en/nfl-chainle/`, what: "Connect NFL players through shared teammates." },
  { sport: "nfl", name: "Goal Line Stand", url: `${SITE}/en/nfl-goal-line-stand/`, what: "Daily defense puzzle: three defenders, first and goal." },
  { sport: "nfl", name: "NFL Career Path", url: `${SITE}/en/nfl-career-path/`, what: "Name the player from the teams he played for." },
  { sport: "nfl", name: "NFL Power Rankings Maker", url: `${SITE}/en/nfl-power-rankings-maker/`, what: "Build and share your NFL power rankings." },
  { sport: "nfl", name: "NFL Jersey Quiz", url: `${SITE}/en/nfl-jersey-quiz/`, what: "Reveal and identify the jersey." },
];
