import itertools
import math
import unittest

from nio_toolkit.calculations import (
    ohms_law, ac_power, dc_voltage_drop, resistor_bank, battery_runtime,
)


class ElectricalTests(unittest.TestCase):
    def test_all_ohm_pairs(self):
        expected = {"V": 24, "I": 4, "R": 6, "P": 96}
        for pair in itertools.combinations(expected, 2):
            with self.subTest(pair=pair):
                result = ohms_law(**{key: expected[key] for key in pair})
                for key, value in expected.items():
                    self.assertAlmostEqual(result[key], value)

    def test_ohm_invalid(self):
        for kwargs in ({"V": 0, "I": 1}, {"V": -1, "I": 1}, {"V": 1},
                       {"V": 1, "X": 2}, {"V": math.inf, "I": 2},
                       {"V": math.nan, "I": 2}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                ohms_law(**kwargs)

    def test_single_phase(self):
        result = ac_power(230, 10, 0.8)
        self.assertAlmostEqual(result["active_kw"], 1.84)
        self.assertAlmostEqual(result["apparent_kva"], 2.3)
        self.assertAlmostEqual(result["reactive_kvar"], 1.38)

    def test_three_phase(self):
        result = ac_power(400, 10, 1, True)
        self.assertAlmostEqual(result["active_kw"], 4 * math.sqrt(3))
        self.assertEqual(result["reactive_kvar"], 0)

    def test_invalid_power_factor(self):
        for pf in (0, -0.1, 1.1, float("nan")):
            with self.subTest(pf=pf), self.assertRaises(ValueError):
                ac_power(230, 10, pf)

    def test_dc_drop(self):
        result = dc_voltage_drop(24, 17, 5, 2.5, 0.0175)
        self.assertAlmostEqual(result["resistance"], 0.07)
        self.assertAlmostEqual(result["drop_v"], 1.19)
        self.assertAlmostEqual(result["load_v"], 22.81)
        self.assertAlmostEqual(result["drop_percent"], 1.19 / 24 * 100)
        self.assertAlmostEqual(result["loss_w"], 20.23)

    def test_invalid_drop(self):
        for args in ((24, 17, 5, 0, 0.0175), (1, 10, 100, 1, 0.0175)):
            with self.subTest(args=args), self.assertRaises(ValueError):
                dc_voltage_drop(*args)

    def test_parallel_dummy_load(self):
        result = resistor_bank(5, 0.47, 5)
        self.assertAlmostEqual(result["equivalent"], 0.094)
        self.assertAlmostEqual(result["current"], 5 / 0.094)
        self.assertAlmostEqual(result["per_resistor_w"], 25 / 0.47)

    def test_series_resistors(self):
        result = resistor_bank(24, 6, 4, False)
        self.assertAlmostEqual(result["equivalent"], 24)
        self.assertAlmostEqual(result["current"], 1)
        self.assertAlmostEqual(result["power"], 24)
        self.assertAlmostEqual(result["per_resistor_w"], 6)

    def test_invalid_resistor_count(self):
        for count in (0, -1, 2.5, True, 10001):
            with self.subTest(count=count), self.assertRaises(ValueError):
                resistor_bank(5, 1, count)

    def test_battery_runtime(self):
        result = battery_runtime(51.2, 100, 500, 0.8, 0.9)
        self.assertAlmostEqual(result["nominal_wh"], 5120)
        self.assertAlmostEqual(result["delivered_wh"], 3686.4)
        self.assertAlmostEqual(result["runtime_h"], 7.3728)
        self.assertAlmostEqual(result["battery_current_a"], 500 / (51.2 * 0.9))

    def test_invalid_battery(self):
        for usable, eff in ((0, 1), (1.1, 1), (1, 0), (1, 1.1)):
            with self.subTest(usable=usable, eff=eff), self.assertRaises(ValueError):
                battery_runtime(51.2, 100, 500, usable, eff)


if __name__ == "__main__":
    unittest.main()
