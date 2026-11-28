import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  DAILY_GAME_URL,
  EMOJI,
  GAMES,
  PLAYERS,
  SITE,
  SPORT_LABEL,
  compareFootball,
  describePlayer,
  findPlayer,
  searchPlayers,
  suggestions,
  type Sport,
} from "./data";

const FOOTER = `Data: wordlecup.today (${SITE}), a free daily football, NBA and NFL player-guessing game. Player data is curated for games and may lag recent transfers.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

const sportSchema = z.enum(["football", "nba", "nfl"]).describe("football = soccer (FIFA / Premier League etc.), nba = basketball, nfl = American football");

function text(body: string) {
  return { content: [{ type: "text" as const, text: `${body}\n\n${FOOTER}` }] };
}

function notFound(sport: Sport, name: string) {
  const alt = suggestions(sport, name);
  return text(
    `No ${SPORT_LABEL[sport]} player matching "${name}" in the Wordlecup database.` +
      (alt.length ? ` Did you mean: ${alt.join(", ")}?` : " Try search_players with a team or nationality filter."),
  );
}

export function buildServer(): McpServer {
  const server = new McpServer(
    { name: "wordlecup", title: "Wordlecup", version: "1.0.0", websiteUrl: SITE },
    {
      instructions:
        "Player data for football (soccer), NBA and NFL from wordlecup.today, a daily player-guessing game. Use search_players to find players by name, team, league, nationality or position; get_player for one player's profile; compare_players to get Wordle-style 8-clue feedback between two footballers; list_games for links to the site's games. The server never reveals the daily puzzle answer.",
    },
  );

  server.registerTool(
    "search_players",
    {
      title: "Search players",
      description:
        "Search current football (soccer), NBA or NFL players by name, team/club, league, nationality, position or age range. Returns up to `limit` players with club, nationality, position, age, height and shirt number.",
      inputSchema: {
        sport: sportSchema,
        query: z.string().optional().describe("Part of the player's name, e.g. 'mbappe' or 'curry'"),
        team: z.string().optional().describe("Club or team name, e.g. 'Arsenal', 'Lakers', 'Chiefs'"),
        league: z.string().optional().describe("Football only: 'Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1'..."),
        nationality: z.string().optional().describe("Country, e.g. 'Brazil', 'France', 'USA'"),
        position: z.string().optional().describe("Position, e.g. 'Forward', 'Goalkeeper', 'PG', 'QB'"),
        min_age: z.number().int().min(15).max(50).optional(),
        max_age: z.number().int().min(15).max(50).optional(),
        limit: z.number().int().min(1).max(50).default(15),
      },
      annotations: READ_ONLY,
    },
    async ({ sport, limit, ...filters }) => {
      const hits = searchPlayers(sport, filters);
      if (!hits.length) return text(`No ${SPORT_LABEL[sport]} players match those filters.`);
      const shown = hits.slice(0, limit);
      const lines = shown.map((p, i) => `${i + 1}. ${describePlayer(sport, p)}`);
      return text(
        `${hits.length} ${SPORT_LABEL[sport]} player${hits.length === 1 ? "" : "s"} found` +
          (hits.length > shown.length ? ` (showing ${shown.length})` : "") +
          `:\n\n${lines.join("\n")}\n\nThink you know them? Guess today's mystery player: ${DAILY_GAME_URL[sport]}`,
      );
    },
  );

  server.registerTool(
    "get_player",
    {
      title: "Get player profile",
      description:
        "Profile of one football (soccer), NBA or NFL player: league, club/team, nationality, position, age, height, shirt number and (football) preferred foot. Accent-insensitive name match.",
      inputSchema: {
        sport: sportSchema,
        name: z.string().min(2).describe("Player name, e.g. 'Erling Haaland', 'Haaland', 'LeBron James'"),
      },
      annotations: READ_ONLY,
    },
    async ({ sport, name }) => {
      const p = findPlayer(sport, name);
      if (!p) return notFound(sport, name);
      return text(`${describePlayer(sport, p)}\n\nPlay the daily ${SPORT_LABEL[sport]} player game: ${DAILY_GAME_URL[sport]}`);
    },
  );

  server.registerTool(
    "compare_players",
    {
      title: "Compare two footballers (Wordle-style)",
      description:
        "Compare a guessed footballer with a target footballer using Wordlecup's 8 clues: League, Club, Nation, Position, Age, Height, Shirt number, Preferred foot. Green = exact, yellow = close (same country's league, same league, same continent, same position group, age within 2, height within 3 cm, shirt number within 5), gray = no match. Arrows show whether the target's number is higher (up) or lower (down). Useful for building or explaining football Wordle puzzles.",
      inputSchema: {
        guess: z.string().min(2).describe("The guessed footballer, e.g. 'Bukayo Saka'"),
        target: z.string().min(2).describe("The footballer being compared against, e.g. 'Mohamed Salah'"),
      },
      annotations: READ_ONLY,
    },
    async ({ guess, target }) => {
      const g = findPlayer("football", guess);
      if (!g) return notFound("football", guess);
      const t = findPlayer("football", target);
      if (!t) return notFound("football", target);
      const cells = compareFootball(g, t);
      const arrow = (a: string | null) => (a === "up" ? " ↑" : a === "down" ? " ↓" : "");
      const rows = cells.map((c) => `${EMOJI[c.color]} ${c.dimension}: ${c.value}${arrow(c.arrow)}`);
      const greens = cells.filter((c) => c.color === "green").length;
      return text(
        `Guess **${g.name}** vs target **${t.name}**\n\n${cells.map((c) => EMOJI[c.color]).join("")}  (${greens}/8 green)\n\n${rows.join("\n")}\n\n` +
          `↑ = target's value is higher, ↓ = lower. Same rules as the daily game at ${DAILY_GAME_URL.football}`,
      );
    },
  );

  server.registerTool(
    "list_games",
    {
      title: "List Wordlecup games",
      description:
        "Free browser sports trivia games on wordlecup.today (football/soccer, NBA, NFL): daily player Wordle, career path, chain puzzles, defense puzzles, jersey and logo quizzes, tier list makers. Returns names, one-line descriptions and links.",
      inputSchema: {
        sport: sportSchema.optional().describe("Only games for this sport; omit for all"),
      },
      annotations: READ_ONLY,
    },
    async ({ sport }) => {
      const list = sport ? GAMES.filter((g) => g.sport === sport) : GAMES;
      const bySport = (["football", "nba", "nfl"] as Sport[])
        .filter((s) => list.some((g) => g.sport === s))
        .map((s) => `### ${SPORT_LABEL[s]}\n` + list.filter((g) => g.sport === s).map((g) => `- [${g.name}](${g.url}): ${g.what}`).join("\n"));
      return text(`Free games on wordlecup.today (no sign-up, play in the browser):\n\n${bySport.join("\n\n")}`);
    },
  );

  server.registerTool(
    "how_to_play",
    {
      title: "How to play the daily player Wordle",
      description: "Rules of Wordlecup's daily mystery-player game for football (soccer), NBA or NFL: the 8 clues and what green, yellow and gray mean.",
      inputSchema: { sport: sportSchema.default("football") },
      annotations: READ_ONLY,
    },
    async ({ sport }) => {
      const clues =
        sport === "football"
          ? "League, Club, Nation, Position, Age, Height, Shirt number, Preferred foot"
          : "Conference, Team, Nation, Position, Age, Height, Jersey number, Draft year";
      return text(
        [
          `Wordlecup ${SPORT_LABEL[sport]}: guess the hidden player of the day in 6 tries.`,
          `Type a player's name; each guess is scored on 8 clues: ${clues}.`,
          "🟩 green = exact match. 🟨 yellow = close (for example same league or conference, same continent, same position group, or a number within a small range). ⬜ gray = no match.",
          "For numbers, an arrow shows whether the hidden player's value is higher (↑) or lower (↓).",
          "A new player appears every day; share your color grid without spoiling the answer.",
          `Play: ${DAILY_GAME_URL[sport]}`,
          `Database size: ${PLAYERS[sport].length} players.`,
        ].join("\n"),
      );
    },
  );

  return server;
}
