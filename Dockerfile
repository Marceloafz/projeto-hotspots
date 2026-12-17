FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
ENV REACT_APP_API=/api GENERATE_SOURCEMAP=false
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ .
COPY --from=web /web/build ./public
USER node
EXPOSE 5000
CMD ["sh", "-c", "node seed.js \"$SEED_PASSWORD\" && exec node server.js"]
