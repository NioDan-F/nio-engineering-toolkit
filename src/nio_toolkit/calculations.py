"""Pure, SI-based electrical calculations; no GUI dependencies."""
from math import isfinite, sqrt


def positive(value: float, name: str) -> float:
    if not isfinite(value) or value <= 0:
        raise ValueError(f"{name} must be a finite number greater than zero.")
    return value


def fraction(value: float, name: str) -> float:
    positive(value, name)
    if value > 1:
        raise ValueError(f"{name} must not exceed 1.")
    return value


def ohms_law(**known: float) -> dict[str, float]:
    """Solve positive DC resistive V, I, R and P from exactly two quantities."""
    if len(known) != 2 or not set(known) <= {"V", "I", "R", "P"}:
        raise ValueError("Select exactly two different electrical quantities.")
    for key, value in known.items():
        positive(value, key)
    v, i, r, p = (known.get(key) for key in ("V", "I", "R", "P"))
    if v is not None and i is not None:
        pass
    elif v is not None and r is not None:
        i = v / r
    elif v is not None and p is not None:
        i = p / v
    elif i is not None and r is not None:
        v = i * r
    elif i is not None and p is not None:
        v = p / i
    else:
        assert p is not None and r is not None
        v, i = sqrt(p * r), sqrt(p / r)
    assert v is not None and i is not None
    return {"V": v, "I": i, "R": v / i, "P": v * i}


def ac_power(voltage: float, current: float, power_factor: float,
             three_phase: bool = False) -> dict[str, float]:
    """Balanced sinusoidal AC; line-line voltage for three-phase."""
    positive(voltage, "Voltage")
    positive(current, "Current")
    fraction(power_factor, "Power factor")
    apparent = voltage * current * (sqrt(3) if three_phase else 1)
    return {"active_kw": apparent * power_factor / 1000,
            "apparent_kva": apparent / 1000,
            "reactive_kvar": apparent * sqrt(1 - power_factor**2) / 1000}


def dc_voltage_drop(voltage: float, current: float, length_m: float,
                    area_mm2: float, resistivity: float) -> dict[str, float]:
    """Two-wire DC, one-way length, identical conductors at fixed resistivity."""
    for name, value in (("Voltage", voltage), ("Current", current),
                        ("Length", length_m), ("Area", area_mm2),
                        ("Resistivity", resistivity)):
        positive(value, name)
    resistance = 2 * resistivity * length_m / area_mm2
    drop = current * resistance
    if drop >= voltage:
        raise ValueError("Calculated drop reaches supply voltage; check the inputs.")
    return {"resistance": resistance, "drop_v": drop,
            "drop_percent": drop / voltage * 100,
            "load_v": voltage - drop, "loss_w": current**2 * resistance}


def resistor_bank(voltage: float, resistance: float, count: int,
                  parallel: bool = True) -> dict[str, float]:
    """Identical ideal resistors connected fully in parallel or series."""
    positive(voltage, "Voltage")
    positive(resistance, "Resistance")
    if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= 10000:
        raise ValueError("Count must be an integer from 1 to 10000.")
    equivalent = resistance / count if parallel else resistance * count
    current = voltage / equivalent
    power = voltage * current
    return {"equivalent": equivalent, "current": current, "power": power,
            "per_resistor_w": power / count}


def battery_runtime(voltage: float, capacity_ah: float, load_w: float,
                    usable_fraction: float, efficiency: float) -> dict[str, float]:
    """Constant-power load, nominal voltage and user-supplied usable fraction."""
    positive(voltage, "Voltage")
    positive(capacity_ah, "Capacity")
    positive(load_w, "Load")
    fraction(usable_fraction, "Usable fraction")
    fraction(efficiency, "Efficiency")
    nominal = voltage * capacity_ah
    usable = nominal * usable_fraction * efficiency
    return {"nominal_wh": nominal, "delivered_wh": usable,
            "runtime_h": usable / load_w,
            "battery_current_a": load_w / (voltage * efficiency)}
