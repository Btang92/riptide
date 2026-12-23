Final-minute re-test with the calibrated price (Dec 22 eve, Brandon asked). Work in a scratch folder (data files except compact.json stay out of git):
  cp lab/lastminute/cal/*.mjs lab/lastminute/cal/compact.json <dir>/ && cd <dir>
  node rounds.mjs        # Kalshi settled KXBTC15M rounds, last 15 days, with expiration_value (rate-limited; sleeps)
  node sec1s.mjs 15      # Binance spot 1-s closes, last 150 s of every 15-min slot (~3 min)
  node off.mjs           # offset check: previous-round offset vs median of last 8/32/96
  node kt.mjs            # Kalshi trades C-75..C for rounds not yet in compact.json (SLOW: Kalshi 429s, ~1 round/min); stop any time
  node compact.mjs kt.json compact.json   # then copy compact.json back to lab/lastminute/cal/ and commit
  node lmcal.mjs 2 prev  # result: math vs Kalshi last trade at 45/30/15 s, bets at first real taker print within 3 s
