FROM maven:3.9-eclipse-temurin-21 AS build
ARG GIT_SHA=local
WORKDIR /app
COPY pom.xml .
RUN mvn -B -DskipTests dependency:go-offline
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
ARG GIT_SHA=local
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
LABEL org.opencontainers.image.revision=$GIT_SHA
ENTRYPOINT ["java", "-jar", "/app/app.jar"]