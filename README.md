# Level X Esport Arena

Single-page website for **Level X Esport Arena**, a gaming cafe on Jail Road, Nashik, with a PS4 Zone, PS5 consoles and racing simulators.

Built with [React](https://react.dev) and [Vite](https://vite.dev).

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build for production

```bash
npm run build
```

The finished site is written to `dist/`.

## Where to change things

Most content lives at the top of `src/App.jsx`:

- `PHONE`, `EMAIL`, `HOURS`, `ADDRESS`, `INSTAGRAM`: contact details
- `PS5_RATES`, `PS4_DISCOUNT_PER_HOUR`, `WEEKLY_OFFER`: pricing and offers
- `PLATFORMS`: the game list
- `SHOW_*` flags: hide or show whole sections

Colours are CSS variables at the top of `src/index.css` (`--primary`, `--primary-light`, `--gold`).
