"""PySide6 desktop interface for the engineering toolkit."""
import sys
from math import isfinite
from PySide6.QtGui import QFont
from PySide6.QtWidgets import (
    QApplication, QComboBox, QFrame, QGridLayout, QHBoxLayout, QLabel,
    QLineEdit, QMainWindow, QPushButton, QScrollArea,
    QStackedWidget, QVBoxLayout, QWidget,
)
from . import __version__
from .calculations import ohms_law, ac_power, dc_voltage_drop, resistor_bank, battery_runtime

STYLE = """
QWidget { color: #e6edf7; font-size: 14px; }
QMainWindow, QWidget#base, QStackedWidget, QScrollArea, QWidget#scrollBody { background: #101722; }
QFrame#sidebar { background: #151f2e; border-right: 1px solid #293649; }
QFrame#panel { background: #182333; border: 1px solid #2c3c50; border-radius: 12px; }
QLabel { background: transparent; }
QLabel#brand { font-size: 23px; font-weight: 700; color: #7dd3fc; }
QLabel#heading { font-size: 30px; font-weight: 700; }
QLabel#section { font-size: 17px; font-weight: 600; }
QLabel#muted { color: #a8b8cd; }
QLabel#error { color: #fda4af; }
QLabel#value { color: #7dd3fc; font-size: 22px; font-weight: 700; }
QPushButton { background: #24354a; border: 1px solid #354b65; border-radius: 8px;
 padding: 10px 15px; text-align: center; font-weight: 600; }
QPushButton:hover { background: #304761; }
QPushButton:disabled { color: #62748a; background: #1b293a; }
QPushButton#primary { background: #7dd3fc; color: #102031; border: none; }
QPushButton#primary:hover { background: #a5e4ff; }
QPushButton#nav { text-align: left; padding: 13px 14px; background: transparent; border: 1px solid transparent; }
QPushButton#nav:hover { background: #23364d; }
QPushButton#nav:checked { color: #7dd3fc; background: #243c54; border: 1px solid #365a79; }
QLineEdit, QComboBox { background: #101b29; border: 1px solid #3a4f68; border-radius: 7px;
 padding: 10px; min-height: 18px; }
QLineEdit:focus, QComboBox:focus { border: 1px solid #7dd3fc; }
QComboBox QAbstractItemView { background: #19283a; selection-background-color: #345578; }
QScrollArea { border: none; }
QScrollBar:vertical { background: #101722; width: 9px; margin: 0; }
QScrollBar::handle:vertical { background: #41536b; border-radius: 4px; min-height: 28px; }
QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical { height: 0; }
QScrollBar::add-page:vertical, QScrollBar::sub-page:vertical { background: transparent; }
QToolTip { background: #24354a; color: #e6edf7; border: 1px solid #3a4f68; }
"""


def label(text, kind=""):
    item = QLabel(text)
    if kind:
        item.setObjectName(kind)
    item.setWordWrap(True)
    return item


def panel():
    widget = QFrame()
    widget.setObjectName("panel")
    layout = QVBoxLayout(widget)
    layout.setContentsMargins(20, 18, 20, 18)
    layout.setSpacing(12)
    return widget, layout


def number(text):
    """Use dot-decimals (or single comma decimal); no thousands separators."""
    raw = text.strip().replace(",", ".")
    try:
        value = float(raw)
    except ValueError as exc:
        raise ValueError("Enter a valid number (no thousands separators).") from exc
    if not isfinite(value):
        raise ValueError("Enter a finite number.")
    return value


def format_value(value):
    return f"{value:,.6g}"


