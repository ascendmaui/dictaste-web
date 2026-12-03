# Vercel Inventory

Last updated: 2026-09-01

## Production

- Website: `https://dictaste.com`
- Vercel project: `dictaste`
- Vercel project ID: `<redacted-in-private-ops-notes>`
- Vercel team ID: `<redacted-in-private-ops-notes>`
- Production deployment ID: `<redacted-in-private-ops-notes>`
- Production status: ready during inspection.
- Production deployment was not replaced.

## Legacy source link

- Git provider: GitHub
- Repository: `<legacy-github-account>/dictaste-web`
- Branch/ref: `main`
- Legacy repository access is unavailable; migrate Vercel git integration to `ascendmaui` after preview verification.

## Recovery data

- Dashboard and deployment recovery archives are stored offline outside the repository (`<offline-recovery-archive>/vercel-recovery`).
- A safe source-recovery deployment check confirmed Vercel needs to be re-linked to the active GitHub repository before redeploying.
- Secret values were not printed or committed.

## Next production step

Reconnect the Vercel project to a new healthy source repository only after the recovered source has been pushed and reviewed. Keep `dictaste.com` pointed at the current production deployment until the replacement web app is ready.

