# Nio Engineering Toolkit — Web Edition

The React + TypeScript + Vite edition implements the five v0.1.0 electrical calculator models in the browser with a responsive layout. It does not require a backend, sign-in, or API key. The original Python desktop application remains at the repository root.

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

## Publishing

In the repository settings, select **Pages → Build and deployment → Source → GitHub Actions**. The `.github/workflows/web.yml` workflow tests and builds the website for pull requests and pushes to main. Only pushes to main or a manual workflow run on main deploy to Pages after the web checks succeed. The Python desktop CI remains separate.

Deployment URL: https://niodan-f.github.io/nio-engineering-toolkit/

## Calculations and scope

Each model mirrors the original project's documented idealized calculations. See [calculation reference](../docs/CALCULATIONS.md). The tests cover all six Ohm combinations, AC, DC drop, resistor bank, battery runtime, parsing, and default values. This is an estimation tool, not a certified design or equipment-selection tool.

## License

MIT for project-owned code; dependencies retain their respective licenses.
