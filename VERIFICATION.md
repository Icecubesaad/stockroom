# Verification

Set `DATABASE_URL` to a PostgreSQL test database and apply migrations with `npm run db:deploy`. `npm test` runs HTTP-level functional tests. Build with `docker build -t stockroom .`. Runtime checks should cover `/health`, item creation, filtering, updating, valid and invalid adjustments, and deletion.
