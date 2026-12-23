# Life Path Simulator

A 2-6 player strategy simulator inspired by the classic family board game of life. Give each player a type (Opportunist, Scholar, Family first, High roller, Penny pincher, Chaos) or a custom strategy for each major event: education, career, stock (bet the market), house, insurance, kids, night school, gambling, lawsuits, retirement. Tick Ask to make any player's decision by hand (hot-seat), or run thousands of seeded games to see win rates and score distributions.

Single static page: index.html. Live at https://life-path-sim.apps.precogsoftwareservices.com

## Arena
Pit your strategy against other people's: the **Arena** panel sends Player 1's strategy card into a
league on [Arena](https://arena.apps.precogsoftwareservices.com) (`nathandunn/arena`), the app suite's
shared league service. Invite people by Google email (which also approves them to play online) and share
the link `/?league=<CODE>#arena`. One table of six, filled out with the preset types; six rounds of 300 games each
with the seats shuffled and rotated, placement points, then a 1,000-game final. Highest average final
worth wins. No budget: same board, same start, only the strategy differs. "Just me" plays you against five presets.

- `engine.js` - the board and the game, shared by the page and the runner.
- `arena.js` - Arena's game contract: `node arena.js check|computer|play --in=job.json --out=result.json`.
- Deploy is now docker compose: the page (nginx, proxying `/api/arena/` to Arena) and `life-path-sim-arena`
  (Arena's runner + Node), sharing `/workspace/data/arena` with Arena.
