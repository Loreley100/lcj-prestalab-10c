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
                            script: 'docker compose --env-file "$ENV_FILE" -p lcj-prestalab exec -T prestamos-web sh -c "wget -qO- --server-response --post-data=\\'{\\\"username\\\":\\\"${PRESTALAB_SUPERADMIN_USERNAME}\\\",\\\"password\\\":\\\"${PRESTALAB_SUPERADMIN_PASSWORD}\\\"}\\' http://localhost/prestamos-api/auth/login 2>&1 | grep -q \\\'HTTP/[0-9.]* 200\\\' && echo auth_ok"',
                            returnStatus: true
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