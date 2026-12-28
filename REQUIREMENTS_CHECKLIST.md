# Requirements Checklist

Status is marked PASS only after actual verification (test run / manual check).
Test command: `npm test` (Jest + Supertest, separate test database).

| # | Requirement | Implementation | Test | Result | Status |
|---|---|---|---|---|---|
| 1 | Patient register/login | POST /api/auth/register, /login (authService) | auth.test.js | 62/62 tests passed | PASS |
| 2 | Doctor register with specialization required | Joi conditional + doctor_profiles | auth.test.js | | PASS |
| 3 | Unique email, bcrypt hash, no password_hash in responses | users.uq_users_email, bcrypt, safeUser | auth/doctors tests | | PASS |
| 4 | JWT auth + role-based access | middlewares/auth.js | security.test.js | | PASS |
| 5 | Search doctors by specialization + pagination | GET /api/doctors | doctors.test.js | | PASS |
| 6 | Patient view/update own profile, validation | /api/patients/me/profile | patients.test.js | | PASS |
| 7 | Doctor views patient only with ACCEPTED/COMPLETED | patientService + DB check | patients.test.js | | PASS |
| 8 | Appointment create REQUESTED, valid doctor/date, no status choice | appointmentService | appointments.test.js | | PASS |
| 9 | List own/assigned appointments, status filter, pagination | GET /api/appointments | appointments.test.js | | PASS |
| 10 | Accept/reject only assigned doctor, only from REQUESTED | conditional UPDATE | appointments.test.js | | PASS |
| 11 | Complete only from ACCEPTED and only with doctor notes | countNotes guard (422) | appointments/notes tests | | PASS |
| 12 | Email on request/accept/reject; failure never undoes update | notificationService notifySafely | appointments.test.js (email) | | PASS |
| 13 | Report upload PDF/JPG/JPEG/PNG, 5MB, title, signature check | multer + reportService.detectType | reports.test.js | | PASS |
| 14 | List/download/delete only own reports, file deleted | reportService ownership | reports.test.js | | PASS |
| 15 | Doctor notes: assigned doctor adds (ACCEPTED/COMPLETED), owner reads | noteService | notes.test.js | | PASS |
| 16 | Security: helmet, CORS, rate limit, validation, parameterized SQL, IDOR, mass assignment | app.js, middlewares, Joi stripUnknown | security.test.js | | PASS |
| 17 | Consistent response format + status codes | utils/response, errorHandler | all suites | | PASS |
| 18 | Normalized schema, FKs, indexes, RESTRICT deletes, transactions | database/schema.sql, migrations | globalSetup applies schema | | PASS |
| 19 | Swagger docs valid + UI loads | docs/swagger.yaml, /api-docs | security.test.js + YAML parse | | PASS |
| 20 | Postman collection with variables + auto-save scripts | docs/postman_collection.json | JSON parse | | PASS |
| 21 | README + .env.example complete | README.md, .env.example | manual review | | PASS |
| 22 | Docker + compose with MySQL, volume, healthcheck | Dockerfile, docker-compose.yml | not run (no Docker in build env); files reviewed | | NOT VERIFIED |

## Verification run (28 Dec 2026)
- MariaDB 10.11 local server; `npm test`: **7 suites, 62 tests, all passed**.
- `npm run migrate` applied 001_init.sql on fresh `clinic_management` DB.
- Server boot smoke: /health 200, /api-docs/ 200, register + doctors search OK.
- swagger.yaml parsed (OpenAPI 3.0.3, 14 paths); postman_collection.json parsed as valid JSON.
- Docker not executed: no Docker daemon in build environment.
