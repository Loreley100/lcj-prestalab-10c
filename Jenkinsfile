pipeline {
    agent any
    options {
        disableConcurrentBuilds()
        timestamps()
        skipDefaultCheckout(true)
    }
    stages {
        stage('Rama') {
            steps {
                script {
                    def job = env.JOB_NAME
                    if (job != 'prestalab-test' && job != 'prestalab-prod') {
                        error('El job debe llamarse prestalab-test o prestalab-prod')
                    }
                    env.TARGET_ENV = job == 'prestalab-test' ? 'test' : 'prod'
                    env.ENV_FILE_ID = job == 'prestalab-test' ? 'prestalab-test-env' : 'prestalab-prod-env'
                    env.EXPECTED_DB = job == 'prestalab-test' ? 'prestamos_test' : 'prestamos_db'
                    env.EXPECTED_EDGE = job == 'prestalab-test' ? 'labconnect-test-edge' : 'labconnect-prod-edge'
                    env.EXPECTED_DB_NET = job == 'prestalab-test' ? 'labconnect-test-db' : 'labconnect-prod-db'
                }
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: "*/${env.TARGET_ENV}"]],
                    userRemoteConfigs: [[url: 'https://github.com/Loreley100/lcj-prestalab-10c.git']],
                    extensions: [[$class: 'CleanBeforeCheckout']]
                ])
                sh '''
                    set -eu
                    actual=$(git rev-parse HEAD)
                    found=no
                    for ref in "refs/remotes/origin/${TARGET_ENV}" "refs/remotes/origin/origin/${TARGET_ENV}"; do
                        if git rev-parse --verify --quiet "$ref" >/dev/null; then
                            if [ "$actual" = "$(git rev-parse "$ref")" ]; then
                                found=yes
                            fi
                        fi
                    done
                    test "$found" = yes
                '''
            }
        }
        stage('Imagenes') {
            steps {
                withCredentials([file(credentialsId: env.ENV_FILE_ID, variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        set +x
                        field() { grep -m1 "^$1=" "$ENV_FILE" | cut -d= -f2-; }
                        check() { if [ "$(field "$1")" != "$2" ]; then echo "env-mismatch $1"; exit 1; fi; }
                        check APP_ENV "$TARGET_ENV"
                        check DB_NAME "$EXPECTED_DB"
                        check EDGE_NETWORK "$EXPECTED_EDGE"
                        check DB_NETWORK "$EXPECTED_DB_NET"
                        check DB_HOST mysql
                        check WEB_ALIAS "prestalab-${TARGET_ENV}-web"
                        check API_ALIAS "prestalab-${TARGET_ENV}-api"
                        check JWT_ISSUER "prestalab-${TARGET_ENV}"
                        check INVENTORY_BASE_URL "http://inventlab-${TARGET_ENV}-api:8080"
                        grep -q REPLACE_ME "$ENV_FILE" && exit 1
                        unset APP_ENV EDGE_NETWORK DB_NETWORK WEB_ALIAS API_ALIAS IMAGE_TAG GIT_SHA \
                            VITE_BASE_PATH VITE_API_BASE_URL VITE_ROUTER_BASENAME \
                            DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD \
                            JWT_SECRET JWT_ISSUER JWT_AUDIENCE JWT_EXPIRATION_SECONDS \
                            PRESTALAB_SUPERADMIN_USERNAME PRESTALAB_SUPERADMIN_PASSWORD \
                            PRESTALAB_ENCARGADO_USERNAME PRESTALAB_ENCARGADO_PASSWORD \
                            INVENTORY_BASE_URL INVENTORY_INTEGRATION_KEY || true
                        export IMAGE_TAG="$(git rev-parse --short=12 HEAD)"
                        export GIT_SHA="$IMAGE_TAG"
                        docker compose -p "prestalab-${TARGET_ENV}" --env-file "$ENV_FILE" config --quiet
                        docker compose -p "prestalab-${TARGET_ENV}" --env-file "$ENV_FILE" build
                    '''
                }
            }
        }
        stage('Despliegue') {
            steps {
                withCredentials([file(credentialsId: env.ENV_FILE_ID, variable: 'ENV_FILE')]) {
                    sh '''
                        set -eu
                        set +x
                        unset APP_ENV EDGE_NETWORK DB_NETWORK WEB_ALIAS API_ALIAS IMAGE_TAG GIT_SHA \
                            VITE_BASE_PATH VITE_API_BASE_URL VITE_ROUTER_BASENAME \
                            DB_HOST DB_PORT DB_NAME DB_USER DB_PASSWORD \
                            JWT_SECRET JWT_ISSUER JWT_AUDIENCE JWT_EXPIRATION_SECONDS \
                            PRESTALAB_SUPERADMIN_USERNAME PRESTALAB_SUPERADMIN_PASSWORD \
                            PRESTALAB_ENCARGADO_USERNAME PRESTALAB_ENCARGADO_PASSWORD \
                            INVENTORY_BASE_URL INVENTORY_INTEGRATION_KEY || true
                        export IMAGE_TAG="$(git rev-parse --short=12 HEAD)"
                        export GIT_SHA="$IMAGE_TAG"
                        docker compose -p "prestalab-${TARGET_ENV}" --env-file "$ENV_FILE" up -d
                        ok=no
                        for i in $(seq 1 36); do
                            web=$(docker compose -p "prestalab-${TARGET_ENV}" ps -q web)
                            api=$(docker compose -p "prestalab-${TARGET_ENV}" ps -q api)
                            wh=$(docker inspect -f "{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}" "$web")
                            ah=$(docker inspect -f "{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}" "$api")
                            if [ "$wh" = healthy ] && [ "$ah" = healthy ]; then ok=yes; break; fi
                            sleep 5
                        done
                        test "$ok" = yes
                        echo "DESPLEGADO ${TARGET_ENV} ${IMAGE_TAG}"
                    '''
                }
            }
        }
    }
}
