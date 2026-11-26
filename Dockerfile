# Stage 1: Build React + Tailwind frontend
FROM node:22-bookworm-slim AS client-builder
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Production server with Node.js + Playwright Chromium + Sharp
FROM node:22-bookworm-slim
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Install backend dependencies and Playwright Chromium with OS libraries
COPY server/package.json server/package-lock.json ./server/
RUN npm --prefix server ci --omit=dev && \
    npx --prefix server playwright install --with-deps chromium

# Copy backend source and built frontend assets
COPY server/src ./server/src
COPY --from=client-builder /app/client/dist ./client/dist

EXPOSE 4000

CMD ["node", "server/src/index.js"]
