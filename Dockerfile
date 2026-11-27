# ---------- 1) ติดตั้ง dependencies ----------
FROM node:24-alpine AS deps
WORKDIR /app
# ค่าหลอกไว้ให้ prisma generate ผ่านตอน build (ไม่ได้ต่อ DB จริง)
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

# ---------- 2) migrate: ใช้รัน prisma migrate deploy ก่อนแอปเริ่ม ----------
FROM deps AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

# ---------- 3) build แอป ----------
FROM deps AS builder
COPY . .
RUN npx prisma generate && npm run build

# ---------- 4) image สำหรับรันจริง (เล็ก ไม่มี devDependencies) ----------
FROM node:24-alpine AS runner
LABEL org.opencontainers.image.source="https://github.com/ohmiler/pg-webapp-demo"
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
CMD ["node", "server.js"]
