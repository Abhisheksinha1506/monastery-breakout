# Monastery Breakout

![Concept art: A red-cloaked knight with an ancestral sword breaks out of a monastery cell block into a blood-red dawn.](docs/concept-art.svg)

Break out of a cell block and fight through five levels to rescue your daughter in a dark action RPG.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://monastery-breakout.vercel.app

![monastery-breakout Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["stageOf, wall, paintFloor, paintHall"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features
- **5-level campaign** — Cell Block → Citadel Docks → Accursed Lands →
  Vashar Guns → Into the Earth (The Maw of Greymoor), each named for the
  real locations.
- **5 weapons from the cheat list** — boot Dagger (melee), Ancestral
  Sword (heavy melee), Bow, Crossbow, and Blunderbuss (5-pellet spread);
  Q/E cycles your collected arsenal.
- **6 enemy types** — Cell Rats, Dark Thralls, Hounds of Vash, Vashar
  Acolytes (ranged), Vashar Knights (heavy), and THE MAW boss guarding
  Elowen's cell.
- **Pickups** — Healing Draughts and weapon caches placed through the
  levels; duplicate weapons convert to bonus HP.
- **Story beats** — the title card quotes the real intro; killing the
  Maw triggers "ELOWEN IS FREE" and the DAWN BREAKS ending.
- **Headless sim** — `sim.js` runs under Node; 15 smoke checks cover
  movement, melee, ranged shots, pickups, weapon switching, damage,
  death, level flow, loadout persistence, and the win path.

## How to play
Open `game/index.html` in any modern browser.

- **WASD / Arrow keys** — move (also aims attacks)
- **J / Z / Space / X** — strike / loose
- **Q / E** — cycle owned weapons
- **Enter** — begin / return to title

Fight through each level and reach the golden **➤** passage. Your
arsenal grows as you find weapons; potions keep you alive. Slay THE MAW
on the final floor to save Elowen.

## Getting started

```bash
open game/index.html                 # macOS
python3 -m http.server -d game 8000  # or serve statically

node game/tests/smoke.js             # 15 headless checks
```

## Game content
Levels are generated deterministically — monastery pillars, open
corridors, guaranteed spawn-to-exit connectivity — with enemy mixes and
pickup placement per the real level progression. HP scales slightly per
level to keep the darker floors fair.

## Project structure

```
game/js/data.js     — levels, foes, weapons, pickups, generator
game/js/sim.js      — pure sim: movement, melee arc, projectiles, AI, pickups
game/js/render.js   — canvas renderer + torchlight vignette + HUD
game/js/game.js     — input + loop
game/tests/smoke.js — 15 headless checks
```

## Roadmap / known issues
Dialog options, the Shovel and Dragon Balls weapons, underwater cave, castle, and cathedral levels are noted in `TODO.md`. See `docs/KNOWN_ISSUES.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
