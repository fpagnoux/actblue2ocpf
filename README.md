# ActBlue → OCPF

Converts an [ActBlue](https://actblue.com) contributions CSV into
[OCPF](https://www.ocpf.us/)-ready TSV files, grouped by deposit
date.

Everything runs in the browser. Donor data never leaves your device.

> Heads up: this repo is purely vibe-coded with
> [Claude Code](https://claude.com/claude-code). Review before trusting it with a
> real filing.

## Use

1. Export contributions from ActBlue as a CSV.
2. Open the app, drop the CSV in.
3. Each deposit date shows its total, fees, net, and donation count. Click
   the download icon to get `YYYY-MM-DD-Actblue-check.txt` for that date.
4. Upload the TSV to OCPF.

## Develop

```sh
npm install
npm run dev      # Vite dev server on :5173
npm run build    # production build in dist/
npm run typecheck
```

Stack: Vite + React + TypeScript, [PapaParse](https://papaparse.com) for CSV.

## License

[AGPL-3.0-or-later](LICENSE).
