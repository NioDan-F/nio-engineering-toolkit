# Calculation reference

All values are positive and finite except reactive power may be zero. The GUI uses SI-derived units and displays six significant digits.

- **Ohm's law:** V = I R; P = V I. Any two of V, I, R, P determine the other two for a positive ideal resistive DC load.
- **AC power:** S = VI for single phase, or √3 VI for a balanced three-phase system using line-to-line voltage and line current. P = S PF. |Q| = S √(1 − PF²). Inputs are RMS, sinusoidal, 0 < PF ≤ 1. The tool does not distinguish inductive from capacitive loads.
- **DC voltage drop:** Rloop = 2ρL/A, ΔV = IRloop, Vload = Vs − ΔV, Ploss = I²Rloop. L is one-way length in m, A is each conductor's cross-section in mm², ρ is approximate resistivity in Ω·mm²/m at 20 °C (copper 0.0175, aluminium 0.0282). Assumes fixed current and equal return and supply conductors. Temperature, joints and reactive impedance are not modeled. Drops at or above the supply are rejected.
- **Resistor bank:** Rtotal = R/n (parallel) or nR (series), I = V/Rtotal, P = VI, power per resistor = P/n. Assumes identical ideal resistors and integer count 1–10,000. Does not compute component wattage ratings or cooling requirements.
- **Battery runtime:** Enominal = V × Ah, Edelivered = Enominal × usable fraction × efficiency, time = Edelivered/load, Iest = load/(V × efficiency). Fractions are in (0,1]; the GUI uses percentages. Voltage and load are constant. Not a battery selection or charging recommendation.

Numerical outputs are estimates; verify the model and inputs for the intended application.
