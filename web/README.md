# Nio Engineering Toolkit — Web Edition

The v0.22.0 React + TypeScript + Vite edition contains 49 engineering calculators, a unit converter, Modbus diagnostics and seven advanced modules in the browser, with Vietnamese/English switching and responsive layout. It does not require a backend, sign-in, or API key. The original Python desktop application remains at the repository root.

## Interactive Studio

Use the circuit, lighting and solar modules to move objects, edit parameters and inspect live results. Save named designs on the current browser or export/import JSON. Mouse dragging is complemented by numeric coordinate fields or click-to-move controls for touch and keyboard use. Circuit scope is one ideal DC voltage source and resistors only; lighting uses ideal Lambertian direct illumination; solar compares entered limits without certification. Mechanical motion is illustrative, not a real-time machine simulation.

## Development

Install Node.js 22.12+ (or a newer supported LTS).

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production output is `dist/`. Vite uses relative asset paths for deployment under the repository Pages URL.

## Reports and offline use

Successful calculations are stored locally (last 100); history can be restored or exported to CSV. Print / PDF uses the browser print dialog (choose Save as PDF). CSV can be opened in Excel; individual calculations and project reports can also export native XLSX. No cloud synchronization.

Open the production site online first. After its service worker installs and cached assets are available, it can work offline. Use the browser install command if available, or its equivalent on your platform. A browser that does not support PWA installation can still use the website online.

For read-only Modbus, see [Modbus guide](../docs/MODBUS.md). TCP requires the local CLI; Web Serial is available only on some browsers.

## Publishing

In the repository settings, select **Pages → Build and deployment → Source → GitHub Actions**. The `.github/workflows/web.yml` workflow tests and builds the website for pull requests and pushes to main. Only pushes to main or a manual workflow run on main deploy to Pages after the web checks succeed. The Python desktop CI remains separate.

Deployment URL: https://niodan-f.github.io/nio-engineering-toolkit/

## Calculations and scope

Each model mirrors the original project's documented idealized calculations. See [calculation reference](../docs/CALCULATIONS.md). Tests cover the original electrical tools, new engineering models, unit conversions, Modbus frame validation, translations, parsing and defaults. This is an estimation tool, not a certified design or equipment-selection tool.

## License

MIT for project-owned code; dependencies retain their respective licenses.

See [workspace modules](../docs/WORKSPACE.md) for CSV input, local projects, and model limitations.
