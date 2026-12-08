# syntax=docker/dockerfile:1
FROM node:24-alpine AS build

ARG GIT_SHA=local
ARG VITE_BASE_PATH=/prestamos/
ARG VITE_API_BASE_URL=/prestamos-api/api/v1
ARG VITE_ROUTER_BASENAME=
ENV VITE_BASE_PATH=$VITE_BASE_PATH \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_ROUTER_BASENAME=$VITE_ROUTER_BASENAME

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

ARG GIT_SHA=local
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html/
LABEL org.opencontainers.image.revision=$GIT_SHA
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
    CMD wget -q --spider http://127.0.0.1/ || exit 1
