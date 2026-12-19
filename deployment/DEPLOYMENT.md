# Render and Vercel deployment

This guide deploys the existing Spring Boot API to Render and the Vite SPA to Vercel. It does not configure or expose secret values.

## Render backend

1. In Render, create a **Web Service** from the GitHub repository `nithinsuryap/JEEVASYNC` and select `deploy/jeevasync-20261217`.
2. Select **Docker** as the runtime. Set **Root Directory** to `backend` and the **Dockerfile Path** to `Dockerfile`. The Docker build runs Maven and installs Tesseract plus English language data. Do not set separate build or start commands.
3. Set the Render health check path to `/api/v1/health`.
4. Add these environment variables in Render's environment settings:

   | Variable | Value |
   | --- | --- |
   | `SPRING_PROFILES_ACTIVE` | `tidb` |
   | `TIDB_HOST` | TiDB Cloud hostname only |
   | `TIDB_PORT` | `4000` |
   | `TIDB_NAME` | TiDB database name |
   | `TIDB_USERNAME` | TiDB username |
   | `TIDB_PASSWORD` | TiDB password |
   | `JWT_SECRET` | Random high-entropy secret, at least 32 bytes |
   | `CORS_ALLOWED_ORIGINS` | Exact Vercel site origin(s), comma-separated, no trailing slash |
   | `FRONTEND_URL` | Exact production Vercel site origin, no trailing slash |

   Render supplies `PORT`; Spring Boot binds to it. The TiDB profile keeps certificate and hostname verification enabled. Do not put credentials in the repository or deployment guide.

5. Before the first production start, verify the existing TiDB schema and Flyway history. Flyway is enabled by the application and may apply migrations that are not recorded as applied on startup; do not manually rerun or import migrations, and take a database backup before enabling the service.

The existing health endpoint is public and suitable for Render's health check. Render Free services sleep after inactivity, so the first request after a quiet period can have a cold-start delay.

## Vercel frontend

1. Import the same GitHub repository into Vercel and select branch `deploy/jeevasync-20261217`.
2. Set **Root Directory** to `frontend` and the framework preset to **Vite**. Use `npm run build` as the build command and `dist` as the output directory; install dependencies with `npm ci`.
3. Set the Vercel environment variable `VITE_API_BASE_URL` to the Render service origin followed by `/api/v1`, for example `https://<render-service>.onrender.com/api/v1`. Set it for Production and any Preview environments that need to call the backend, then redeploy.
4. Copy the exact Vercel production origin into Render's `CORS_ALLOWED_ORIGINS` and `FRONTEND_URL`. Add any fixed preview origin explicitly to `CORS_ALLOWED_ORIGINS`; wildcard origins are not supported by the current CORS configuration.

The frontend's Axios client already reads `VITE_API_BASE_URL`. `vercel.json` rewrites SPA paths to the Vite entry page so direct navigation and refreshes on React Router routes work.

## Production limitations and final checks

- Document uploads currently use `LocalDocumentStorageService`. Render's local filesystem is not durable across service replacement or redeploy, so private document storage is **not production-ready** until Cloudflare R2 is integrated and verified. Do not rely on the current local storage for user documents.
- Password reset currently sends mail through Spring's SMTP integration. Email is **not production-ready** until Brevo HTTPS API integration is completed. Configure `MAIL_*` only for an explicitly tested SMTP setup; setting `FRONTEND_URL` correctly does not make email delivery production-ready.
- Confirm Render reports the service healthy at `/api/v1/health`, then open the Vercel site, refresh a deep link such as `/login`, and verify API calls reach the Render URL without CORS errors. Test authentication and password reset only after the email provider is ready.
- Do not push or deploy these changes until the exact files to be staged have been reviewed and approved.
