pipeline {
    agent any

    environment {
        ENV_FILE = credentials('prestalab-env')
    }

    stages {
        stage('Validar configuracion') {
            steps {
                sh 'docker compose --env-file "$ENV_FILE" -p lcj-prestalab config --quiet'
            }
        }

        stage('Construir y levantar') {
            steps {
                sh 'docker compose --env-file "$ENV_FILE" -p lcj-prestalab up -d --build'
            }
        }

        stage('Verificar API') {
            steps {
                script {
                    def ok = false
                    for (int i = 0; i < 30; i++) {
                        def result = sh(
                            returnStatus: true,
                            script: '''
                                set -a
                                . "$ENV_FILE"
                                set +a
                                json_escape() {
                                    printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
                                }
                                BODY=$(printf '{"username":"%s","password":"%s"}' "$(json_escape "$PRESTALAB_SUPERADMIN_USERNAME")" "$(json_escape "$PRESTALAB_SUPERADMIN_PASSWORD")")
                                CODE=$(curl -s -o /dev/null -w '%{http_code}' \
                                    -H 'Content-Type: application/json' \
                                    --data-binary "$BODY" \
                                    "http://localhost:${WEB_PORT:-5181}/prestamos-api/api/v1/auth/login")
                                test "$CODE" = "200"
                            '''
                        )
                        if (result == 0) {
                            ok = true
                            break
                        }
                        sleep 2
                    }
                    if (!ok) {
                        error('La API de autenticacion no respondio con 200 para credenciales validas')
                    }
                }
            }
        }
    }

    post {
        always {
            sh 'docker compose --env-file "$ENV_FILE" -p lcj-prestalab ps -a || true'
        }
    }
}
