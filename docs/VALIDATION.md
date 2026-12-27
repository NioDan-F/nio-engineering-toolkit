# Validation — v0.1.0

Local validation performed using Python 3.12.16 and PySide6 6.12.1 on Linux x64 with the offscreen Qt platform.

- All 12 calculation test methods and 5 GUI test methods passed (17 total).
- All six Ohm's law input-pair combinations are covered by subtests.
- All five pages were instantiated and rendered; example values were checked.
- A Python wheel was built and installed successfully.
- Windows launch, Windows packaging and GitHub-hosted CI have not yet been run.
- No independent engineering certification or standards compliance assessment has been performed.

Reproduce with `python -m unittest discover -s tests -v` after installation.
