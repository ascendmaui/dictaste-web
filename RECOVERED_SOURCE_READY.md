# Dictaste Recovered Source Handoff

Created: 2026-09-01

This repository is connected under the new GitHub account `ascendmaui`. The full recovered source is ready locally and in two verified Google Drive backups.

## Local recovered repository

- Path: `<local-recovery-workspace>/Dictaste-Recovered`
- Local Git branch: `main`
- Local Git HEAD: `81413b354ea16961c0974bcf7ea77a2336306705`
- Latest commit: `Add NVIDIA demo polish fallback`

## Verified backup bundle

- Local bundle: `<local-backup-archive>/source/Dictaste-Recovered.git.bundle`
- Bundle SHA-256: `542ddbf2681da1d94797d45f7a62e2837289185865dce644d20f46ec280af3ae`
- Source ZIP SHA-256: `31a7ad7ba10b39278fdf0a49bff1791030bf3db669ce6b4d71f23a0d41426249`

## Verified backup locations

- Primary encrypted cloud drive backup: `Dictaste Backups/Dictaste-Backup-2026-09-01-nvidia-demo`
- Secondary encrypted cloud drive backup: `Dictaste Backups/Dictaste-Backup-2026-09-01-nvidia-demo`

## Current blocker for direct Git push

GitHub app access is connected to `ascendmaui`, while local command-line Git credentials must also be authenticated as `ascendmaui` before running direct `git push` commands.

## Safe next command after CLI login

After `gh auth login` is completed for `ascendmaui`, run from the local recovered repo:

```bash
git remote set-url origin https://github.com/ascendmaui/dictaste-web.git
git push -u origin main:dictaste-recovered-2026-09-01
```

Then open a pull request from `dictaste-recovered-2026-09-01` into `main`.

## Security note

No plaintext API keys are committed. Store the NVIDIA demo key strictly as a server-side hosting environment variable named `NVIDIA_API_KEY` and rotate it periodically according to secret-management policy.
