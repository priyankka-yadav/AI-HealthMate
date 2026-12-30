# Single URL Docker deployment

The root of this repository is the Docker build context. Configure the host to
build `backend/Dockerfile` from the repository root. The image builds the React
app and runs FastAPI; FastAPI serves both the built UI and every API route from
the same origin. React Router paths such as `/dashboard` fall back to the built
`index.html`. `/docs` and `/openapi.json` remain FastAPI endpoints.

The frontend already defaults to same-origin API requests in production. Do not
set the four `VITE_*_API_URL` values for this layout. Vite continues to use its
existing `/api` proxy during local development.

## Runtime environment

Configure these in the hosting provider's service settings. Do not add real
values to this repository or to a Docker build argument.

| Variable | Required value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string from the database provider. |
| `JWT_SECRET_KEY` | Random secret with at least 32 bytes. |
| `MEDICAL_VAULT_STORAGE_PATH` | A persistent disk mount path if the host provides one, such as `/var/data/medical-vault`. Without a persistent disk, vault files are lost when the container restarts or redeploys. |
| `FRONTEND_ORIGINS` | Not needed for the single-origin setup. If set, use the exact public origin, including `https://`. |
| `EASYOCR_MODEL_DIR` | `/opt/easyocr` (already set in the image). |
| `TESSERACT_CMD` | `/usr/bin/tesseract` (the executable is installed in the image and available on `PATH`). |
| `PORT` | Supplied by the host; the container binds to `0.0.0.0`. |

`DATABASE_URL` is also loaded from `backend/.env` for local development, but
`.env` files are excluded from the Docker build context. Keep secrets only in
the provider's secret settings. `FRONTEND_ORIGINS` retains localhost defaults
when unset for local development.

## Database setup

The app creates its existing base tables on startup. The two additive SQL
migrations are not run automatically; apply
`backend/migrations/001_add_city_to_users.sql` followed by
`backend/migrations/002_health_records_and_medical_vault.sql` once against the
target PostgreSQL database. The image includes these migrations, the blood-bank
JSON data, and `backend/import_blood_banks.py` for the one-time blood-bank
import. Do not run the import on every startup. Back up data before applying
migrations or importing records.

From the repository root, run the migrations in this order with `DATABASE_URL`
set to the target database connection string:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/migrations/001_add_city_to_users.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/migrations/002_health_records_and_medical_vault.sql
```

Run the blood-bank import only after the database tables exist. The container's
working directory is `/workspace/backend`, and this script expects that
directory so its `app` imports resolve:

```sh
python import_blood_banks.py
```

Use a one-off command or shell provided by the host with the deployed service's
`DATABASE_URL`. The script reads `/workspace/backend/data/chhattisgarh_blood_banks_v2.json`,
skips existing name/city matches, and inserts new rows as unverified.

## Free hosting limits

A free Docker web service can provide a public URL, but this image includes
PyTorch and EasyOCR and is not expected to fit reliably in a 256 MB runtime.
Image builds also install those large dependencies and fetch EasyOCR weights.
Measure the deployed service before relying on OCR or report uploads. Free
instances may sleep or restart, and their filesystems are ephemeral, so the
medical vault cannot be durable without persistent storage. Render currently
documents a 256 MB free web service and a free PostgreSQL database limited to
1 GB that expires after 30 days; those limits make it suitable only for a
temporary demo, not dependable storage or continuous service. See [Render's
free service limits](https://render.com/docs/free) and [Docker deployment
guide](https://render.com/docs/docker) for current details.

## Deployment steps

1. Choose a host that can build from the repository root with `backend/Dockerfile`
   and provide a public web-service URL. This repository has not been pushed or
   connected to a hosting account.
2. Create a PostgreSQL database and configure `DATABASE_URL` and
   `JWT_SECRET_KEY` in the service's secret settings.
3. Deploy the Docker service and confirm `/`, `/docs`, `/api/disease/health`,
   and `/api/medicine/health` on its public URL.
4. Apply the database migrations, perform the one-time blood-bank import, then
   verify authentication, prediction modes, report analysis/OCR, medicine
   search, hospital lookup, blood support, and vault persistence.
5. For durable vault uploads, attach persistent storage and configure
   `MEDICAL_VAULT_STORAGE_PATH`; free hosts commonly do not provide this.

No cloud resources have been created and the website is not deployed yet.
