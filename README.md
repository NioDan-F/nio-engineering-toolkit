# Nio Engineering Toolkit

A desktop toolkit for practical electrical calculations, built with Python and Qt (PySide6).

**Web Edition:** 0.22.0 · **Desktop:** 0.1.0 · Early preview · MIT licensed source code

Nio Engineering Toolkit aims to make repetitive engineering calculations quick, transparent and easy to check. It runs locally without an account, API key or internet connection after installation.

## Web Edition

[Open the online toolkit](https://niodan-f.github.io/nio-engineering-toolkit/) — no installation required. All calculations run in your browser; inputs are not sent to a server.

The React + TypeScript + Vite Web Edition includes 49 engineering calculators plus a unit converter, read-only Modbus diagnostics and seven advanced modules, Vietnamese/English interface, local history, CSV export, print-to-PDF, offline PWA support. The original Desktop 0.1.0 calculators remain available, alongside an optional Python Modbus command-line tool.

For local web development (Node.js 22.12+):

```sh
cd web
npm ci
npm run dev
```

Run `npm test` and `npm run build` in that directory. The web app uses a service worker for offline use after a successful first online load; install availability depends on the browser. GitHub Actions tests and builds the site after pushes to main and deploys successful builds to GitHub Pages. See [web documentation](web/README.md).

## Interactive Engineering Studio (v0.22.0 preview)

**58 tools and modules**: 49 calculators, eight-category unit converter, Modbus diagnostics, and seven advanced modules.

- Electrical, electronics, PV/lighting, mechanical, vibration and automation calculations.
- DC Circuit Editor: drag resistors, connect terminals, inspect DC branch values and undo/redo; one ideal source, up to 29 resistors.
- Lighting Studio: drag individual fixtures and see a live sampled direct illuminance heatmap; no IES photometry.
- Solar Studio: drag PV modules between strings, STC string values, linear cold Voc estimate and entered limit margins; no compatibility certification.
- Vibration Analyzer: local single-column or uniform time/value CSV, waveform, radix-2 FFT, peak markers, AC RMS, zoom, pan and sample cursor.
- Register Decoder: 16-bit hexadecimal words to 32-bit signed, unsigned, IEEE 754 float and binary with four byte orders.
- PID Simulator: bounded output and first-order process step response with parameter sliders and plot cursor (simulation only).
- Numeric sliders paired with exact inputs; electrical waveforms, interactive mechanical diagrams and conceptual calculation maps.
- Three studios support named local designs, JSON import/export, undo/redo and fullscreen.
- Project Manager: local named projects, notes, attached calculation snapshots, backup/import JSON, CSV, native XLSX and browser print/PDF reports.

See [Engineering modules and architecture](docs/WORKSPACE.md) for formulas, file formats, scope and limitations. This is an experimental preview, not certified engineering software.

## Engineering Workspace (v0.8.0)

Dashboard, persistent favorites, collapsible sidebar, Vietnamese/English search (Ctrl/Cmd+K), system/light/dark themes, live calculation previews and technical diagrams. Save calculations explicitly to history. New industrial calculators: motor running current, theoretical power-factor compensation, transformer rated current and 4–20 mA scaling. These are educational estimates, not equipment or protection selection.

## Features

Web-only additions: PV yield, average illuminance, shaft power, gear ratio, ideal hydraulic cylinder, eight unit-conversion categories, local history (last 100), CSV and print/PDF reporting. See [advanced calculation reference](docs/ADVANCED_CALCULATIONS.md).

Read-only Modbus FC03/04: RTU through Web Serial where supported; TCP/RTU through the optional local CLI. See [Modbus guide](docs/MODBUS.md).


| Calculator | Inputs | Results |
| --- | --- | --- |
| Ohm's law | Any two of V, I, R, P | Voltage, current, resistance, power |
| AC power | RMS voltage/current, power factor, phase | kW, kVA, kvar |
| DC voltage drop | Voltage, current, one-way distance, area, material | Drop, loss, loop resistance |
| Resistor bank | Voltage, resistance, count, series/parallel | Equivalent resistance, current, total and per-resistor power |
| Battery runtime | Voltage, Ah, load, usable fraction, efficiency | Wh, estimated runtime and battery current |

Each page includes example inputs, visible units, formula/assumption notes, input validation, and clipboard export. Decimal commas and decimal points are accepted; thousands separators are not supported.

![Application preview](docs/preview.png)

## Quick start (Windows)

Install Python 3.12 x64 from [python.org](https://www.python.org/downloads/) and enable its PATH option, then open Command Prompt in this project folder:

```bat
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -e .
.venv\Scripts\python -m nio_toolkit
```

Alternatively, double-click `setup_windows.bat` once, then use `run_windows.bat`.

On Linux/macOS:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -e .
.venv/bin/python -m nio_toolkit
```

Python 3.10+ is declared; Python 3.12 is the recommended baseline. Platform support is subject to the installed Qt version. Windows and macOS have not been manually verified for this preview.

## Example: DC resistor bank

Five ideal 0.47 Ω resistors in parallel on a 5 V supply give approximately 0.094 Ω, 53.19 A, 265.96 W total and 53.19 W per resistor. These are theoretical electrical quantities, not a recommendation to assemble or energize a load.

## Run tests

```bat
.venv\Scripts\python -m unittest discover -s tests -v
```

Tests cover all six Ohm's law input pairs, AC formulas, DC conductor losses, resistor banks, battery estimates, invalid values and GUI actions. GitHub Actions runs the suite on Windows and Linux.

## Project structure

```text
src/nio_toolkit/       application and pure calculation module
tests/                 calculation and Qt interaction tests
web/                   responsive React / TypeScript Web Edition
docs/                  preview, calculations and release instructions
.github/               CI, issue templates and PR template
setup_windows.bat      create a local virtual environment
run_windows.bat        launch the desktop app
build_windows.bat      create a Windows distribution
```

## Scope & safety

This is an early-stage educational and estimation tool, not a certified engineering design tool. The calculations assume idealized systems and do not account for all real installation conditions, tolerances, thermal limits, overload protection or regulatory requirements. Use applicable standards and qualified engineering review for actual equipment selection or electrical work.

Detailed assumptions: [calculation reference](docs/CALCULATIONS.md).

## Contributing

Issues, tests, documentation fixes and small improvements are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Development priorities are tracked in [ROADMAP.md](ROADMAP.md).

## Releases

See [docs/RELEASE.md](docs/RELEASE.md) for the Windows package and GitHub release process. Source and the project-owned code are MIT licensed. Qt/PySide6 and other redistributed dependencies have separate licenses; review their terms and required notices before distributing binaries.

## License

[MIT](LICENSE). No third-party credentials or employer data are required.
