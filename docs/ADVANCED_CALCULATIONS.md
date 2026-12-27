# Advanced calculations — v0.7.0

All are simplified estimates, not certified engineering design calculations. Electrical safety, protection, cable/gear/shaft selection, hydraulic load holding and real working conditions are not inferred from these outputs.

- **Unit conversion:** SI factor conversion for length, area, mass, pressure, power, energy and flow. Temperature uses offset equations; below absolute zero is rejected. Horsepower is mechanical hp.
- **Solar yield:** rated array kWp = panel W × count/1000. Daily kWh = kWp × equivalent peak sun hours × performance ratio. 30-day energy assumes the same daily output. Use site-specific insolation and appropriate loss assumptions; shading, seasonal differences, weather and inverter limits are not separately modeled.
- **Lighting:** quantity = ceil(target average maintained illuminance × area / (rated fixture lumens × UF × MF)). Average lux is estimated from rounded count. Supply justified UF and MF; it does not compute uniformity, glare, fixture layout or actual IES photometry. Reference: [BHEL illumination design specification, section 3](https://www.bhel.com/sites/default/files/pe-ts-427-558-e006-r0-1486723949.pdf).
- **Shaft power:** P(kW) = torque (N·m) × 2π × rpm / 60 / 1000. No losses.
- **Gear ratio:** driven teeth divided by driver teeth. Output speed = input speed / ratio (external single gear pair, speed magnitude).
- **Hydraulic cylinder:** cap area = π bore²/4, annular area = cap area − π rod²/4. Force = pressure × area and speed = flow/area, with SI conversions. Hydraulic power = pressure × flow. Equal pressure and flow inputs in either direction; friction, backpressure, buckling, transients, component ratings and relief settings are not modeled.

For the original models see [CALCULATIONS.md](CALCULATIONS.md).
