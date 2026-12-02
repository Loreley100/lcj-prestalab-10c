# PrestaLab

Aplicacion para registrar prestamos de equipo de laboratorio. Una sola pantalla en espanol: captura equipo y persona responsable, lista todos los prestamos y permite marcar uno como devuelto.

## Stack

- Cliente: HTML, CSS y JavaScript vanilla servido por Nginx.
- API: Spring Boot 3.3.5, Maven, Java 21, Spring Web, Spring Data JPA, MySQL Connector/J 8.4.0.
- Base de datos: MySQL 8.0.
- Orquestacion: Docker Compose, proyecto `lcj-prestalab`.

## Arranque local en PowerShell

Desde la raiz del repositorio:

```powershell
Copy-Item .env.example .env
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Abre `http://localhost:5181/prestamos/`. La primera vez se muestra el formulario de inicio de sesion.

Prueba rapida de la API por el mismo origen:

```powershell
curl.exe -i http://localhost:5181/prestamos-api/prestamos
```

## Detener y retomar

Detener sin borrar datos:

```powershell
docker compose down
```

Retomar conservando el volumen de MySQL:

```powershell
docker compose up -d
```

No uses `docker compose down -v` para las pruebas de persistencia.

## Variables y puertos

Puertos propuestos y efectivos en esta entrega:

| Servicio | Puerto host | Puerto contenedor |
|---|---:|---:|
| prestamos-web | 5181 | 80 |
| prestamos-api | 8091 | 8080 |
| prestamos-db | no publicado | 3306 |

Variables de `.env` y del Secret file de Jenkins:

| Variable | Ejemplo | Uso |
|---|---|---|
| WEB_PORT | 5181 | Puerto publicado del cliente |
| API_PORT | 8091 | Puerto publicado de la API |
| DB_NAME | prestamos_db | Nombre de la base de datos |
| DB_USER | prestamos_app | Usuario de aplicacion de MySQL |
| DB_PASSWORD | valor secreto | Clave del usuario de aplicacion |
| DB_ROOT_PASSWORD | valor secreto | Clave root de MySQL |
| DB_HOST | prestamos-db | Host interno de MySQL |
| DB_PORT | 3306 | Puerto interno de MySQL |
| JWT_SECRET | valor secreto | Secreto para firmar JWT (generado si falta) |
| JWT_EXPIRATION_MS | 3600000 | Expiracion del token en milisegundos |
| PRESTALAB_SUPERADMIN_USERNAME | superadmin | Usuario SUPERADMIN creado idempotentemente |
| PRESTALAB_SUPERADMIN_PASSWORD | valor secreto | Clave del usuario SUPERADMIN |
| PRESTALAB_ENCARGADO_USERNAME | encargado | Usuario ENCARGADO creado idempotentemente |
| PRESTALAB_ENCARGADO_PASSWORD | valor secreto | Clave del usuario ENCARGADO |

## Rutas para fase 2

| Elemento | Valor |
|---|---|
| Frontend local | `http://localhost:5181/prestamos/` |
| API por Nginx cliente | `http://localhost:5181/prestamos-api/prestamos` |
| API directa local | `http://localhost:8091/prestamos` |
| Ruta HTTPS sugerida frontend | `/prestamos/` |
| Ruta HTTPS sugerida API | `/prestamos-api/` |
| Base de datos | `prestamos_db` |
| Volumen Compose | `lcj-prestalab_prestamos_db_data` |
| Proyecto Compose | `lcj-prestalab` |

## Autenticacion

La API esta protegida con Spring Security + JWT (BCrypt). Hay dos roles creados de forma idempotente desde variables de entorno:

- `SUPERADMIN`: acceso completo a prestamos.
- `ENCARGADO`: acceso completo a prestamos.

Flujo en el navegador:

1. Abre `http://localhost:5181/prestamos/`. Se muestra el formulario de login.
2. Ingresa usuario y contraseña (de `.env` o del Secret file de Jenkins).
3. Al iniciar sesion se obtiene un JWT que se guarda en memoria de la pagina y se envia como `Authorization: Bearer <token>` en cada llamada a `/prestamos-api/`.
4. Las operaciones de prestamo (listar, crear, devolver) requieren autenticacion.
5. Cerrar sesion limpia el token y vuelve al login. Si el token caduca o es invalido, la app vuelve al login automaticamente.

Consulta localmente estas variables para iniciar sesion:

| Variable | Donde verla |
|---|---|
| PRESTALAB_SUPERADMIN_USERNAME | `.env` (clave ignorada) |
| PRESTALAB_SUPERADMIN_PASSWORD | `.env` (clave ignorada) |
| PRESTALAB_ENCARGADO_USERNAME | `.env` (clave ignorada) |
| PRESTALAB_ENCARGADO_PASSWORD | `.env` (clave ignorada) |

No se imprimen claves ni tokens. El rol lo determina el servidor; el cliente no puede asignarlo.

## Credenciales y configuracion para Jenkins y Nginx en fase 2

- Jenkins: crear Secret file con ID `prestalab-env` usando el contenido completo de `.env`.
- Jenkins: Pipeline script from SCM, rama `test`, Script Path `Jenkinsfile`.
- Jenkins: el agente debe tener Docker y Compose; el pipeline ejecuta `docker compose --env-file "$ENV_FILE" -p lcj-prestalab`.
- Nginx compartido: registrar `/prestamos/` hacia el host o servicio web y `/prestamos-api/` hacia la API, quitando el prefijo API.
- No publicar MySQL ni los puertos internos de la API en la instancia.

## Lo probado localmente

- `docker compose config --quiet`.
- Construccion y arranque de los tres servicios.
- Lista inicial vacia.
- Alta valida con HTTP 201.
- Consulta del ID asignado.
- Marcado como devuelto con HTTP 200.
- Repeticion de devolucion conserva el estado.
- Rechazo de entrada vacia con HTTP 400.
- ID inexistente con HTTP 404.
- Persistencia tras `docker compose down` y `docker compose up -d`.
- Carga de JS y CSS desde `/prestamos/`.
- Login SUPERADMIN y ENCARGADO con HTTP 200 y rol correcto.
- Credenciales incorrectas rechazadas (HTTP 403).
- Ruta protegida sin token rechazada (HTTP 403).
- Token invalido rechazado (HTTP 403).
- Alta de prestamo con token: HTTP 201.
- Devolucion de prestamo con token: HTTP 200.
- Cierre de sesion y vuelta al login desde el navegador.

## Preparado para EC2 pero no probado en esta entrega

- Jenkinsfile declarativo.
- Rutas HTTPS y Nginx compartido.
- Publicacion en GitHub y PR hacia `test`.
- Despliegue real en EC2.