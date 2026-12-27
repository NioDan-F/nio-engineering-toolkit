"""Headless Qt smoke and interaction tests."""
import os
import unittest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from PySide6.QtWidgets import QApplication
from nio_toolkit.app import MainWindow, number


class GuiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = QApplication.instance() or QApplication([])

    def setUp(self):
        self.window = MainWindow()

    def tearDown(self):
        self.window.close()
        self.window.deleteLater()
        self.app.processEvents()

    def test_all_pages_and_default_results(self):
        for index, button in enumerate(self.window.buttons):
            with self.subTest(index=index):
                button.click()
                page = self.window.stack.currentWidget()
                self.assertEqual(self.window.stack.currentIndex(), index)
                self.assertTrue(button.isChecked())
                self.assertTrue(page.copy_button.isEnabled())
                self.assertTrue(page.last_output)

    def test_invalid_input_and_reset(self):
        page = self.window.stack.widget(0)
        page.fields["a"].setText("abc")
        page.calculate()
        self.assertFalse(page.copy_button.isEnabled())
        self.assertIn("valid number", page.error.text())
        page.reset()
        self.assertTrue(page.copy_button.isEnabled())
        self.assertIn("408 W", page.last_output)

    def test_duplicate_quantities(self):
        page = self.window.stack.widget(0)
        page.choices["second"].setCurrentIndex(3)
        page.calculate()
        self.assertIn("different", page.error.text())

    def test_copy_and_invalidation(self):
        page = self.window.stack.widget(3)
        page.copy()
        self.assertEqual(self.app.clipboard().text(), page.last_output)
        page.choices["connection"].setCurrentIndex(1)
        self.assertFalse(page.copy_button.isEnabled())
        page.calculate()
        self.assertTrue(page.copy_button.isEnabled())

    def test_number_parser(self):
        self.assertEqual(number("0,47"), 0.47)
        for value in ("NaN", "inf", "1,2,3", ""):
            with self.subTest(value=value), self.assertRaises(ValueError):
                number(value)
