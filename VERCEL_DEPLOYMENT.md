# Vercel deployment guide

SOC Nexus can be deployed to Vercel as a Vite single-page application with a Vercel Function serving the existing tRPC endpoint. The application runs in **mock-first demonstration mode** without integration secrets. This makes the dashboard, alert investigation, MCP tool testing, assistant, incident workflow, simulated approval, and reports available for a student demonstration.

## Vercel project settings

| Setting | Value |
| --- | --- |
| Framework preset | `Other` |
| Root directory | `./` |
| Install command | `pnpm install --frozen-lockfile` |
| Build command | `pnpm run build:client` |
| Output directory | `dist/public` |
| Node.js version | 22.x |

The `vercel.json` file carries these build settings and adds the SPA rewrite required for direct links such as `/alerts/1024`.

## Before pressing Deploy

1. Commit and push the Vercel-specific files (`api/trpc/[trpc].ts`, `vercel.json`, `VERCEL_DEPLOYMENT.md`, and the updated `package.json`/`vite.config.ts`) to the `main` branch of `jeevicyber28/soc-nexus`.
2. In Vercel, select **Add New → Project**, import `jeevicyber28/soc-nexus`, and confirm the settings in the preceding table.
3. Do not add Manus platform credentials to Vercel. Use the site in mock-first mode unless you have separately provisioned the required database, OAuth, storage, and vendor integration services.
4. Click **Deploy** and then check `/`, `/alerts`, `/alerts/1024`, `/incidents`, `/mcp-tools`, and `/reports` on the generated Vercel domain.

## Optional environment configuration

The Vercel deployment does not require secrets for mock mode. A production rollout with real integrations must add its own managed database, independent authentication provider, and server-side integration keys. The current Manus OAuth and storage values are platform-specific and should not be copied to Vercel.

## Verification

The Vercel configuration uses a root-level `api/trpc/[trpc].ts` serverless entrypoint, while Vercel serves the Vite output from `dist/public`. This follows Vercel’s documented Node.js Function layout and SPA rewrite approach. [1] [2]

## References

[1]: https://vercel.com/docs/functions/runtimes/node-js "Using the Node.js Runtime with Vercel Functions"
[2]: https://vercel.com/docs/frameworks/frontend/vite "Vite on Vercel"
