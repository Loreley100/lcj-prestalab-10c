FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_BASE_PATH=/prestamos/
ARG VITE_API_BASE_URL=/prestamos-api/api/v1
ARG VITE_ROUTER_BASENAME=
ENV VITE_BASE_PATH=$VITE_BASE_PATH \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_ROUTER_BASENAME=$VITE_ROUTER_BASENAME

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html/prestamos/
COPY --from=build /app/dist /usr/share/nginx/html/test/prestamos/