TOOLS = [
    ("Ohm's law", "Solve any two of voltage, current, resistance and power.",
     "V = I × R   •   P = V × I", "Ideal positive DC resistive load."),
    ("AC power", "Calculate active, apparent and reactive power.",
     "S = V × I (1φ) or √3 × V × I (3φ); P = S × PF",
     "Sinusoidal AC; balanced three-phase loads. Reactive power shown as magnitude."),
    ("DC voltage drop", "Estimate conductor losses for a two-wire DC circuit.",
     "R = 2ρL / A   •   ΔV = I × R",
     "One-way length; equal conductors; fixed resistivity. Not a cable sizing or protection recommendation."),
    ("Resistor bank", "Estimate equivalent resistance, current and power.",
     "Rtotal = R / n (parallel) or R × n (series); P = V² / Rtotal",
     "Ideal equal resistors. Actual ratings, cooling, derating and wiring must be verified separately."),
    ("Battery runtime", "Estimate energy delivered and runtime at constant load.",
     "E = V × Ah   •   t = E × usable fraction × efficiency / load",
     "Nominal-voltage estimate only; ignores BMS cutoffs, temperature, aging and changing load."),
]


class CalculatorPage(QWidget):
    def __init__(self, index):
        super().__init__()
        self.index = index
        self.fields = {}
        self.choices = {}
        self.defaults = {}
        self.last_output = ""
        root = QVBoxLayout(self)
        root.setContentsMargins(30, 25, 30, 25)
        root.setSpacing(18)
        title, description, formula, note = TOOLS[index]
        root.addWidget(label(title, "heading"))
        root.addWidget(label(description, "muted"))

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        body = QWidget()
        body.setObjectName("scrollBody")
        body_layout = QVBoxLayout(body)
        body_layout.setContentsMargins(0, 0, 6, 0)
        body_layout.setSpacing(14)
        entry, entry_layout = panel()
        entry_layout.addWidget(label("Inputs", "section"))
        self.form = QGridLayout()
        self.form.setHorizontalSpacing(16)
        self.form.setVerticalSpacing(9)
        self.form.setColumnStretch(1, 1)
        entry_layout.addLayout(self.form)
        self.setup_inputs()
        actions = QHBoxLayout()
        calculate = QPushButton("Calculate")
        calculate.setObjectName("primary")
        calculate.clicked.connect(self.calculate)
        reset = QPushButton("Reset example")
        reset.clicked.connect(self.reset)
        actions.addWidget(calculate)
        actions.addWidget(reset)
        actions.addStretch()
        entry_layout.addLayout(actions)
        self.error = label("", "error")
        self.error.hide()
        entry_layout.addWidget(self.error)
        body_layout.addWidget(entry)

        output, out_layout = panel()
        output_header = QHBoxLayout()
        output_header.addWidget(label("Results", "section"))
        output_header.addStretch()
        self.copy_button = QPushButton("Copy results")
        self.copy_button.clicked.connect(self.copy)
        self.copy_button.setEnabled(False)
        output_header.addWidget(self.copy_button)
        out_layout.addLayout(output_header)
        self.result_grid = QGridLayout()
        self.result_grid.setHorizontalSpacing(20)
        self.result_grid.setVerticalSpacing(14)
        self.result_grid.setColumnStretch(0, 1)
        self.result_grid.setColumnStretch(1, 1)
        out_layout.addLayout(self.result_grid)
        body_layout.addWidget(output)
        reference, ref_layout = panel()
        ref_layout.addWidget(label("Formula", "section"))
        ref_layout.addWidget(label(formula))
        ref_layout.addWidget(label(note, "muted"))
        body_layout.addWidget(reference)
        body_layout.addStretch()
        scroll.setWidget(body)
        root.addWidget(scroll, 1)
        self.calculate()

    def field(self, key, caption, default):
        row = self.form.rowCount()
        control = QLineEdit(str(default))
        control.setAccessibleName(caption)
        control.returnPressed.connect(self.calculate)
        control.textChanged.connect(self.invalidate)
        self.form.addWidget(label(caption), row, 0)
        self.form.addWidget(control, row, 1)
        self.fields[key] = control
        self.defaults[key] = str(default)

    def choice(self, key, caption, options):
        row = self.form.rowCount()
        control = QComboBox()
        control.setAccessibleName(caption)
        for text, value in options:
            control.addItem(text, value)
        control.currentIndexChanged.connect(self.invalidate)
        self.form.addWidget(label(caption), row, 0)
        self.form.addWidget(control, row, 1)
        self.choices[key] = control

    def setup_inputs(self):
        idx = self.index
        if idx == 0:
            options = [("Voltage (V)", "V"), ("Current (A)", "I"),
                       ("Resistance (Ω)", "R"), ("Power (W)", "P")]
            self.choice("first", "First quantity", options)
            self.field("a", "First value", 24)
            self.choice("second", "Second quantity", options[1:] + options[:1])
            self.field("b", "Second value", 17)
        elif idx == 1:
            self.choice("phase", "System", [("Single-phase", False), ("Three-phase (balanced)", True)])
            self.field("v", "Voltage RMS (V; L-L for 3φ)", 230)
            self.field("i", "Line current RMS (A)", 10)
            self.field("pf", "Power factor (>0–1)", 0.85)
        elif idx == 2:
            self.field("v", "Supply voltage (V)", 24)
            self.field("i", "Current (A)", 17)
            self.field("l", "One-way length (m)", 5)
            self.field("a", "Conductor area (mm²)", 2.5)
            self.choice("rho", "Material (approx. at 20 °C)", [("Copper — 0.0175 Ω·mm²/m", 0.0175),
                         ("Aluminium — 0.0282 Ω·mm²/m", 0.0282)])
        elif idx == 3:
            self.choice("connection", "Connection", [("Parallel", True), ("Series", False)])
            self.field("v", "Applied voltage (V)", 5)
            self.field("r", "Each resistor (Ω)", 0.47)
            self.field("n", "Number of identical resistors", 5)
        else:
            self.field("v", "Nominal voltage (V)", 51.2)
            self.field("ah", "Capacity (Ah)", 100)
            self.field("w", "Load power (W)", 500)
            self.field("usable", "Usable capacity (%)", 80)
            self.field("eff", "System efficiency (%)", 90)

    def get(self, key):
        return number(self.fields[key].text())

    def selected(self, key):
        return self.choices[key].currentData()

    def evaluate(self):
        g, s = self.get, self.selected
        if self.index == 0:
            first, second = s("first"), s("second")
            if first == second:
                raise ValueError("Choose two different quantities.")
            data = ohms_law(**{first: g("a"), second: g("b")})
            names = [("Voltage", "V", "V"), ("Current", "I", "A"),
                     ("Resistance", "R", "Ω"), ("Power", "P", "W")]
        elif self.index == 1:
            data = ac_power(g("v"), g("i"), g("pf"), s("phase"))
            names = [("Active power", "active_kw", "kW"), ("Apparent power", "apparent_kva", "kVA"),
                     ("Reactive power", "reactive_kvar", "kvar")]
        elif self.index == 2:
            data = dc_voltage_drop(g("v"), g("i"), g("l"), g("a"), s("rho"))
            names = [("Voltage drop", "drop_v", "V"), ("Drop", "drop_percent", "%"),
                     ("Load voltage", "load_v", "V"), ("Loop resistance", "resistance", "Ω"),
                     ("Cable power loss", "loss_w", "W")]
        elif self.index == 3:
            count = g("n")
            if not count.is_integer():
                raise ValueError("Resistor count must be an integer.")
            data = resistor_bank(g("v"), g("r"), int(count), s("connection"))
            names = [("Equivalent resistance", "equivalent", "Ω"), ("Total current", "current", "A"),
                     ("Total power", "power", "W"), ("Power per resistor", "per_resistor_w", "W")]
        else:
            data = battery_runtime(g("v"), g("ah"), g("w"), g("usable") / 100, g("eff") / 100)
            names = [("Estimated runtime", "runtime_h", "h"), ("Nominal energy", "nominal_wh", "Wh"),
                     ("Delivered energy", "delivered_wh", "Wh"),
                     ("Estimated battery current", "battery_current_a", "A")]
        if not all(isfinite(v) for v in data.values()):
            raise ValueError("Result is outside the supported numeric range.")
        return [(name, format_value(data[key]), unit) for name, key, unit in names]

    def clear_results(self):
        while self.result_grid.count():
            item = self.result_grid.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        self.last_output = ""
        self.copy_button.setText("Copy results")
        self.copy_button.setEnabled(False)

    def invalidate(self):
        if hasattr(self, "result_grid"):
            self.clear_results()
            self.result_grid.addWidget(label("Inputs changed. Select Calculate.", "muted"), 0, 0, 1, 2)
            self.error.hide()

    def calculate(self):
        self.clear_results()
        self.error.hide()
        try:
            rows = self.evaluate()
        except (ValueError, OverflowError, ZeroDivisionError) as exc:
            self.error.setText(str(exc))
            self.error.show()
            self.result_grid.addWidget(label("No valid result.", "muted"), 0, 0, 1, 2)
            return
        for i, (name, value, unit) in enumerate(rows):
            card = QWidget()
            layout = QVBoxLayout(card)
            layout.setContentsMargins(0, 0, 0, 0)
            layout.setSpacing(3)
            layout.addWidget(label(name, "muted"))
            layout.addWidget(label(f"{value} {unit}", "value"))
            self.result_grid.addWidget(card, i // 2, i % 2)
        self.last_output = "\n".join([TOOLS[self.index][0]] + [f"{n}: {v} {u}" for n, v, u in rows])
        self.copy_button.setText("Copy results")
        self.copy_button.setEnabled(True)

    def reset(self):
        for key, value in self.defaults.items():
            self.fields[key].setText(value)
        for control in self.choices.values():
            control.setCurrentIndex(0)
        self.calculate()

    def copy(self):
        if self.last_output:
            QApplication.clipboard().setText(self.last_output)
            self.copy_button.setText("Copied")


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle(f"Nio Engineering Toolkit · v{__version__}")
        self.resize(1100, 850)
        self.setMinimumSize(780, 540)
        base = QWidget()
        base.setObjectName("base")
        self.setCentralWidget(base)
        layout = QHBoxLayout(base)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(0)
        sidebar = QFrame()
        sidebar.setObjectName("sidebar")
        sidebar.setFixedWidth(226)
        nav = QVBoxLayout(sidebar)
        nav.setContentsMargins(16, 24, 16, 20)
        nav.setSpacing(8)
        nav.addWidget(label("NIO", "brand"))
        nav.addWidget(label("Engineering Toolkit", "muted"))
        nav.addSpacing(22)
        nav.addWidget(label("ELECTRICAL", "muted"))
        self.stack = QStackedWidget()
        self.buttons = []
        for idx, item in enumerate(TOOLS):
            button = QPushButton(item[0])
            button.setObjectName("nav")
            button.setCheckable(True)
            button.clicked.connect(lambda checked=False, i=idx: self.select_page(i))
            self.buttons.append(button)
            nav.addWidget(button)
            self.stack.addWidget(CalculatorPage(idx))
        nav.addStretch()
        nav.addWidget(label("v0.1.0 · MIT", "muted"))
        nav.addWidget(label("Offline estimates only.", "muted"))
        layout.addWidget(sidebar)
        layout.addWidget(self.stack, 1)
        self.select_page(0)

    def select_page(self, index):
        self.stack.setCurrentIndex(index)
        for i, button in enumerate(self.buttons):
            button.setChecked(i == index)


def main():
    app = QApplication(sys.argv)
    app.setApplicationName("Nio Engineering Toolkit")
    app.setFont(QFont("Segoe UI", 10))
    app.setStyle("Fusion")
    app.setStyleSheet(STYLE)
    window = MainWindow()
    window.show()
    return app.exec()
