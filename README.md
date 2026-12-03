# PrestaLab

Registro de préstamos de equipos de laboratorio con catálogo de categorías y equipos. Cliente web en español, API Spring Boot y MySQL. El rol se determina en el servidor a partir del usuario autenticado.

## Stack

- Cliente: HTML, CSS y JavaScript vanilla servido por Nginx.
- API: Spring Boot 3.3.5, Java 21, Spring Web, Spring Data JPA, Spring Security, JWT (jjwt), Flyway.
- Base de datos: MySQL 8.0.
- Orquestación: Docker Compose, proyecto `lcj-prestalab`.

## Requisitos

- Docker Desktop con Docker Compose v2.
- PowerShell 5.1 o superior.
- `curl.exe` (incluido en Windows 10/11).

## Reproducción local en PowerShell

Desde la raíz del repositorio:

```powershell
Copy-Item .env.example .env
# Editar .env con valores locales. No versionar .env.
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Abrir: `http://localhost:5181/prestamos/`

Las migraciones Flyway (`V1`, `V2`, `V3`) se aplican solas al arrancar la API. Funcionan tanto en un volumen existente como en una base vacía.

## Rutas reales

| Elemento | URL |
|---|---|
| Frontend local | `http://localhost:5181/prestamos/` |
| API a través de Nginx | `http://localhost:5181/prestamos-api/` |
| Login | `POST /prestamos-api/auth/login` |
| Préstamos | `GET/POST /prestamos-api/prestamos` |
| Devolución | `PATCH /prestamos-api/prestamos/{id}/devolucion` |
| Categorías | `GET/POST /prestamos-api/categorias`, `GET/PUT/DELETE /prestamos-api/categorias/{id}` |
| Equipos | `GET/POST /prestamos-api/equipos`, `GET/PUT/DELETE /prestamos-api/equipos/{id}` |
| API directa (solo depuración) | `http://localhost:8091/prestamos` |

Nginx elimina el prefijo `/prestamos-api/` antes de enviar la solicitud a la API.

## Puertos

| Servicio | Puerto host | Puerto contenedor |
|---|---:|---:|
| prestamos-web | 5181 (`WEB_PORT`) | 80 |
| prestamos-api | 8091 (`API_PORT`) | 8080 |
| prestamos-db | no publicado | 3306 |

## Variables por nombre

Todas se definen en `.env` (ignorado por Git). En Jenkins se cargan como Secret file.

| Variable | Uso |
|---|---|
| `WEB_PORT` | Puerto publicado del cliente |
| `API_PORT` | Puerto publicado de la API |
| `DB_NAME` | Nombre de la base de datos |
| `DB_USER` | Usuario de aplicación de MySQL |
| `DB_PASSWORD` | Clave del usuario de aplicación |
| `DB_ROOT_PASSWORD` | Clave root de MySQL |
| `DB_HOST` | Host interno de MySQL (`prestamos-db`) |
| `DB_PORT` | Puerto interno de MySQL (`3306`) |
| `JWT_SECRET` | Secreto para firmar los JWT |
| `JWT_EXPIRATION_MS` | Vigencia del token en milisegundos |
| `PRESTALAB_SUPERADMIN_USERNAME` | Usuario SUPERADMIN |
| `PRESTALAB_SUPERADMIN_PASSWORD` | Clave del SUPERADMIN |
| `PRESTALAB_ENCARGADO_USERNAME` | Usuario ENCARGADO |
| `PRESTALAB_ENCARGADO_PASSWORD` | Clave del ENCARGADO |

Los usuarios iniciales se crean o actualizan de forma idempotente al arrancar: reiniciar no duplica filas en `usuarios`.

## Matriz de permisos

| Ruta | Método | Sin token | ENCARGADO | SUPERADMIN |
|---|---|---:|---:|---:|
| `/auth/login` | POST | 200 con credenciales válidas | 200 | 200 |
| `/prestamos` | GET | 401 | 200 | 200 |
| `/prestamos` | POST | 401 | 201 | 403 |
| `/prestamos/{id}/devolucion` | PATCH | 401 | 200 (idempotente) | 403 |
| `/categorias`, `/equipos` | GET | 401 | 200 | 200 |
| `/categorias`, `/equipos` | POST/PUT/DELETE | 401 | 403 | 201/200/204 |

