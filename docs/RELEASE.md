# Release guide

## Preview and verify locally

Run the app, review the five calculators and run the test suite. Inspect all files before publishing. Confirm the MIT copyright holder and the project name are correct. Do not publish proprietary work or secrets.

## Create a GitHub repository

Create a new empty repository named `nio-engineering-toolkit` at https://github.com/new. Start private if you want another review. Do not pre-create a README or license; both are already included.

In Command Prompt, from the project root:

```bat
git init -b main
git config user.name "YOUR_NAME"
git config user.email "YOUR_GITHUB_LINKED_EMAIL"
git add .
git status
git diff --cached --stat
git commit -m "feat: initial engineering toolkit preview"
git remote add origin https://github.com/YOUR_USERNAME/nio-engineering-toolkit.git
git push -u origin main
```

Replace placeholders yourself. Only switch the repository to Public after verification. Pin it on your profile once public.

## Build a Windows package

Run `setup_windows.bat`, then `build_windows.bat` on a Windows x64 machine. The script uses PyInstaller and creates an onedir build in `dist\NioEngineeringToolkit`. Launch the EXE in that folder; the other files in the folder are required.

The build is not verified on Windows in this preview. Test the whole folder on a clean target Windows installation. Review third-party license obligations, including Qt/PySide6, and supply required notices before public binary distribution. The MIT license here covers project-owned code, not all bundled libraries. Do not publish a package that has not been tested.

## Publish v0.1.0

After CI passes, update version and changelog as needed and commit. Tag the exact reviewed commit:

```bat
git tag -a v0.1.0 -m "Nio Engineering Toolkit v0.1.0"
git push origin v0.1.0
```

On GitHub, open Releases → Draft a new release → select tag v0.1.0. Use the changelog as release notes and mark it as a pre-release. GitHub automatically includes source archives. Attach a tested Windows ZIP only after license and security review. This project deliberately does not push to GitHub or publish releases automatically.

## Weekly maintenance

Create a specific issue, implement one improvement, test it, update docs and commit the actual work. A meaningful contribution history and reproducible releases are more useful for a portfolio than artificial activity.
