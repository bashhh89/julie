# DACK Proposal Command Center

Enterprise-ready Next.js application foundation for the DACK Proposal Command Center.

The current `/julie` app is a typed RFP Control Room interface with role-aware workflow behavior, audit-trail scaffolding, final package readiness, and a DACK-native Compliance Report foundation. Mock data is temporary development scaffolding; production data should come from future backend/API/database integration.

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Validation

```bash
npm run lint
npm run build
```

## Environment

Copy `.env.example` into the deployment environment and fill in real service values there. Do not commit real secrets.

`DATABASE_URL` is prepared for future backend work but is not consumed by the current app yet.

## Docker / Easypanel

This app builds with Next.js standalone output and can run in Docker:

```bash
docker build -t julie .
docker run --rm -p 3000:3000 --env-file .env.example julie
```

For Easypanel source deployment:

- Owner: `bashhh89`
- Repository: `julie`
- Branch: `main`
- Build Path: `/`
