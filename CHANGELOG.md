# Changelog

## 0.22.0 — 2026-12-27 (Interactive Studio preview)

- Numeric sliders plus exact entry across calculators, conceptual calculation maps, interactive mechanical motion and live electrical waveforms.
- Drag-and-connect DC circuit editor with ideal resistive nodal analysis, short detection and branch inspection.
- Drag individual fixtures on a direct-light floor plan; drag PV modules between strings with individual voltage margins.
- FFT/PID zoom, pan and cursor with original sample readout.
- Named local designs, JSON exchange, undo/redo, fullscreen and bilingual UI.
- Follow-up web fix: pointer-based PV dragging (mouse and touch), outward wire terminal routing and rounded coordinate fields.
- Desktop and existing tools retained; experimental preview, not validated engineering design software.

## 0.15.0 — 2026-12-27 (Super App preview)

- Added 35 calculators across electrical, electronics, solar, mechanics and vibration.
- Added seven modules: DC resistor lab, direct illuminance grid, solar string designer, FFT CSV analyzer, register decoder, PID simulation and local project manager.
- Added native XLSX export, project JSON backup/import and grouped navigation with category search.
- Expanded calculation and model tests. The v0.9–v0.15 roadmap is delivered as a combined preview; remaining advanced capabilities are explicitly deferred.


## 0.8.0 — 2026-12-27 (Engineering Workspace)

- Dashboard with category cards, recent history and persistent favorites.
- Light/dark/system themes, collapsed navigation, responsive design and Ctrl/Cmd+K search.
- Live previews, explicit save to history, circuit diagrams and same-unit comparative charts for selected tools.
- Motor current, power factor compensation, transformer rated current and 4–20 mA scaling.
- Expanded tests; original desktop and Modbus remain unchanged.

## 0.7.0 — 2026-12-27 (Web Edition)

- Vietnamese/English interface; default Vietnamese with persistent language selection.
- Unit conversion (8 categories), history (last 100), UTF-8 CSV and print/PDF reports.
- Added solar PV yield, lighting estimates, shaft power, gear ratio and hydraulic cylinder calculators.
- Responsive mobile navigation, PWA manifest and versioned offline service worker.
- Read-only Modbus FC03/04 frame generator, RTU CRC decoder, Web Serial one-shot read and optional local Python RTU/TCP CLI.
- Expanded tests and references. Original desktop GUI kept at v0.1.0.

Hardware connections and independent engineering compliance have not been validated. Intermediate roadmap versions were delivered together, not published individually.

## 0.2.0 — 2026-12-27 (Web Edition)

- Added a responsive React, TypeScript and Vite browser application.
- Ported all five electrical calculators with validation, formulas and copyable results.
- Added 23 web unit tests and a reproducible npm lockfile.
- Added GitHub Actions build, test and Pages deployment workflow.
- Preserved the v0.1.0 Python/PySide6 desktop application.

## 0.1.0 — 2026-12-27

Initial preview.

- Added five electrical calculator pages.
- Added positive-number and range validation, example reset and clipboard export.
- Added offline desktop interface, calculation reference and unit/GUI tests.
- Added GitHub Actions CI, contribution templates and Windows scripts.
