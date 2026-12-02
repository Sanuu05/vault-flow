FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Prisma 7 reads prisma.config.ts during generate; dummy URL avoids needing .env at build time
RUN DATABASE_URL="postgresql://postgres:postgres@localhost:5432/valtflow" npx prisma generate
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
EXPOSE 3001
CMD ["node", "dist/src/main.js"]