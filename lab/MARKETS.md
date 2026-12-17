# Daily rules-edge run: guide

Goal: find the non-sports bets most traders are getting wrong, on Kalshi (and Polymarket where it lists the same question), by reading the settlement rules closely and checking the facts each rule depends on. RIPTIDE's sportsbook shows the results under 🔎 Rules edges and lists every market under 📊 Markets.

## Steps
1. Scan: `node lab/markets/scan.mjs lab/data` (about 4 minutes). It writes `picks/markets.json` (for the page) and `lab/data/markets_full.json` (every tradeable non-sports Kalshi market closing within 30 days, with full rules text, plus `sharp`: non-sports Polymarket markets where the most profitable traders hold open money).
2. Shortlist about 25 markets: closing within 7 days, priced 8–92¢, real volume. Favour ones where the answer depends on something checkable: an official data source (AAA gas, NWS/Weather Company climate reports, BLS/BEA releases, Rotten Tomatoes, Netflix Top 10, RealClearPolitics/VoteHub averages, Truth Social counts), a legal deadline, or an exact wording. Add any `sharp` market priced 10–90¢ where top traders are clearly one-sided, and find the Kalshi twin if one exists.
3. Read the full `rules` and `rules2` of each. Look for what a quick reader misses: the exact source and station, time zone and cutoff time, "above" meaning strictly greater, inclusive/exclusive ranges, rounding, what counts (retweets, replies, plurals, trace rain counted as 0), early-close conditions, what happens if an event is cancelled or delayed, and differences from the Polymarket version of the same question.
4. Check the facts with web search and by reading the actual pages: the latest official reading, the current score or count, the deadline status, the news. Never guess a number.
4b. Red-team every candidate before posting (this is the step that catches what you missed):
   - Ask "why is the market at this price?" Name who is on the other side and why they're wrong. If you can't explain the price, assume they know something you don't and don't post.
   - Search for the strongest case for the other side, using the newest news first (last 24 hours, then the last few hours): "considering", "expected to", "sources say", "reportedly", "last-minute", plus the actor's name. Read the newest articles, not just the first results.
   - Classify the edge:
     A. Locked by data: the outcome depends on a measurement or count that is already mostly known (a temperature already recorded, a running count, a published average, a schedule that can't change). These can get high fair chances.
     B. Depends on a person or group who can still act before the cutoff (a veto, a signing, a ruling, an announcement, a company decision). Fair chance never above 85%, the gap to the price must be 10¢+, and post only if credible reporting says what they'll do, not just that a deadline exists. A market that won't move toward your view as the deadline nears is a warning sign.
     C. Forecast (weather days ahead, box office, ratings): fair chance comes from the best public forecast or model, never your own guess. Gap must be 8¢+.
   - Lower the fair chance for anything uncertain. Being 95% sure is rare; justify any number above 90% with a fact that is already settled.
5. Post an edge only when the rule plus verified facts give a fair chance at least 5¢ above the current ask after Kalshi's fee (0.07·P·(1−P) per contract). Zero edges is a normal, good result. At most 6 edges. Put the class (A/B/C) in `missed` as the first word, e.g. "[A] …".
6. Write `picks/edges.json` and a copy at `picks/edges/YYYY-MM-DD.json` in this format (keep `method` and `honest` from the current file):
   `{ "at", "date", "method", "honest", "edges": [ { "venue": "Kalshi", "ticker", "title", "side": "YES"|"NO", "price": <ask you'd pay, dollars>, "fair": <0–1>, "closes": "<ISO close_time>", "missed": "<plain English: what most traders are missing>", "rule": "<the rule in one or two sentences>", "facts": "<the verified facts, with dates>", "sharp": "<optional: Polymarket top-trader positions>", "risk": "<how this loses>", "sources": [ { "name", "url" } ] } ] }`
   Carry over yesterday's edges that are still open (update price/fair if the facts changed, or drop them with a note in your summary).
7. Calibration: keep `picks/edges-scorecard.json` honest. Every posted edge counts, including ones withdrawn after posting (count a withdrawn edge as a loss at its posted price if the market went against it). Report the record by class (A/B/C) and by fair-chance band (≤70%, 70–85%, >85%) in your summary; if a class or band is losing, raise its bar or stop posting it.
8. Grade: for edges in `picks/edges/` older files whose market has settled (`GET https://api.elections.kalshi.com/trade-api/v2/markets/<ticker>` → `result`), record win/loss and the price paid in `picks/edges-scorecard.json` as `{ "bets": [ { "date", "ticker", "side", "price", "fair", "result" } ], "won", "lost", "profit_per_contract" }`. Also set `result` on the matching entry in `picks/edges.json` while it still lists it.
9. Validate every JSON file parses, then commit and push only the picks/ folder to main.

## Rules
- Facts only from pages you actually read; never invent a number, quote, source or position.
- No real-money actions, no logins, no paid sites.
- End with a 3–5 line summary: markets scanned, edges posted (ticker, side, price → fair), and the running scorecard.
