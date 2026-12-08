# syntax=docker/dockerfile:1
FROM eclipse-temurin:21-jdk-alpine AS build

RUN apk add --no-cache maven
ARG GIT_SHA=local
WORKDIR /app
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -DskipTests dependency:go-offline
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine

ARG GIT_SHA=local
WORKDIR /app
RUN apk add --no-cache curl
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
LABEL org.opencontainers.image.revision=$GIT_SHA
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s --retries=12 \
    CMD curl -fsS http://127.0.0.1:8080/api/v1/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
