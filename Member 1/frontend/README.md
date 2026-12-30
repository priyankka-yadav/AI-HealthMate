# React + Vite

## Account API configuration

In development, account requests use the Vite `/api` proxy, which forwards to
`http://127.0.0.1:8003`. This keeps requests same-origin even if Vite starts on
port 5174 or another port. Set `VITE_ACCOUNT_API_PROXY_TARGET` in a local
frontend `.env.local` only if the backend uses a different address.

Disease prediction requests use the more specific `/api/disease` Vite proxy,
which forwards to `http://127.0.0.1:8000` by default. Set
`VITE_DISEASE_API_PROXY_TARGET` if the local Member 3 API uses another address.

Medicine and report requests similarly use `/api/medicine` and `/api/report`,
forwarding to ports 8002 and 8001. Their targets can be changed with
`VITE_MEDICINE_API_PROXY_TARGET` and `VITE_REPORT_API_PROXY_TARGET`.

For production, either set `VITE_ACCOUNT_API_URL` to the deployed API origin or
configure the web server to proxy `/api` to the API. When using a separate API
origin, set the backend `FRONTEND_ORIGINS` environment variable to the exact
frontend origin(s), comma-separated. Keep `DATABASE_URL` and a generated
`JWT_SECRET_KEY` in the backend environment; do not put secrets in frontend
variables.

For a single website origin in production, route `/api` from the web server to
the main FastAPI service and leave the service URL variables unset. The main
backend forwards `/api/disease`, `/api/report`, and `/api/medicine` to internal
services. Configure its `DISEASE_SERVICE_URL`, `REPORT_ANALYZER_SERVICE_URL`,
and `MEDICINE_SERVICE_URL` environment variables for the private service
addresses in the deployment. Keep those services private; the browser only
needs the website origin.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
