# Daily rules-edge run: guide

Goal: find the non-sports bets most traders are getting wrong, on Kalshi (and Polymarket where it lists the same question), by reading the settlement rules closely and checking the facts each rule depends on. RIPTIDE's sportsbook shows the results under 🔎 Rules edges and lists every market under 📊 Markets.

## Steps
1. Scan: `node lab/markets/scan.mjs lab/data` (about 4 minutes). It writes `picks/markets.json` (for the page) and `lab/data/markets_full.json` (every tradeable non-sports Kalshi market closing within 30 days, with full rules text, plus `sharp`: non-sports Polymarket markets where the most profitable traders hold open money).
2. Shortlist about 25 markets: closing within 7 days, priced 8–92¢, real volume. Favour ones where the answer depends on something checkable: an official data source (AAA gas, NWS/Weather Company climate reports, BLS/BEA releases, Rotten Tomatoes, Netflix Top 10, RealClearPolitics/VoteHub averages, Truth Social counts), a legal deadline, or an exact wording. Add any `sharp` market priced 10–90¢ where top traders are clearly one-sided, and find the Kalshi twin if one exists.
3. Read the full `rules` and `rules2` of each. Look for what a quick reader misses: the exact source and station, time zone and cutoff time, "above" meaning strictly greater, inclusive/exclusive ranges, rounding, what counts (retweets, replies, plurals, trace rain counted as 0), early-close conditions, what happens if an event is cancelled or delayed, and differences from the Polymarket version of the same question.
4. Check the facts with web search and by reading the actual pages: the latest official reading, the current score or count, the deadline status, the news. Never guess a number.
5. Post an edge only when the rule plus verified facts give a fair chance at least 5¢ above the current ask after Kalshi's fee (0.07·P·(1−P) per contract). Zero edges is a normal, good result. At most 6 edges.
6. Write `picks/edges.json` and a copy at `picks/edges/YYYY-MM-DD.json` in this format (keep `method` and `honest` from the current file):
   `{ "at", "date", "method", "honest", "edges": [ { "venue": "Kalshi", "ticker", "title", "side": "YES"|"NO", "price": <ask you'd pay, dollars>, "fair": <0–1>, "closes": "<ISO close_time>", "missed": "<plain English: what most traders are missing>", "rule": "<the rule in one or two sentences>", "facts": "<the verified facts, with dates>", "sharp": "<optional: Polymarket top-trader positions>", "risk": "<how this loses>", "sources": [ { "name", "url" } ] } ] }`
   Carry over yesterday's edges that are still open (update price/fair if the facts changed, or drop them with a note in your summary).
7. Grade: for edges in `picks/edges/` older files whose market has settled (`GET https://api.elections.kalshi.com/trade-api/v2/markets/<ticker>` → `result`), record win/loss and the price paid in `picks/edges-scorecard.json` as `{ "bets": [ { "date", "ticker", "side", "price", "fair", "result" } ], "won", "lost", "profit_per_contract" }`. Also set `result` on the matching entry in `picks/edges.json` while it still lists it.
8. Validate every JSON file parses, then commit and push only the picks/ folder to main.

## Rules
- Facts only from pages you actually read; never invent a number, quote, source or position.
- No real-money actions, no logins, no paid sites.
- End with a 3–5 line summary: markets scanned, edges posted (ticker, side, price → fair), and the running scorecard.
