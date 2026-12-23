# InkXiangqi — E-Ink Chinese Chess

**InkXiangqi** is a high-contrast, zero-animation, completely offline Chinese Chess (Xiangqi) web application and installable Progressive Web App (PWA) built specifically for **E-Ink Android tablets** such as the **Onyx Boox Note 10.3**.

No accounts, no internet connection required after install, no clocks, and no animations—just crisp ink lines, instant touch response, and low battery draw.

---

## Features

- **E-Ink Hardware Optimization**
  - **Zero Animations & Transitions**: All CSS animations, transitions, and smooth scrolling are globally disabled to reduce ghosting and preserve battery life.
  - **Anti-Ghosting Refresh**: One-tap **Refresh Ink** button flashes black-to-white to clear residual E-Ink ghosting. Optional auto-refresh every **5** or **10** moves.
  - **Full-Screen Board**: Scales cleanly to fill portrait E-Ink tablets (such as Boox Note 10.3) and landscape desktops.
  - **No Clocks or Distractions**: Unhurried play with clear turn indicators, `CHECK` alerts, and grouped lost-piece counters for both Red and Black.
- **100% Local & Offline**
  - Installable PWA powered by `vite-plugin-pwa` with precached assets and service worker support.
  - Automatic local save (`localStorage`) for both your current match state and theme preferences.
- **Game Modes**
  - **vs Offline AI**: Built-in local Alpha-Beta + Quiescence search engine with **4 difficulty levels**:
    1. **Level 1 · Novice** — Light search, instant reply
    2. **Level 2 · Casual** — Tactical capture checks
    3. **Level 3 · Club** — Balanced positional play
    4. **Level 4 · Master** — Deeper search, strongest offline AI
  - **2 Players (Local)**: Pass-and-play or flat tabletop mode on the same device. Includes optional **Face-to-Face Tabletop Rotation** to rotate the top player's pieces 180°.
- **Complete Xiangqi Rules**
  - Full legal move generation for General, Advisor, Elephant (eye-blocking and river rule), Horse (leg-blocking), Chariot, Cannon (screen jump), and Soldier (river crossing).
  - Automatic detection of Flying Generals, check, checkmate, stalemate (loss in Xiangqi), and threefold repetition draw.
  - Multi-step **Undo**, **Flip Board**, and move notation log (visible on wider landscape screens).
- **Board & Piece Themes**
  - **Board Themes**:
    - *Pure Ink* — Pure white & pure black for maximum E-Ink crispness
    - *Warm Paper* — Soft e-paper tint with deep charcoal lines
    - *Book Print* — Traditional Xiangqi manual parchment & dense ink
    - *Inverted Night* — Pure black canvas with crisp white ink lines
  - **Piece Styles** (distinct even on 1-bit/4-bit grayscale displays):
    - *Solid vs Outline* — White double-ring (Red) vs Solid Ink (Black)
    - *Classic Ink Ring* — Double-ring outline (Red) vs Heavy single-ring (Black)
    - *Octagon Seal* — Octagon outline (Red) vs Solid Circle (Black) dual-shape
- **Optional Board Guides**
  - Legal move dots and capture rings
  - Last move corner brackets
  - File/rank coordinates (`A–I`, `1–10`)
  - English abbreviation sub-labels (`G/A/E/H/R/C/S`) beneath Hanzi characters

---

## Installing on a Boox / Android E-Ink Device

1. Open the deployed app URL in **Chrome** or **NeoBrowser** on your Boox device.
2. Tap **Install** in the top bar (or open **Settings → Install Offline App**).
3. Launch **InkXiangqi** from your home screen for standalone, full-screen offline play.

On **iOS / iPadOS**, open the app in Safari, tap **Share**, and select **Add to Home Screen**.

---

## Local Development

### Prerequisites

- Node.js 20+ (or compatible runtime)
- npm

### Commands

```bash
# Install dependencies
npm install

# Start the development server (http://localhost:3000)
npm run dev

# Type-check
npm run lint

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## Deploy with GitHub Pages

A GitHub Actions workflow is included at `.github/workflows/deploy.yml` to build and deploy InkXiangqi automatically on every push to `main`.

1. Push this repository to GitHub (if you haven't already).
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Open the **Actions** tab (or push a commit to `main`) — the workflow will automatically configure the repository base path, build the PWA, and publish it for free.

---

## Project Structure

```text
├── public/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── src/
│   ├── App.tsx                  # Main game loop, layout, undo/persistence, E-Ink refresh
│   ├── main.tsx                 # App entry & PWA service worker registration
│   ├── index.css                # Tailwind import & zero-animation E-Ink global rules
│   ├── components/
│   │   ├── CapturedStrip.tsx    # Grouped lost-piece counter per player
│   │   ├── NewGameModal.tsx     # 2P local or AI difficulty & side selection
│   │   ├── SettingsModal.tsx    # Board/piece themes, refresh interval, display toggles
│   │   ├── XiangqiBoard.tsx     # Full-screen SVG board & hitboxes
│   │   └── XiangqiPiece.tsx     # Monochrome/high-contrast SVG piece styles
│   ├── engine/
│   │   ├── themes.ts            # Board & piece theme definitions
│   │   ├── xiangqiAI.ts         # Offline Alpha-Beta + Quiescence AI engine
│   │   ├── xiangqiRules.ts      # Complete Xiangqi move generation, check & notation
│   │   └── xiangqiTypes.ts      # Core TypeScript types
│   └── hooks/
│       └── usePWAInstall.ts     # In-app PWA install prompt hook
├── index.html
├── metadata.json
├── tsconfig.json
└── vite.config.ts               # Vite + VitePWA configuration
```

---

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** + **vite-plugin-pwa**
- **Tailwind CSS v4**
- **lucide-react** icons

---

## License

Apache-2.0