Criterios de error:

- **401**: credenciales incorrectas, token ausente, inválido, manipulado o expirado.
- **403**: usuario autenticado sin permiso para la operación.
- **400**: validación de entradas.
- **404**: recurso inexistente.
- **409**: conflicto de negocio (duplicados, equipo de baja, préstamo activo, categoría con equipos activos).

## Prueba por rol en PowerShell

Definir la URL base y cargar las credenciales desde el entorno de la sesión (sin imprimirlas):

```powershell
$base = 'http://localhost:5181/prestamos-api'
# Asignar en la sesión los valores leídos de .env, por ejemplo:
# $env:PRESTALAB_SUPERADMIN_USERNAME / _PASSWORD
# $env:PRESTALAB_ENCARGADO_USERNAME / _PASSWORD
```

Login y consulta:

```powershell
$body = @{ username = $env:PRESTALAB_SUPERADMIN_USERNAME; password = $env:PRESTALAB_SUPERADMIN_PASSWORD } | ConvertTo-Json
$sa = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body $body
$hSa = @{ Authorization = "Bearer $($sa.token)" }
Invoke-RestMethod -Uri "$base/prestamos" -Headers $hSa
```

Verificar que un GET protegido sin token devuelve 401:

```powershell
curl.exe -s -o NUL -w "%{http_code}`n" "$base/prestamos"
```

Crear un préstamo con ENCARGADO (requiere un `equipoId` activo y disponible):

```powershell
$bodyEn = @{ username = $env:PRESTALAB_ENCARGADO_USERNAME; password = $env:PRESTALAB_ENCARGADO_PASSWORD } | ConvertTo-Json
$en = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body $bodyEn
$hEn = @{ Authorization = "Bearer $($en.token)" }
$prestamo = @{ equipoId = 1; responsable = 'Responsable de prueba' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/prestamos" -Headers $hEn -ContentType 'application/json' -Body $prestamo
```

Comprobar que el ENCARGADO no administra catálogos (403):

```powershell
Invoke-WebRequest -Method Post -Uri "$base/categorias" -Headers $hEn -ContentType 'application/json' -Body (@{ nombre = 'X' } | ConvertTo-Json)
```

Comprobar que el SUPERADMIN no devuelve préstamos (403):

```powershell
Invoke-WebRequest -Method Patch -Uri "$base/prestamos/3/devolucion" -Headers $hSa
```

Usar `-SkipHttpErrorCheck` si la versión de PowerShell lo admite, o revisar el código con `curl.exe -i`.

## Flujo de catálogos y préstamos

1. El SUPERADMIN crea categorías y equipos (código de inventario único).
2. El ENCARGADO registra un préstamo eligiendo un equipo activo y sin préstamo vigente. El servidor guarda el `equipoId` y el usuario autenticado en `registrado_por`.
3. Un segundo préstamo activo del mismo equipo devuelve 409. La transacción bloquea la fila del equipo y además existe un índice único de préstamo activo en MySQL.
4. La devolución es idempotente: repetirla responde 200 y deja el préstamo en `DEVUELTO`.
5. El equipo vuelve a estar disponible al devolverlo y desaparece del selector mientras está prestado.
6. El SUPERADMIN consulta el historial; no registra ni devuelve préstamos.

## Datos históricos y baja de equipos

- Los préstamos nuevos exigen `equipo_id` válido.
- Los préstamos anteriores a la migración conservan su texto, ID, responsable y estado, con `equipo_id = NULL`.
- La baja de un equipo solo se bloquea por un préstamo activo **enlazado por `equipo_id`**. No se atribuye un préstamo histórico a una unidad física por coincidencia de nombre: dos filas “Proyector A” pueden ser equipos distintos. Los históricos no reciben referencias inventadas.
- La baja es lógica (`activo = 0`, `fecha_baja`) y conserva el historial.

## Persistencia y procedimiento de laboratorio

Detener sin borrar datos:

```powershell
docker compose down
```

Retomar conservando el volumen:

```powershell
docker compose up -d
```

Verificar persistencia (usuarios, equipo, préstamo y estado):

```powershell
docker compose exec -T prestamos-db mysql -uroot -p"$env:DB_ROOT_PASSWORD" prestamos_db -e "SELECT id,username,rol FROM usuarios; SELECT id,codigo_inventario,nombre,activo FROM equipos; SELECT id,equipo,responsable,estado,equipo_id FROM prestamos;"
```

No usar `docker compose down -v` sobre el proyecto principal.

Arranque desde cero aislado (proyecto, volumen y puertos propios):

```powershell
$env:WEB_PORT = '5281'
$env:API_PORT = '8191'
docker compose -p prestalab-review-test up -d --build
docker compose -p prestalab-review-test ps
# Probar en http://localhost:5281/prestamos/
docker compose -p prestalab-review-test down -v
```

El proyecto aislado crea el volumen `prestalab-review-test_prestamos_db_data` y no toca `lcj-prestalab_prestamos_db_data`.

## Respaldo y secretos

- `.env` está en `.gitignore`; nunca se versiona.
- `.env.example` solo contiene placeholders.
- El respaldo local de MySQL vive fuera del repositorio, en `%TEMP%\opencode\prestalab-backups\`.
- No se versionan archivos `*.sql` de respaldo, `*.bak`, `*.dump` ni credenciales.

## Jenkins actual y configuración para dos ambientes

Estado actual de `Jenkinsfile`:

- Usa `credentials('prestalab-env')`, que expone un **archivo** en `ENV_FILE`; no exporta variables al shell.
- Compone siempre con `-p lcj-prestalab`, por lo que no distingue ambientes.
- La verificación de login usa `${PRESTALAB_SUPERADMIN_USERNAME}` y `${PRESTALAB_SUPERADMIN_PASSWORD}` dentro de `sh`, pero esas variables no se cargan en el pipeline. Además el JSON entre comillas es frágil.
- La ruta probada es `http://localhost/prestamos-api/auth/login` desde el contenedor web (válida por el proxy Nginx).

Pendiente para dos ambientes (test/producción):

1. Crear credenciales separadas, por ejemplo `prestalab-test-env` y `prestalab-prod-env`, con Secret file distinto por ambiente.
2. Usar proyectos Compose distintos (`lcj-prestalab-test`, `lcj-prestalab-prod`), volúmenes y puertos distintos.
3. Parametrizar el pipeline por ambiente y rama; no hardcodear `lcj-prestalab`.
4. Exportar el Secret file antes de las pruebas (`set -a; . "$ENV_FILE"; set +a`) o leer usuario/clave de forma segura; no interpolar secretos en JSON inline.
5. Configurar destino EC2, SSH/agent, Nginx compartido, TLS, DNS y respaldos por ambiente.

## Pruebas locales vs. solo EC2

| Verificación | Local | EC2 |
|---|---:|---:|
| Login, 401/403, token firmado y expiración | Sí | Pendiente |
| Matriz de permisos y CRUD de catálogos | Sí | Pendiente |
| Flujo ENCARGADO y devolución idempotente | Sí | Pendiente |
| Concurrencia (201 + 409) y restricción única | Sí | Pendiente |
| Persistencia tras `down`/`up` sin volumen | Sí | Pendiente |
| Arranque desde cero aislado (proyecto/puertos/volumen) | Sí | Pendiente |
| UI por rol y pantalla estrecha | Sí | Pendiente |
| Nginx compartido, HTTPS, DNS y despliegue EC2 | No | Pendiente |
| Jenkins con dos ambientes y credenciales separadas | No | Pendiente |
| Respaldo/restauración automatizada en EC2 | No | Pendiente |
