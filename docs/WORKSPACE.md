# Engineering Workspace — Interactive Studio preview

## Architecture

```mermaid
flowchart LR
  UI[React workspace] --> CALC[Pure calculator models]
  UI --> LAB[Engineering lab models]
  UI --> MODBUS[Read-only Modbus frames]
  UI --> STORE[Browser local storage]
  STORE --> REPORT[CSV / XLSX / print / JSON]
  CALC --> TEST[Vitest]
  LAB --> TEST
  MODBUS --> TEST
```

No backend, account, API key or remote telemetry is needed for calculations. All data is processed in the browser. File parsing is performed locally. Local storage is not a secure vault, and browser data can be removed by the user or browser. Back up projects before clearing storage. Project import creates copies and never overwrites existing projects.

## Models

- The calculator catalog lists each equation, units, assumptions and input range. Positive or nonnegative inputs and finite output are validated. Results are estimates rather than certified engineering designs.
- Circuit Editor solves an ideal DC voltage source and up to 29 resistors. Wire-connected terminal groups are merged, then nodal conductance equations are solved with pivoting. Floating islands are marked; an ideal source short is rejected. No nonlinear devices, transients or general SPICE models.
- Lighting Designer uses a downward ideal Lambertian point source with intensity I(θ)=Φ cosθ/π. Horizontal-plane direct contribution is Φ h²/[π(h²+r²)²] times the entered maintenance factor. A 32×32 cell-centre grid estimates average, minimum, maximum and min/average (16×16 during moves). Fixtures may be individually placed or arranged in a generated grid. No IES, reflected contribution, glare or obstruction model; do not substitute for a verified lighting design.
- Solar Designer uses identical STC module Vmp/Imp, a linear Voc temperature coefficient, individually arranged strings and numerical margins to user-entered limits. Unequal nonempty strings do not report a combined operating current. It does not approve equipment compatibility; Isc, hot Vmp, per-input limits, protection and installation remain unmodeled.
- Bearing markers use pure rolling geometry, stationary outer ring and rotating inner ring. Characteristic frequencies are markers, not a diagnosis.
- PID uses fixed dt=0.02 s for 20 s with a first-order process dy/dt=(u-y)/τ, bounded output 0–100%, simple conditional integration and derivative of error. Not control-system commissioning or a tuning recommendation.
- Register Decoder interprets two hexadecimal 16-bit words using ABCD, BADC, CDAB or DCBA byte order. Device register maps determine the correct encoding. It doesn't communicate with equipment. Existing read-only Modbus RTU/TCP module remains separate.

## FFT CSV input

Input accepts 16–32768 samples, one numerical value per row or two columns (time in seconds, value), with optional header. Comma, semicolon, space and tab delimiters are accepted; use a decimal point. Two-column data must use positively increasing, approximately uniform time intervals (1% tolerance); sample rate is inferred. For single-column data use the entered sample rate.

The FFT uses the largest power-of-two prefix, subtracts the mean, optionally applies a Hann window and uses coherent-gain-corrected one-sided peak amplitudes. DC RMS is excluded. Frequency resolution is fs/N; peak markers are local amplitude maxima, not interpolated. Plots preserve min/max envelopes when downsampling; zoom, pan and cursor use the original samples/bins. Peak table uses full bins. No tachometer resampling, order tracking, automatic fault assessment, or multi-channel analysis.

## Studio design files

Circuit, lighting and solar studios each have up to 20 browser-local named designs, undo/redo history (40 edits) and a JSON file exchange using the nio-studio-v1 format. Imports validate the design type, object count, numeric limits and identifiers before replacing the current workspace. Saving the same name replaces that local design; export files for durable backup. Studio models are separate from calculation-history projects.

## Projects and reports

Save a calculation to history, create a named project, and attach one or more saved snapshots. Notes and entries are stored locally; entries remain even after clearing history. Up to 50 projects, 100 entries each, subject to browser storage quotas. Compare alternatives by attaching multiple runs of the same calculator. Reports include the inputs and results of each attachment. Export CSV or native XLSX (one worksheet, inline text and numeric cells) or use the print dialog for PDF. JSON backup contains project metadata and attachments, not the entire browser environment. Never include secrets in backups.

The original Python desktop GUI remains v0.1.0. The advanced workspace is Web-first; installation as a PWA and offline behavior depend on browser support. Physical Modbus, real mobile devices, and independent engineering/standards validation are outstanding.
