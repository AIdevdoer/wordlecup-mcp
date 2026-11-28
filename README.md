# Wordlecup MCP server

[![AIdevdoer/wordlecup-mcp MCP server](https://glama.ai/mcp/servers/AIdevdoer/wordlecup-mcp/badges/score.svg)](https://glama.ai/mcp/servers/AIdevdoer/wordlecup-mcp)

A free, read-only remote [MCP](https://modelcontextprotocol.io) server with **football (soccer), NBA and NFL player data** from [wordlecup.today](https://wordlecup.today/), the daily player-guessing game. Ask your assistant who plays up front for Arsenal, how tall Haaland is, or how a guess would score against a mystery player in football Wordle.

- **Endpoint:** `https://mcp.wordlecup.today/mcp` (Streamable HTTP, stateless, no auth, no API key)
- **Setup guide:** https://wordlecup.today/en/football-mcp-server/
- **Source:** https://github.com/AIdevdoer/wordlecup-mcp
- **Listed on:** [Glama](https://glama.ai/mcp/servers/AIdevdoer/wordlecup-mcp) · [official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=wordlecup)

## Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `search_players` | `sport` (`football` · `nba` · `nfl`), `query?`, `team?`, `league?`, `nationality?`, `position?`, `min_age?`, `max_age?`, `limit?` | Matching players with club, nationality, position, age, height, shirt number |
| `get_player` | `sport`, `name` | One player's profile (accent-insensitive: `mbappe` finds Kylian Mbappé) |
| `compare_players` | `guess`, `target` | Wordle-style feedback between two footballers on 8 clues: League, Club, Nation, Position, Age, Height, Shirt #, Foot (🟩 exact, 🟨 close, ⬜ no match, ↑↓ for numbers) |
| `list_games` | `sport?` | Free football, NBA and NFL trivia games on wordlecup.today with links |
| `how_to_play` | `sport?` | Rules of the daily mystery-player game |

The server never reveals the daily puzzle answer.

### Example

> Compare Bukayo Saka with Mohamed Salah in football Wordle.

```
🟩🟨⬜🟩⬜🟨🟨🟩  (3/8 green)
🟩 League: Premier League
🟨 Club: Arsenal
⬜ Nation: England
🟩 Position: Forward
⬜ Age: 24 ↑
🟨 Height: 178 ↓
🟨 Shirt #: 7 ↑
🟩 Foot: Left
```

## Connect

**Claude Code**

```sh
claude mcp add --transport http wordlecup https://mcp.wordlecup.today/mcp
```

**Claude (web / desktop):** Settings → Connectors → Add custom connector → `https://mcp.wordlecup.today/mcp`

**Cursor, Windsurf, VS Code and other clients with remote-server support**

```json
{
  "mcpServers": {
    "wordlecup": { "url": "https://mcp.wordlecup.today/mcp" }
  }
}
```

## Data

About 4,200 footballers (Premier League, La Liga, Serie A, Bundesliga, Ligue 1 and World Cup squads), 530 NBA players and 380 NFL players, curated for the games on wordlecup.today. Data may lag the latest transfers and trades. `npm run sync-data` refreshes `src/data/` from the game's data files.

## Development

```sh
npm install
npx wrangler dev          # http://localhost:8787/mcp
npx wrangler deploy
```

Built with `@modelcontextprotocol/sdk` (`WebStandardStreamableHTTPServerTransport`) on Cloudflare Workers.

Wordlecup is an independent fan project, not affiliated with FIFA, the NBA, the NFL or any league or club.

## License

MIT
