# Portfolio Demo Deployment

This guide describes the deployment setup for the public web demo. It does not deploy the mobile application.

## Services

- **Frontend:** Netlify, using the Next.js adapter.
- **API and PostgreSQL:** Railway, in the same Railway project so the API can connect to the database privately.

## Netlify frontend

Connect the repository to Netlify and configure:

- Base directory: repository root (`/`).
- Package directory: `apps/frontend`.
- Build command: `yarn build --filter=frontend...` (also set in `netlify.toml`).
- Leave the publish directory to the Next.js adapter's automatic configuration.

Set these variables for the production build:

- `NEXT_PUBLIC_API_URL`: the public HTTPS URL of the Railway API, with no trailing slash.
- `NEXT_PUBLIC_DEMO_MODE`: `true` to show the public demo data notice.

`NEXT_PUBLIC_API_URL` is embedded in the frontend bundle at build time. Redeploy the frontend after changing it.

## Railway API and database

Create a PostgreSQL service and an API service in the same Railway project. Keep the API service's source root at the repository root so Yarn workspaces and `packages/core` are available.

Configure the API service:

- Build command: `yarn workspace backend db:generate && yarn build --filter=backend...`
- Pre-deploy command: `yarn workspace backend db:migrate:deploy && yarn workspace backend db:seed`
- Start command: `yarn workspace backend start:prod`
- Healthcheck path: `/health`
- Watch paths: `apps/backend/**`, `packages/core/**`, `packages/typescript-config/**`, `package.json`, `yarn.lock`, and `turbo.json`.

Set these API variables:

- `DATABASE_URL`: reference the PostgreSQL service's private `DATABASE_URL` variable.
- `JWT_SECRET`: a unique random secret with at least 32 characters. Do not use the sample value.
- `FRONTEND_URL`: the exact production frontend origin, for example `https://your-site.netlify.app`. Multiple exact origins can be comma-separated.
- `NODE_ENV`: `production`.
- `PORT`: leave to Railway to provide.

The seed uses `skipDuplicates`, so it can be run on each release without duplicating the demonstration records. It only adds the sample barber, services, and professionals; it does not clear user accounts or appointments.

## Demo data safety

Use a dedicated PostgreSQL database for the portfolio demo. The seeded barber account is public by design and can view customer contact details and cancel appointments for that barber. Keep the demo database limited to synthetic information; the frontend notice asks visitors to use fictitious contact details.

Do not point this deployment at a production barbershop database. Do not put secrets in `netlify.toml`, `railway.toml`, or this guide.

## Railway dashboard setup

Configure the build, pre-deploy, start, and healthcheck commands in the Railway service settings. Railway's legacy `railway.toml` and `railway.json` configuration path is deprecated for new services; see [Railway Config as Code](https://docs.railway.com/config-as-code).

Keep PostgreSQL private and expose only the API service. Create the Netlify site first so its production origin is known, then set that exact origin as `FRONTEND_URL` before deploying the API. Once Railway provides the API's public HTTPS domain, set it as `NEXT_PUBLIC_API_URL` in Netlify and trigger a frontend build. Because this variable is embedded at build time, changing it requires a new frontend build.
