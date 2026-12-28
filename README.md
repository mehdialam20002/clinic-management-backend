# Clinic Management Backend API

Backend-only REST API for a clinic system with two roles — **PATIENT** and **DOCTOR**.
Patients manage a health profile, search doctors, request appointments, upload/download/delete
medical reports and read doctor notes. Doctors accept/reject/complete appointments, view patient
profiles only for ACCEPTED/COMPLETED appointments, and add notes (required before completion).

## Features
- JWT auth + bcrypt password hashing, role-based access control
- Doctor search by specialization with pagination
- Patient health profiles with doctor-access rules enforced in the service/DB layer
- Appointment lifecycle REQUESTED -> ACCEPTED/REJECTED -> COMPLETED (conditional updates, no race transitions)
- Email notifications (Nodemailer) that never undo a successful appointment operation
- Secure report uploads: PDF/JPG/JPEG/PNG, 5 MB, file-signature validation, unique stored names
- Doctor notes with ownership checks; completion blocked without notes
- Helmet, CORS, auth rate limiting, Joi validation, parameterized SQL, IDOR/mass-assignment protection
- Swagger/OpenAPI docs, Postman collection, Jest + Supertest suite, Docker

## Tech stack
Node.js 20+, Express, MySQL 8 (MariaDB 10.6+ also works), mysql2, Multer, JWT, bcrypt,
Nodemailer, dotenv, Joi, swagger-ui-express, Jest, Supertest. CommonJS throughout.

## Architecture
```
src/config/       database pool, mail transport, swagger loader
src/controllers/  HTTP handling only
src/services/     business logic + authorization rules
src/models/       parameterized SQL queries
src/routes/       route definitions + middleware wiring
src/middlewares/  auth, validation, upload, error handling
src/validators/   Joi schemas
src/utils/        ApiError, response/pagination helpers
src/constants/    roles, statuses, blood groups
database/         schema.sql + migrations/ + migrate.js
docs/             swagger.yaml, postman_collection.json
tests/            Jest + Supertest suites (separate test database)
uploads/reports/  stored report files (git-ignored)
```

## Prerequisites
- Node.js 20+, npm
- MySQL 8+ (or MariaDB 10.6+) running, with a user that can create databases

## Setup
```bash
npm install
cp .env.example .env   # fill in DB + JWT + SMTP values
```
Create the database user (example):
```sql
CREATE USER 'clinic'@'127.0.0.1' IDENTIFIED BY 'clinic_pass';
GRANT ALL PRIVILEGES ON clinic_management.* TO 'clinic'@'127.0.0.1';
GRANT ALL PRIVILEGES ON clinic_management_test.* TO 'clinic'@'127.0.0.1';
```
Run migrations (creates `DB_NAME` if needed and applies `database/migrations/*.sql`):
```bash
npm run migrate
```
Alternatively load `database/schema.sql` manually in MySQL.

## Run
```bash
npm start        # http://localhost:5000
npm run dev      # watch mode
```
- Health: `GET /health`
- API docs (Swagger UI): `http://localhost:5000/api-docs`

## Environment variables
See `.env.example`: `PORT, NODE_ENV, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME,
JWT_SECRET, JWT_EXPIRES_IN, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM,
UPLOAD_DIR, CORS_ORIGIN`. No real secrets are committed. If SMTP is not configured, mail
falls back to a log/json transport so the API still runs locally.

## Tests
```bash
npm test
```
Tests use a **separate test database** (`clinic_management_test` by default; override with
`TEST_DB_NAME`, `TEST_DB_USER`, `TEST_DB_PASSWORD`). Global setup drops/recreates it from
`database/schema.sql`, so never point it at production data. Email uses a json transport in
tests, including a simulated SMTP-failure test proving appointments still succeed.

## API summary
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | /api/auth/register | public | Register (doctor requires specialization) |
| POST | /api/auth/login | public | Login, returns JWT |
| GET | /api/doctors?specialization= | any auth | Search doctors, paginated |
| GET/PUT | /api/patients/me/profile | PATIENT | Own health profile |
| GET | /api/patients/:patientId/profile | DOCTOR | Only with ACCEPTED/COMPLETED appointment |
| POST | /api/appointments | PATIENT | Request appointment (REQUESTED) |
| GET | /api/appointments?status= | any auth | Own/assigned appointments, paginated |
| PATCH | /api/appointments/:id/accept | DOCTOR (assigned) | REQUESTED -> ACCEPTED |
| PATCH | /api/appointments/:id/reject | DOCTOR (assigned) | REQUESTED -> REJECTED |
| PATCH | /api/appointments/:id/complete | DOCTOR (assigned) | ACCEPTED -> COMPLETED, notes required |
| POST/GET | /api/appointments/:id/notes | DOCTOR / owner | Add / read doctor notes |
| POST | /api/reports | PATIENT | Upload one report (multipart: title + report) |
| GET | /api/reports | PATIENT | List own reports |
| GET | /api/reports/:id/download | PATIENT (owner) | Download report |
| DELETE | /api/reports/:id | PATIENT (owner) | Delete report + file |

Responses: `{ "success": true, "message": "...", "data": {} }` /
`{ "success": false, "message": "..." }` with proper HTTP status codes.

## Sample workflow
1. Register patient + doctor, log in, save both tokens.
2. `GET /api/doctors?specialization=Cardiology` with patient token.
3. Patient `POST /api/appointments` -> doctor gets email.
4. Doctor accepts -> patient gets email; doctor can now view patient profile.
5. Doctor adds a note; patient reads it; doctor completes the appointment.
6. Patient uploads, lists, downloads, deletes a report.

## Postman
Import `docs/postman_collection.json`. Variables: `baseUrl, patientToken, doctorToken,
patientId, doctorId, appointmentId, reportId` — register/login/create/upload requests
auto-save tokens and IDs via test scripts. For report upload, choose a local PDF/image file
in the form-data `report` field.

## File upload restrictions
One file per request, field name `report`, mandatory `title`, PDF/JPG/JPEG/PNG only,
max 5 MB, extension + MIME + actual file signature all validated, server-generated stored
filename, no absolute paths in responses, owner-only download/delete.

## Authentication
Send `Authorization: Bearer <JWT>` from register/login. Role comes from the signed token and
is re-checked per route; ownership is checked in services against the database.

## Security
Helmet headers, CORS allow-list via `CORS_ORIGIN`, auth rate limiting, Joi validation with
unknown-field stripping (mass-assignment safe), parameterized SQL only, generic login errors,
no password hashes/paths in responses, centralized error handling without stack traces in
production, secrets via environment variables.

## Docker
```bash
docker compose up --build
```
Starts MySQL 8 (persistent volume, healthcheck) + API (runs migrations, then server) on
port 5000. Change the placeholder passwords/JWT secret in `docker-compose.yml` first.

## Known limitations
- Local-disk report storage (swap `reportService` for S3 etc. in production).
- No refresh tokens / password reset (out of assignment scope).
- Email is fire-and-forget with logging; use a queue for guaranteed delivery at scale.
