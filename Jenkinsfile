pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timeout(time: 90, unit: 'MINUTES')
        timestamps()
    }

    parameters {
        choice(name: 'DEPLOY_ENV', choices: ['auto', 'test', 'prod'], description: 'Ambiente destino. "auto" resuelve por rama/JOB_NAME.')
    }

    environment {
        APP_NAME = 'prestalab'
        COMPOSE_FILE = 'docker-compose.yml'
    }

    stages {
        stage('Determinar ambiente') {
            steps {
                script {
                    def branch = (env.BRANCH_NAME ?: env.GIT_BRANCH ?: '').replaceFirst('^origin/', '').trim()
                    def requested = (params.DEPLOY_ENV ?: 'auto').trim()
                    def target = requested != 'auto' ? requested : branch
                    if (!target && env.JOB_NAME) {
                        def j = env.JOB_NAME.toLowerCase()
                        if (j.contains('prod')) { target = 'prod' }
                        else if (j.contains('test')) { target = 'test' }
                    }
                    if (target == 'test') {
                        env.APP_ENV = 'test'
                        env.CREDENTIAL_ID = 'prestalab-test-env'
                        env.EXPECTED_BRANCH = 'test'
                        env.VITE_BASE_PATH = '/test/prestamos/'
                        env.VITE_API_BASE_URL = '/test/prestamos-api/api/v1'
                        env.WEB_PUBLIC_PATH = '/test/prestamos/'
                    } else if (target == 'prod') {
                        env.APP_ENV = 'prod'
                        env.CREDENTIAL_ID = 'prestalab-prod-env'
                        env.EXPECTED_BRANCH = 'prod'
                        env.VITE_BASE_PATH = '/prestamos/'
                        env.VITE_API_BASE_URL = '/prestamos-api/api/v1'
                        env.WEB_PUBLIC_PATH = '/prestamos/'
                    } else {
                        error("No se pudo determinar ambiente (test/prod). Rama='${branch}', JOB_NAME='${env.JOB_NAME}', DEPLOY_ENV='${requested}'.")
                    }
                    if (branch && branch != env.EXPECTED_BRANCH) {
                        error("Rama '${branch}' no corresponde al ambiente '${env.APP_ENV}' (esperada '${env.EXPECTED_BRANCH}').")
                    }
                    env.IMAGE_TAG = (env.GIT_COMMIT ?: 'local').take(12)
                    env.GIT_SHA = env.IMAGE_TAG
                    echo "Ambiente=${env.APP_ENV} branch=${branch ?: '(sin rama)'} imageTag=${env.IMAGE_TAG} credentialId=${env.CREDENTIAL_ID}"
                }
            }
        }

        stage('Pruebas Maven') {
            agent {
                docker {
                    image 'maven:3.9-eclipse-temurin-21'
                    args '-v prestalab-m2:/root/.m2'
                    reuseNode true
                }
            }
            steps {
                dir('service') {
                    sh 'mvn -B -ntp test'
                }
            }
        }

        stage('Pruebas de migraciones (MySQL)') {
            steps {
                sh '''
                    set -eu
                    NET="prestalab-migrate-net-${BUILD_NUMBER}"
                    DB="prestalab-migrate-db-${BUILD_NUMBER}"
                    cleanup() {
                      docker rm -f "$DB" >/dev/null 2>&1 || true
                      docker network rm "$NET" >/dev/null 2>&1 || true
                    }
                    trap cleanup EXIT
                    docker network create "$NET" >/dev/null
                    docker run -d --name "$DB" --network "$NET" \
                      -e MYSQL_DATABASE=prestamos_test \
                      -e MYSQL_USER=prestamos_test \
                      -e MYSQL_PASSWORD=prestamos_test \
                      -e MYSQL_ROOT_PASSWORD=root \
                      mysql:8.0 >/dev/null

                    echo "Esperando MySQL..."
                    for i in $(seq 1 60); do
                      if docker exec "$DB" mysqladmin ping -h127.0.0.1 -uroot -proot --silent >/dev/null 2>&1; then
                        break
                      fi
                      sleep 2
                    done
                    docker exec "$DB" mysqladmin ping -h127.0.0.1 -uroot -proot --silent >/dev/null 2>&1

                    echo "Empaquetando servicio para prueba de migraciones..."
                    docker run --rm --network "$NET" \
                      -v "$WORKSPACE/service:/app" -v prestalab-m2:/root/.m2 -w /app \
                      maven:3.9-eclipse-temurin-21 \
                      mvn -B -ntp -DskipTests package >/dev/null

                    JAR=$(ls -1 "$WORKSPACE"/service/target/*.jar | head -n 1)
                    JAR_BASE=$(basename "$JAR")

                    run_app() {
                      local NAME=$1
                      docker run -d --name "$NAME" --network "$NET" \
                        -v "$WORKSPACE/service/target:/app:ro" \
                        -e SPRING_DATASOURCE_URL="jdbc:mysql://${DB}:3306/prestamos_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC" \
                        -e SPRING_DATASOURCE_USERNAME=prestamos_test \
                        -e SPRING_DATASOURCE_PASSWORD=prestamos_test \
                        -e SPRING_JPA_HIBERNATE_DDL_AUTO=validate \
                        -e SPRING_FLYWAY_ENABLED=true \
                        -e JWT_SECRET=migration-test-secret-migration-test-secret-32 \
                        -e JWT_ISSUER=prestalab-test \
                        -e JWT_AUDIENCE=prestalab-test \
                        -e PRESTALAB_SUPERADMIN_USERNAME=superadmin \
                        -e PRESTALAB_SUPERADMIN_PASSWORD=Test12345! \
                        -e PRESTALAB_ENCARGADO_USERNAME=encargado \
                        -e PRESTALAB_ENCARGADO_PASSWORD=Test12345! \
                        -e INVENTORY_BASE_URL=http://inventlab-test-api:8080 \
                        -e INVENTORY_INTEGRATION_KEY=test-key \
                        eclipse-temurin:21-jre \
                        java -jar "/app/${JAR_BASE}" >/dev/null
                      for i in $(seq 1 60); do
                        if docker run --rm --network "$NET" curlimages/curl:8.10.1 -fsS "http://${NAME}:8080/api/v1/actuator/health" | grep -q '"status":"UP"'; then
                          return 0
                        fi
                        sleep 2
                      done
                      echo "La app no quedo healthy (migraciones)" >&2
                      docker logs "$NAME" | tail -n 120 >&2 || true
                      return 1
                    }

                    APP1="prestalab-migrate-app1-${BUILD_NUMBER}"
                    echo "Aplicando migraciones Flyway V1-V6 sobre base vacia..."
                    run_app "$APP1"
                    docker rm -f "$APP1" >/dev/null

                    echo "Rearranque sobre esquema ya migrado (validate, sin migraciones pendientes)..."
                    APP2="prestalab-migrate-app2-${BUILD_NUMBER}"
                    run_app "$APP2"
                    docker rm -f "$APP2" >/dev/null

                    echo "Migraciones OK."
                '''
            }
        }

        stage('Frontend (npm ci, lint, test, build)') {
            agent {
                docker {
                    image 'node:22-alpine'
                    reuseNode true
                }
            }
            steps {
                dir('client') {
                    sh '''
                        set -eu
                        npm ci --no-audit --no-fund
                        npm run lint
                        npm run test
                        npm run build
                    '''
                }
            }
        }

        stage('Validación Compose') {
            steps {
                withCredentials([file(credentialsId: "${env.CREDENTIAL_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        GIT_SHA="$IMAGE_TAG" IMAGE_TAG="$IMAGE_TAG" \
                          docker compose --project-name "${APP_NAME}-${APP_ENV}" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" config --quiet
                    '''
                }
            }
        }

        stage('Construcción de imágenes') {
            steps {
                withCredentials([file(credentialsId: "${env.CREDENTIAL_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        GIT_SHA="$IMAGE_TAG" IMAGE_TAG="$IMAGE_TAG" \
                        VITE_BASE_PATH="$VITE_BASE_PATH" VITE_API_BASE_URL="$VITE_API_BASE_URL" VITE_ROUTER_BASENAME="" \
                          docker compose --project-name "${APP_NAME}-${APP_ENV}" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" build --pull
                    '''
                }
            }
        }

        stage('Despliegue') {
            steps {
                withCredentials([file(credentialsId: "${env.CREDENTIAL_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        GIT_SHA="$IMAGE_TAG" IMAGE_TAG="$IMAGE_TAG" \
                        VITE_BASE_PATH="$VITE_BASE_PATH" VITE_API_BASE_URL="$VITE_API_BASE_URL" VITE_ROUTER_BASENAME="" \
                          docker compose --project-name "${APP_NAME}-${APP_ENV}" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --remove-orphans
                    '''
                }
            }
        }

        stage('Smoke autenticado') {
            steps {
                withCredentials([file(credentialsId: "${env.CREDENTIAL_ID}", variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        WEB_ID=$(GIT_SHA="$IMAGE_TAG" IMAGE_TAG="$IMAGE_TAG" docker compose --project-name "${APP_NAME}-${APP_ENV}" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps -q web)
                        API_ID=$(GIT_SHA="$IMAGE_TAG" IMAGE_TAG="$IMAGE_TAG" docker compose --project-name "${APP_NAME}-${APP_ENV}" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps -q api)
                        [ -n "$WEB_ID" ] && [ -n "$API_ID" ]

                        echo "Esperando healthchecks..."
                        for i in $(seq 1 45); do
                          API_H=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$API_ID" 2>/dev/null || true)
                          WEB_H=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$WEB_ID" 2>/dev/null || true)
                          [ "$API_H" = "healthy" ] && [ "$WEB_H" = "healthy" ] && break
                          sleep 4
                        done
                        API_H=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$API_ID")
                        WEB_H=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$WEB_ID")
                        [ "$API_H" = "healthy" ] && [ "$WEB_H" = "healthy" ]

                        # Smoke HTTP interno (sin publicar puertos). No imprime secretos ni tokens.
                        docker run --rm --network "container:${WEB_ID}" curlimages/curl:8.10.1 -fsS "http://localhost${WEB_PUBLIC_PATH}" >/dev/null
                        docker run --rm --network "container:${API_ID}" curlimages/curl:8.10.1 -fsS "http://localhost:8080/api/v1/actuator/health" | grep -q '"status":"UP"'

                        # Login autenticado: lee credenciales del secret file SIN imprimirlas.
                        SMOKE_USER=$(grep -E '^PRESTALAB_SUPERADMIN_USERNAME=' "$ENV_FILE" | tail -n1 | cut -d= -f2-)
                        SMOKE_PASS=$(grep -E '^PRESTALAB_SUPERADMIN_PASSWORD=' "$ENV_FILE" | tail -n1 | cut -d= -f2-)
                        PAYLOAD=$(printf '{"username":"%s","password":"%s"}' "$SMOKE_USER" "$SMOKE_PASS")
                        LOGIN_CODE=$(printf '%s' "$PAYLOAD" | docker exec -i "$API_ID" sh -c "cat > /tmp/smoke.json && curl -sS -o /tmp/smoke.out -w '%{http_code}' -X POST http://localhost:8080/api/v1/auth/login -H 'Content-Type: application/json' --data @/tmp/smoke.json")
                        [ "$LOGIN_CODE" = "200" ] || { echo "Smoke login fallo HTTP ${LOGIN_CODE}"; exit 1; }
                        TOKEN=$(docker exec "$API_ID" sh -c "sed -n 's/.*\"accessToken\":\"\\([^\"]*\\)\".*/\\1/p' /tmp/smoke.out")
                        [ -n "$TOKEN" ] || { echo "Smoke login sin token"; exit 1; }
                        ME_CODE=$(docker exec "$API_ID" sh -c "curl -sS -o /dev/null -w '%{http_code}' http://localhost:8080/api/v1/auth/me -H 'Authorization: Bearer ${TOKEN}'")
                        docker exec "$API_ID" sh -c 'rm -f /tmp/smoke.json /tmp/smoke.out' >/dev/null 2>&1 || true
                        [ "$ME_CODE" = "200" ] || { echo "Smoke /auth/me fallo HTTP ${ME_CODE}"; exit 1; }
                        echo "Smoke autenticado OK (login + /auth/me)."
                    '''
                }
            }
        }
    }

    post {
        always {
            sh '''
                set +e
                docker ps -a --format '{{.Names}}' | grep '^prestalab-migrate-' | xargs -r docker rm -f >/dev/null 2>&1 || true
                docker network ls --format '{{.Name}}' | grep '^prestalab-migrate-net-' | xargs -r docker network rm >/dev/null 2>&1 || true
                true
            '''
        }
    }
}
