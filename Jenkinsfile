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
                            script: 'docker compose --env-file "$ENV_FILE" -p lcj-prestalab exec -T prestamos-web sh -c "wget -qO- http://localhost/prestamos-api/prestamos" | grep -q \'\\[\'',
                            returnStatus: true
                        )
                        if (result == 0) {
                            ok = true
                            break
                        }
                        sleep 2
                    }
                    if (!ok) {
                        error('La consulta de prestamos no respondio con una lista JSON')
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