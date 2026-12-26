# Cat Chess 3D

A 3D animated tabletop chess game built with **Three.js**, **chess.js**, and **Vite**, where every piece is an expressive, articulated 3D cat.

## Features

- **Sculpted 3D Cat Pieces** — Two royal feline courts: **Siamese Ivory (White)** with sapphire eyes and toasted-fawn points vs. **Tuxedo Obsidian (Black)** with amber eyes and white mittens.
  - **King**: Crowned Lion-Cat with mane ruff, velvet royal cape, and imperial cross crown.
  - **Queen**: Empress Cat with pearl-tipped tiara, plush collar ruff, and plume tail.
  - **Rook**: Turret Guardian Cat seated inside a crenellated castle battlement.
  - **Bishop**: Mitre Scholar Cat wearing a pointed gilded mitre and collar stole.
  - **Knight**: Leaping Cavalier Cat in a dynamic rearing pose with a feathered helm and scarf.
  - **Pawn**: Curious Bell Kitten with a ribbon collar and swinging brass bell.
- **Lively Feline Animations**
  - Continuous breathing, sinuous 4-segment tail swishes, blinking eyelids, ear twitches, and curious head turns.
  - Hover and selection perks (excited bounce, perked ears, glancing toward hovered target squares).
  - Bounding walk-hops, acrobatic Knight leaps, crouch-wiggle **pounce captures** with particle puffs and startled captured cats spinning off onto the parlor sidelines, synchronized castling parades, golden promotion coronations, nervous check shivers, and checkmate victory leaps.
- **Complete Chess Rules & Cat AI**
  - Full FIDE rules via `chess.js` (legal move indicators, castling, en passant, promotion chooser, check/checkmate/stalemate/draw detection, undo, and algebraic move ledger).
  - Play against **3 Cat AI personalities** (*Sleepy Kitten*, *Clever Tabby*, *Grandmaster Sphynx*) or **2-Player Local** mode.
- **Sunlit Parlor & Audio**
  - Handcrafted procedural maple & walnut 3D chessboard, brass inlays, orbit controls with smooth camera presets (*White*, *Black*, *Parlor*, *Top*), and procedural Web Audio sound effects (wooden piece taps and gentle cat chirps).

## Getting Started

```bash
npm install
npm run dev
```

Open the local Vite URL printed in your terminal to play.

### Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
cat-chess-3d/
├── index.html
├── src/
│   ├── main.js                 # Game controller, chess.js integration & HUD
│   ├── audio/
│   │   └── SoundFX.js          # Procedural Web Audio taps & feline chirps
│   ├── game/
│   │   └── CatAI.js            # Alpha-beta Negamax chess AI (3 difficulties)
│   ├── scene/
│   │   ├── BoardBuilder.js     # Procedural wood chessboard, parlor table & markers
│   │   ├── CatPieceFactory.js  # Articulated 3D cat meshes for all 6 piece types
│   │   ├── CatAnimator.js      # 60fps idle, walk, leap, pounce & particle system
│   │   └── ChessScene.js       # Three.js lighting, OrbitControls & raycasting
│   └── styles/
│       └── main.css            # Sunlit parlor UI styling
└── vite.config.js
```
