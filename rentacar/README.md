# RENTACAR — Full-Stack Luxury Car Rental Platform

Designed & Developed by **Abdullo Rajabzoda**

## Architecture

- `/src` + `/server.ts`: Live full-stack platform running on Vite + React + TypeScript + Three.js + Express REST API + Swagger (`/api/docs`).
- `/rentacar/backend`: Modular NestJS + PostgreSQL + Prisma ORM + Swagger backend source ready for standalone PostgreSQL deployment.

## Standalone NestJS + PostgreSQL Setup (`/rentacar/backend`)

1. Configure `/rentacar/backend/.env` from `/rentacar/backend/.env.example`:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/rentacar?schema=public"
   JWT_SECRET="replace-with-strong-secret"
   JWT_REFRESH_SECRET="replace-with-strong-refresh-secret"
   SEED_ADMIN_EMAIL="admin@rentacar.com"
   SEED_ADMIN_PASSWORD="replace-with-admin-password"
   ```
2. Install dependencies & push Prisma schema:
   ```bash
   cd rentacar/backend
   npm install
   npx prisma migrate dev --name init
   npx prisma db seed
   npm run start:dev
   ```
3. Open Swagger API Documentation at `http://localhost:4000/api/docs`.
