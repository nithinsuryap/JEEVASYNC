# Setup Guide (Windows)

## Prerequisites to install (all free)
| Tool | Check command (PowerShell) |
|---|---|
| JDK (see ADR-008) | `java -version` |
| Maven (or use the Maven wrapper generated in Phase 1) | `mvn -version` |
| Node.js LTS | `node -v` and `npm -v` |
| MySQL Server 8+ and MySQL Workbench | `mysql --version` |
| Git | `git --version` |
| Docker Desktop (needed in Phase 10 only) | `docker --version` |
| Tesseract OCR (needed in Phase 5 only, optional) | `tesseract --version` |

## Initialize the repository (PowerShell, inside the JEEVASYNC folder)
```powershell
git init -b main
git add .
git commit -m "docs: phase 0 planning and project skeleton"
```
Create an **empty** repository named `JEEVASYNC` on github.com (no README, no .gitignore, no license), then:
```powershell
git remote add origin https://github.com/<your-username>/JEEVASYNC.git
git push -u origin main
```
Make the repo **private** until you have checked that no secrets or personal documents are inside.

## Secrets
```powershell
Copy-Item .env.example .env
```
Edit `.env` and set real values. `.env` is git-ignored. Never paste its contents into chat or commits.

## Run commands
Added from Phase 1 onward.
