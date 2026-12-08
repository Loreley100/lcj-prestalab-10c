# PrestaLab

Registro de préstamos de equipos de laboratorio con catálogo de categorías y equipos. Cliente web en español, API Spring Boot y MySQL. El rol se determina en el servidor a partir del usuario autenticado.

Esta versión corresponde a la fase 2.4: frontend React con el contrato definitivo de préstamos (`/loans`) y consumidor REST de InventLab Nivel A. Los préstamos históricos conservan su historial sin alteraciones.

## Stack

- Cliente: React 18, Vite 5, React Router 6, Axios 1 y Tailwind CSS 3, servido por Nginx.
- API: Spring Boot 3.3.5, Java 21, Spring Web, Spring Data JPA, Spring Security, JWT (jjwt), Flyway.
- Base de datos: MySQL 8.0.
- Orquestación: Docker Compose, proyecto `lcj-prestalab`.

## Requisitos

- Docker Desktop con Docker Compose v2.
- PowerShell 5.1 o superior.
- `curl.exe` (incluido en Windows 10/11).
- Node.js 20 o superior y npm 10 o superior solo para desarrollo local del frontend.

## Reproducción local en PowerShell

Desde la raíz del repositorio:

```powershell
Copy-Item .env.example .env
# Editar .env con valores locales. No versionar .env.
docker compose -f docker-compose.local.yml config --quiet
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml ps
```

Abrir: `http://localhost:5181/prestamos/`

Desarrollo del frontend sin reconstruir el contenedor (la API debe estar levantada en `8091`):

```powershell
cd client
npm ci
npm run dev
```

Vite usa `VITE_BASE_PATH` y `VITE_API_BASE_URL`; con los valores locales por defecto el cliente se sirve en `/prestamos/` y consume `/prestamos-api/api/v1`.

Las migraciones Flyway (`V1`–`V6`) se aplican solas al arrancar la API. `V4` renombra el rol persistido `SUPERADMIN` a `SUPER_ADMIN` y agrega el estado `activo` sin borrar usuarios, contraseñas, IDs ni préstamos. `V5` es aditiva: crea `borrowers` y agrega a `prestamos` las columnas de prestatario, equipo externo, fechas, autor y estado contractual sin alterar IDs, textos, estados ni fechas históricas. `V6` añade un índice de soporte sobre el equipo externo de los préstamos activos.

## Rutas reales

| Elemento | URL |
|---|---|
| Frontend local | `http://localhost:5181/prestamos/` |
| Pantallas | `/prestamos/`, `/prestamos/login`, `/prestamos/prestamos`, `/prestamos/historial`, `/prestamos/prestatarios`, `/prestamos/usuarios` |
| API a través de Nginx | `http://localhost:5181/prestamos-api/api/v1/` |
| Login | `POST /prestamos-api/api/v1/auth/login` |
| Usuario actual | `GET /prestamos-api/api/v1/auth/me` |
| Ruta antigua compatible | `POST /prestamos-api/auth/login`, `GET /prestamos-api/auth/me` |
| Usuarios | `GET/POST /prestamos-api/api/v1/users`, `GET/PATCH /prestamos-api/api/v1/users/{id}`, `PATCH /prestamos-api/api/v1/users/{id}/status` |
| Prestatarios | `GET/POST /prestamos-api/api/v1/borrowers`, `GET/PATCH/DELETE /prestamos-api/api/v1/borrowers/{id}` |
| Préstamos | `GET/POST /prestamos-api/api/v1/loans` |
| Devolución | `POST /prestamos-api/api/v1/loans/{id}/return` |
| Opciones de equipos (InventLab) | `GET /prestamos-api/api/v1/equipment-options?status=AVAILABLE` |
| Categorías | `GET/POST /prestamos-api/api/v1/categorias`, `GET/PUT/DELETE /prestamos-api/api/v1/categorias/{id}` |
| Equipos | `GET/POST /prestamos-api/api/v1/equipos`, `GET/PUT/DELETE /prestamos-api/api/v1/equipos/{id}` |
| API directa (solo depuración) | `http://localhost:8091/api/v1/...` |

Nginx elimina el prefijo externo `/prestamos-api/api/v1/` y lo reenvía a la API interna bajo `/api/v1/`. El cliente React usa esa ruta; las rutas antiguas `/prestamos-api/<recurso>` se conservan solo por compatibilidad.

Compatibilidad temporal:

- Los tokens emitidos antes de esta versión no incluyen emisor/audiencia y deben renovarse con un nuevo login.
- El contrato definitivo está implementado: el alta usa `POST /loans` con `borrowerId`, `equipmentId` y `dueAt`; la devolución usa `POST /loans/{id}/return` y responde 409 en repetición. Las rutas legacy de escritura de préstamos (`POST /prestamos`, `PATCH /prestamos/{id}/devolucion`) están deshabilitadas; la creación y devolución se realizan exclusivamente por `/loans` y `/loans/{id}/return`. Se conserva la consulta `GET /prestamos`.
- Según `PRESTALAB.md`, `SUPER_ADMIN` y `ENCARGADO` pueden registrar préstamos y devoluciones. El antiguo 403 de `SUPER_ADMIN` ya no es criterio de este contrato.

## Login y sesión

Solicitud:

```json
{ "username": "superadmin", "password": "..." }
```

Respuesta 200:

```json
{
  "accessToken": "...",
  "tokenType": "Bearer",
  "expiresIn": 1800,
  "user": { "id": 1, "username": "superadmin", "role": "SUPER_ADMIN" }
}
```

El JWT usa algoritmo explícito HS256, emisor y audiencia configurables, y expiración configurable en segundos. El servidor vuelve a consultar el usuario en cada petición protegida: una desactivación o un cambio de rol invalida de inmediato los permisos del token anterior, aunque el token siga vigente.

## Frontend React

El cliente usa React, Vite, React Router, Axios y Tailwind CSS. Pantallas implementadas:

- Login y cierre de sesión.
- Panel con resumen de préstamos, equipos, prestatarios y usuarios.
- Administración de usuarios, solo `SUPER_ADMIN`.
- Prestatarios: administración para `SUPER_ADMIN` y consulta para `ENCARGADO`.
- Préstamos activos, registro y devolución contra el contrato definitivo.
- Historial completo con filtros por estado, origen y texto.

El token JWT se guarda exclusivamente en memoria. No se usa `localStorage`, `sessionStorage` ni cookies: al recargar la página se requiere un nuevo login. Axios adjunta el token, cierra la sesión ante un 401, muestra mensajes de 403 y traduce los errores de validación del backend. La interfaz incluye estados de carga, vacío, error, éxito y confirmaciones para altas sensibles, bajas y devoluciones.

El cliente consume exclusivamente el contrato definitivo: `GET /loans`, `GET /loans/{id}`, `POST /loans`, `POST /loans/{id}/return` y `GET /equipment-options`. El alta envía `borrowerId`, `equipmentId` y `dueAt` (ISO 8601); la devolución responde 409 si el préstamo ya fue devuelto. No simula el proveedor: si InventLab no está disponible, el backend responde 503 sin crear registros. El catálogo local de equipos ya no es usado como origen de préstamos; los equipos se toman del proveedor. Los préstamos y el historial muestran las columnas previstas para el contrato (`borrowerId`, equipo externo, fechas, autor y estado contractual).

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
| `JWT_EXPIRATION_SECONDS` | Vigencia del token en segundos (propuesto: 1800) |
| `JWT_ISSUER` | Emisor validado del JWT |
| `JWT_AUDIENCE` | Audiencia validada del JWT |
| `PRESTALAB_SUPERADMIN_USERNAME` | Usuario inicial `SUPER_ADMIN` |
| `PRESTALAB_SUPERADMIN_PASSWORD` | Clave del usuario inicial `SUPER_ADMIN` |
| `PRESTALAB_ENCARGADO_USERNAME` | Usuario inicial `ENCARGADO` |
| `PRESTALAB_ENCARGADO_PASSWORD` | Clave del usuario inicial `ENCARGADO` |
| `VITE_BASE_PATH` | Base pública de Vite y de los assets: `/prestamos/` local, `/test/prestamos/` TEST |
| `VITE_API_BASE_URL` | URL pública de la API: `/prestamos-api/api/v1` local, `/test/prestamos-api/api/v1` TEST |
| `VITE_ROUTER_BASENAME` | Opcional; por defecto se deriva de `VITE_BASE_PATH` sin barra final |
| `INVENTORY_BASE_URL` | URL base del proveedor InventLab para el consumidor REST (fase 2.4) |
| `INVENTORY_INTEGRATION_KEY` | Clave de integración dedicada del consumidor PrestaLab |
| `INVENTORY_CONNECT_TIMEOUT_MS` | Timeout de conexión al proveedor (ms, por defecto 2000) |
| `INVENTORY_READ_TIMEOUT_MS` | Timeout de lectura al proveedor (ms, por defecto 5000) |

Las variables `VITE_*` se incorporan al build y son públicas; no deben contener secretos. Docker Compose las recibe como argumentos de build y el Dockerfile multietapa ejecuta `npm ci` y `npm run build`.

`DatosIniciales` solo crea los usuarios que faltan. Nunca sobrescribe una contraseña, un rol o un estado existente al reiniciar.

## Matriz de permisos

| Ruta | Método | Sin token | ENCARGADO | SUPER_ADMIN |
|---|---|---:|---:|---:|
| `/auth/login` | POST | 200 con credenciales válidas | 200 | 200 |
| `/auth/me` | GET | 401 | 200 | 200 |
| `/users...` | GET/POST/PATCH | 401 | 403 | 200/201 |
| `/borrowers`, `/borrowers/{id}` | GET | 401 | 200 | 200 |
| `/borrowers` | POST | 401 | 403 | 201 |
| `/borrowers/{id}` | PATCH/DELETE | 401 | 403 | 200/204 |
| `/prestamos` | GET | 401 | 200 | 200 |
| `/prestamos` | POST | 401 | 201 | 201 |
| `/prestamos/{id}/devolucion` | PATCH | 401 | 200 | 200 |
| `/loans` | GET/POST | 401 | 200/201 | 200/201 |
| `/loans/{id}/return` | POST | 401 | 201 | 201 |
| `/equipment-options` | GET | 401 | 200 | 200 |
| `/categorias`, `/equipos` | GET | 401 | 200 | 200 |
| `/categorias`, `/equipos` | POST/PUT/DELETE | 401 | 403 | 201/200/204 |

El frontend refleja esta matriz: oculta la administración de usuarios y las acciones de escritura de prestatarios y catálogos a `ENCARGADO`, y mantiene visibles préstamos, devoluciones e historial para ambos roles. La autorización real sigue aplicándose en el servidor.

Criterios de error:

- **401**: credenciales incorrectas, token ausente, inválido, manipulado, expirado o usuario desactivado.
- **403**: usuario autenticado sin permiso para la operación.
- **400**: validación de entradas.
- **404**: recurso inexistente.
- **409**: conflicto de negocio (duplicados de usuario o prestatario, equipo de baja, préstamo activo, categoría con equipos activos, último administrador activo).

Las respuestas de error usan `{ "code": "...", "message": "...", "fieldErrors": [...] }`; `fieldErrors` solo aparece en validaciones.

## Gestión de usuarios

Solo `SUPER_ADMIN` puede administrar usuarios.

- `POST /users`: crea `{ username, password, role }` con `role` `SUPER_ADMIN` o `ENCARGADO`; devuelve 201 sin contraseña ni hash.
- `GET /users`: lista usuarios con `id`, `username`, `role` y `active`.
- `GET /users/{id}`: consulta un usuario.
- `PATCH /users/{id}`: actualiza opcionalmente `username` y `role`.
- `PATCH /users/{id}/status`: recibe `{ "active": true|false }`.

El servidor protege al último `SUPER_ADMIN` activo: no se puede desactivar ni degradar, incluso con peticiones concurrentes. Las operaciones bloquean las filas de administradores activos antes de contar y modificar. Un usuario desactivado no puede iniciar sesión y sus tokens anteriores dejan de ser aceptados.

## Prestatarios

`SUPER_ADMIN` administra prestatarios; `ENCARGADO` solo consulta.

- `POST /borrowers`: crea `{ code, fullName, type }` con `type` `STUDENT` o `TEACHER`; devuelve 201.
- `GET /borrowers`: lista ordenada por `id`.
- `GET /borrowers/{id}`: consulta un prestatario.
- `PATCH /borrowers/{id}`: actualiza opcionalmente `code`, `fullName` y `type`.
- `DELETE /borrowers/{id}`: aplica baja lógica (`active = false`) y responde 204. No borra la fila ni su historial; repetir la baja es idempotente.

`code` es único en todo el catálogo, incluso para prestatarios inactivos. El listado incluye inactivos con `active: false` para conservar el historial.

## Integración con InventLab (fase 2.4)

El backend consume el catálogo y disponibilidad del proveedor mediante el cliente REST `InventLabClient` (paquete `com.prestalab.prestamos.integration`):

- Consulta de equipos disponibles: `GET {INVENTORY_BASE_URL}/api/v1/integrations/equipment?status=AVAILABLE`, enviando la cabecera `X-Integration-Key`.
- Consulta de un equipo por ID: `GET {INVENTORY_BASE_URL}/api/v1/integrations/equipment/{id}`.
- El resto de errores del proveedor se traduce a **503** (`El proveedor de InventLab no está disponible`); un equipo inexistente responde **404**.
- Timeouts de conexión y lectura configurables (`INVENTORY_CONNECT_TIMEOUT_MS`, por defecto 2000 ms; `INVENTORY_READ_TIMEOUT_MS`, por defecto 5000 ms).

Variables de entorno (definidas en `.env` y `.env.example`):

| Variable | Descripción |
|---|---|
| `INVENTORY_BASE_URL` | URL base del proveedor InventLab. Local: `http://inventlab-api:8080`, TEST: `http://inventlab-test-api:8080`, PROD: `http://inventlab-prod-api:8080`. |
| `INVENTORY_INTEGRATION_KEY` | Clave de integración dedicada del consumidor PrestaLab (alta entropía por ambiente). |
| `INVENTORY_CONNECT_TIMEOUT_MS` | Timeout de conexión (ms). |
| `INVENTORY_READ_TIMEOUT_MS` | Timeout de lectura (ms). |

Seguridad: el cliente no reenvía el JWT de usuario a InventLab y nunca expone `INVENTORY_INTEGRATION_KEY` al frontend de React. El frontend solo consume los endpoints públicos de PrestaLab (`/loans`, `/loans/{id}/return`, `/equipment-options`).

Prácticas:

- Los fixtures contractuales del proveedor se usan solo en pruebas (`InventLabClientTest`); no existe proveedor falso en producción ni catálogo local como alternativa.
- Los préstamos creados con éxito guardan el ID externo, código y nombre como instantánea; el vencimiento se calcula a partir de `dueAt` (ISO 8601).
- El control de préstamo activo por equipo externo se garantiza con una restricción única atómica en MySQL (migración `V5`, índice de soporte en `V6`).
- Mientras InventLab no entregue su API real, no se habilitan préstamos reales; se permiten pruebas sobre base aislada.

## Flujo de catálogos y préstamos

1. El `SUPER_ADMIN` crea usuarios, categorías y equipos (código de inventario único).
2. El `SUPER_ADMIN` o el `ENCARGADO` registra un préstamo con `borrowerId`, `equipmentId` y `dueAt`. El backend valida el prestatario activo y consulta el proveedor de InventLab (`GET /integrations/equipment?status=AVAILABLE`) antes de abrir la transacción local.
3. Un segundo préstamo activo sobre el mismo equipo externo devuelve 409 (restricción única en MySQL). Si el proveedor está caído, el backend responde 503 sin crear registros.
4. La devolución registra `POST /loans/{id}/return`; repetirla responde 409 y el equipo vuelve a estar disponible.
5. Ambos roles consultan el historial y operan préstamos; solo `SUPER_ADMIN` administra catálogos y usuarios.

## Datos históricos y baja de equipos

- Los préstamos nuevos exigen `equipmentId` válido.
- Los préstamos anteriores a la migración conservan su texto, ID, responsable, estado y fechas (`issued_at` y `returned_at` quedan `NULL` porque no existían en el origen).
- `V5` mapea el estado histórico de forma determinista: `PRESTADO` → `ACTIVE` y `DEVUELTO` → `RETURNED`. `created_by` se copia de `registrado_por` cuando existe. No se inventan prestatarios, fechas ni referencias de InventLab.
- Las referencias locales (`equipo_id`) y externas (`equipment_id_external`, `equipment_code`, `equipment_name`) están separadas. En los históricos todas las referencias externas quedan `NULL` hasta la reconciliación.
- La baja de un equipo solo se bloquea por un préstamo activo **enlazado por `equipo_id`**. No se atribuye un préstamo histórico a una unidad física por coincidencia de nombre.
- La baja es lógica (`activo = 0`, `fecha_baja`) y conserva el historial.

### Reconciliación previa a InventLab (bloqueo técnico activo)

El backend bloquea **técnicamente** las nuevas altas (POST /api/v1/loans) mientras exista al menos un préstamo con status = 'ACTIVE' y equipment_id_external IS NULL (histórico activo sin referencia externa reconciliada). La respuesta es **409** con un mensaje explicativo. Esta protección no es configurable y no se desactiva por entorno. La devolución legítima (POST /api/v1/loans/{id}/return) y la consulta de historial siguen disponibles.

Estado conocido al cierre de fase 2.4: 5 préstamos históricos activos sin reconciliar (IDs 2, 3, 6, 8 y 9). Todos tienen equipo_id = NULL, orrower_id = NULL y equipment_id_external = NULL. Los IDs 2 y 3 comparten el texto Proyector A; **no** se debe asignar una unidad física por coincidencia de nombre.

Procedimiento seguro de reconciliación (equipo):

1. **No crear altas nuevas** hasta terminar. El sistema ya las bloquea con 409; no intentar rodear el bloqueo.
2. **Respaldar** la base antes de cualquier cambio (dump fuera del repo, p. ej. %TEMP%\opencode\prestalab-backups\).
3. **Listar pendientes** (solo lectura):
   `sql
   SELECT id, equipo, responsable, estado, status, equipment_id_external, borrower_id, issued_at, due_at
   FROM prestamos
   WHERE status = 'ACTIVE' AND equipment_id_external IS NULL
   ORDER BY id;
   `
4. **Por cada registro, con evidencia del encargado** (nota/acta/confirmación física), elegir una sola acción:
   - **A) Devolución legítima (equipo ya devuelto):** registrar la devolución por la API POST /api/v1/loans/{id}/return (o, si se requiere intervención directa, actualizar solo ese registro marcando status='RETURNED', estado='DEVUELTO', eturned_at y conservando el resto). No borrar el registro.
   - **B) Reconciliación con equipo real de InventLab (sigue prestado):** confirmar la unidad física exacta en InventLab y asignar equipment_id_external, equipment_code, equipment_name (y orrower_id/due_at si se conocen con evidencia). **No inventar** correspondencias; si no hay certeza, no asignar.
5. **Nunca** asignar equipo por coincidencia de nombre (caso IDs 2 y 3). **Nunca** borrar históricos ni modificar IDs/estados/fechas originales salvo la devolución/reconciliación documentada.
6. **Verificar** que ya no quedan pendientes: la consulta del paso 3 debe devolver 0 filas. Solo entonces el bloqueo técnico permitirá nuevas altas.
7. **Registrar** la evidencia de reconciliación (quién, cuándo, decisión por ID) fuera del repositorio.
## Despliegue TEST / PROD (fase 2.6, integración EC2)

Esta fase deja el repo listo para integración por el líder (infra compartida). **No se accede a EC2, no se hace commit/push ni despliegue real desde aquí.**

### Separación de ambientes

| Ambiente | Proyecto Compose | DB (MySQL compartido) | Red edge (externa) | Red db (externa) | Alias web | Alias API | Prefijo web | Prefijo API | INVENTORY_BASE_URL |
|---|---|---|---|---|---|---|---|---|---|
| TEST | `prestalab-test` | `prestamos_test` | `labconnect-test-edge` | `labconnect-test-db` | `prestalab-test-web` | `prestalab-test-api` | `/test/prestamos/` | `/test/prestamos-api/api/v1` | `http://inventlab-test-api:8080` |
| PROD | `prestalab-prod` | `prestamos_db` | `labconnect-prod-edge` | `labconnect-prod-db` | `prestalab-prod-web` | `prestalab-prod-api` | `/prestamos/` | `/prestamos-api/api/v1` | `http://inventlab-prod-api:8080` |

- Compose de despliegue: `docker-compose.yml` (sin puertos publicados al host; el proxy Nginx compartido enruta por la red edge).
- Dominio EC2 definitivo: `labconnect-10c.duckdns.org` (lo atiende el proxy compartido). Rutas: TEST `https://labconnect-10c.duckdns.org/test/prestamos/` y `https://labconnect-10c.duckdns.org/test/prestamos-api/api/v1`; PROD `https://labconnect-10c.duckdns.org/prestamos/` y `https://labconnect-10c.duckdns.org/prestamos-api/api/v1`.
- Compose local (se conserva funcional): `docker-compose.local.yml` (MySQL local, web `5181`, API `8091`).
- `ddl-auto=validate` en despliegue/local (validado por `application.yml` y override en compose); migraciones Flyway V1–V6.
- Healthchecks: API `GET /api/v1/actuator/health` (UP), web `wget` a la raíz interna `/`. `restart: unless-stopped`.
- Nginx interno de la imagen de despliegue (`client/nginx.conf`): sirve la SPA desde la raíz interna (`/`) con fallback a `index.html`, **sin proxy a la API**. El proxy compartido de EC2 quita los prefijos `/prestamos` (PROD) y `/test/prestamos` (TEST) antes de reenviar al web, y enruta `*-/prestamos-api/` hacia el alias de la API del ambiente. El build del frontend usa Node 24 (`client/Dockerfile` y stage de Jenkins). Para desarrollo local se usa una configuración separada, `client/nginx.local.conf` (montada por `docker-compose.local.yml`), que sirve bajo `/prestamos/` y conserva el proxy interno a la API.
- Trazabilidad: imágenes `prestalab-<env>-api/web:${IMAGE_TAG}` y label `org.opencontainers.image.revision=$GIT_SHA`.

### Variables requeridas (Secret file Jenkins)

Plantillas: `.env.test.example` y `.env.prod.example`. En Jenkins se cargan como **Secret file** con ID `prestalab-test-env` / `prestalab-prod-env` (no se imprimen ni se copian al log).

Obligatorias: `APP_ENV`, `EDGE_NETWORK`, `DB_NETWORK`, `WEB_ALIAS`, `API_ALIAS`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `PRESTALAB_SUPERADMIN_USERNAME`, `PRESTALAB_SUPERADMIN_PASSWORD`, `PRESTALAB_ENCARGADO_USERNAME`, `PRESTALAB_ENCARGADO_PASSWORD`, `VITE_BASE_PATH`, `VITE_API_BASE_URL`, `INVENTORY_BASE_URL`, `INVENTORY_INTEGRATION_KEY`. Opcionales con default: `JWT_EXPIRATION_SECONDS` (1800), `INVENTORY_CONNECT_TIMEOUT_MS` (2000), `INVENTORY_READ_TIMEOUT_MS` (5000), `GIT_SHA`.

Notas: `DB_HOST=mysql`, `DB_PORT=3306` (servicio MySQL compartido en la red `labconnect-*-db`); base y usuario `prestamos_test` (TEST) y `prestamos_db` (PROD). `INVENTORY_BASE_URL` apunta al alias interno de InventLab (`inventlab-test-api:8080` / `inventlab-prod-api:8080`) por HTTP interno. La clave de integración **nunca** va al frontend.

### Jenkins (dos jobs independientes)

- Jobs: `prestalab-test` (rama `test`, credencial `prestalab-test-env`) y `prestalab-prod` (rama `prod`, credencial `prestalab-prod-env`). Mismo `Jenkinsfile` (Multibranch/pipeline): el ambiente se determina exclusivamente por la rama Git (`test` → TEST/`prestalab-test-env`, `prod` → PROD/`prestalab-prod-env`); cualquier otra rama —o la ausencia de rama fiable— detiene el pipeline (sin selección manual ni inferencia por nombre de job).
- Protección concurrencia: `disableConcurrentBuilds()` (por job).
- Credenciales: `withCredentials` tipo **Secret file**; se pasan por `--env-file "$ENV_FILE"` (sin `cat`, sin echo de secretos). El smoke lee credenciales del archivo sin imprimirlas.
- Etapas: determinar ambiente/validar rama → pruebas Maven (`mvn -B -ntp test`) → pruebas de migraciones con MySQL real (Flyway V1–V6 sobre base vacía + rearranque con `validate`) → frontend `npm ci`, `lint`, `test`, `build` → `compose config --quiet` → build imágenes (SHA) → `up -d --remove-orphans` → smoke autenticado (health + login + `/auth/me` interno).

### Integración (líder, en EC2)

1. Confirmar redes/DB compartidos existentes (`labconnect-test-edge/db`, `labconnect-prod-edge/db`, servicio `mysql` en `mysql:3306` con bases/usuarios `prestamos_test` (TEST) y `prestamos_db` (PROD) y permisos correspondientes), dominio `labconnect-10c.duckdns.org` y rutas del proxy para ambos prefijos.
2. Crear credenciales Secret file en Jenkins: `prestalab-test-env` y `prestalab-prod-env` a partir de las plantillas (valores reales).
3. Crear dos jobs apuntando a este repo/Jenkinsfile: uno para rama `test`, otro para `prod` (o Multibranch con ambas ramas).
4. (Infraestructura compartida) Asegurar en el Nginx proxy los upstreams a `prestalab-test-web` / `prestalab-test-api` y `prestalab-prod-web` / `prestalab-prod-api` en las redes edge correspondientes, con rutas `/test/prestamos/`, `/test/prestamos-api/`, `/prestamos/`, `/prestamos-api/`. Al reenviar al web debe quitarse el prefijo (`/test/prestamos` o `/prestamos`); las rutas de API se reenvían al alias `prestalab-<env>-api` quitando el prefijo `prestamos-api` (el web ya no hace proxy interno a la API).
5. Ejecutar job de TEST; verificar smoke verde. Luego PROD.

### Procedimiento de recuperación

- **Fallo de despliegue:** revisar logs del stage fallido en Jenkins (no exponen secretos). `docker compose --project-name prestalab-<env> --env-file <envfile> -f docker-compose.yml ps` y `logs api|web`.
- **Rollback:** redesplegar el commit SHA anterior conocido-bueno (reconstruir con ese `GIT_SHA`/`IMAGE_TAG`); las imágenes quedan taggeadas por SHA.
- **DB/migraciones:** Flyway es forward-only; ante fallo de migración restaurar backup y corregir en una migración nueva (nunca editar V1–V6 aplicadas). Backup fuera del repo antes de cambios.
- **Salud:** `GET /api/v1/actuator/health` debe responder `{"status":"UP"}`; web debe responder 200 en su prefijo.

### Verificado localmente vs pendiente

- **Verificado localmente (real):** `docker-compose.local.yml` conserva local (MySQL + web 5181 + API 8091). `compose config --quiet` OK para TEST y PROD (con redes externas simuladas). Builds aislados OK para ambos ambientes con prefijos correctos (`/test/prestamos/` y `/prestamos/`) e imágenes taggeadas por SHA (`phase26test`/`phase26prod`, luego limpiadas). Healthchecks/restart/ddl-auto=validate presentes en compose. Jenkinsfile estructurado (no ejecutado en Jenkins real). Backend tests: 39/0/0/2 (fase 2.4 previa).
- **Pendiente en Jenkins/EC2 (no ejecutable aquí):** ejecución real de los dos jobs con credenciales Secret file, conexión a MySQL compartido y redes reales, enrutamiento del proxy Nginx compartido, smoke autenticado end-to-end sobre el proxy, y verificación con InventLab real.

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
docker compose exec -T prestamos-db mysql -uroot -p"$env:DB_ROOT_PASSWORD" prestamos_db -e "SELECT id,username,rol,activo FROM usuarios; SELECT id,codigo_inventario,nombre,activo FROM equipos; SELECT id,equipo,responsable,estado,equipo_id FROM prestamos;"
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
- Un respaldo de la fase 2.1 se verificó restaurando en una base aislada antes de aplicar `V4`.

## Pruebas

Pruebas automatizadas del backend:

```powershell
docker run --rm -v "${PWD}\service:/app" -v prestalab-m2:/root/.m2 -w /app maven:3.9-eclipse-temurin-21 mvn -B test
```

La fase 2.1 incorpora pruebas de JWT, inicialización idempotente y protección del último administrador. La fase 2.2 agrega pruebas unitarias del CRUD de prestatarios: normalización, duplicados, validaciones, permisos, baja lógica idempotente e inexistentes. Las pruebas HTTP locales cubren login, `/auth/me`, permisos, tokens inválidos y vencidos, CRUD de usuarios y prestatarios, desactivación, cambio de rol, concurrencia del último administrador, compatibilidad del cliente antiguo, conservación histórica, persistencia, migración sobre base existente y arranque desde base vacía.

La fase 2.4 agrega pruebas del contrato definitivo de préstamos: `PrestamoServiceTest` cubre alta con validación de prestatario activo, equipo no disponible, duplicados activos, devolución repetida y consulta a proveedor; `InventLabClientTest` cubre los fixtures JSON del proveedor (404, 5xx, timeouts, cabecera `X-Integration-Key`). `MigrationV5Test` verifica V5 sobre una base en V4 y sobre una base vacía; la migración V6 (`V6__prestamos_loan_contrato_definitivo.sql`) añade el índice de soporte sobre el equipo externo sin alterar V1–V5.

Pruebas y build del frontend:

```powershell
cd client
npm ci
npm run lint
npm run test
npm run build
```

Para un build de TEST sin publicar:

```powershell
$env:VITE_BASE_PATH = '/test/prestamos/'
$env:VITE_API_BASE_URL = '/test/prestamos-api/api/v1'
npm run build
```

`MigrationV5Test` verifica V5 sobre una base en V4 y sobre una base vacía. Se activa solo si se indican las credenciales raíz de MySQL:

```powershell
docker run --rm --network lcj-prestalab_default -v "${PWD}\service:/app" -v prestalab-m2:/root/.m2 -w /app `
  -e PRESTALAB_MIGRATION_ROOT_URL="jdbc:mysql://prestamos-db:3306" `
  -e PRESTALAB_MIGRATION_ROOT_USER=root `
  -e PRESTALAB_MIGRATION_ROOT_PASSWORD="$env:DB_ROOT_PASSWORD" `
  maven:3.9-eclipse-temurin-21 mvn -B test
```

## Jenkins actual y configuración para dos ambientes

El `Jenkinsfile` actual usa `credentials('prestalab-env')` como archivo, carga sus variables antes del smoke y verifica el login con `curl` contra el puerto web. Sigue usando el proyecto `lcj-prestalab` y no distingue ambientes.

Pendiente para dos ambientes (test/producción):

1. Crear credenciales separadas, por ejemplo `prestalab-test-env` y `prestalab-prod-env`, con Secret file distinto por ambiente.
2. Usar proyectos Compose distintos (`lcj-prestalab-test`, `lcj-prestalab-prod`), volúmenes y puertos distintos.
3. Parametrizar el pipeline por ambiente y rama; no hardcodear `lcj-prestalab`.
4. Configurar destino EC2, SSH/agent, Nginx compartido, TLS, DNS y respaldos por ambiente.

## Pruebas locales vs. solo EC2

| Verificación | Local | EC2 |
|---|---:|---:|
| Login, `/auth/me`, 401/403, token firmado, expiración, emisor y audiencia | Sí | Pendiente |
| Matriz de permisos y CRUD de catálogos | Sí | Pendiente |
| Gestión de usuarios, desactivación, cambio de rol y último administrador | Sí | Pendiente |
| Prestatarios: CRUD, permisos, duplicados y baja lógica | Sí | Pendiente |
| Conservación histórica de préstamos y mapeo de estados | Sí | Pendiente |
| Flujo de préstamos con ambos roles y devolución | Sí | Pendiente |
| Concurrencia (201 + 409) y restricción única | Sí | Pendiente |
| Persistencia tras reinicio sin borrar volumen | Sí | Pendiente |
| Arranque desde cero aislado (proyecto/puertos/volumen) | Sí | Pendiente |
| Frontend React: lint, pruebas esenciales y build | Sí | Pendiente |
| UI por rol y pantalla estrecha | Sí | Pendiente |
| Recarga de rutas profundas y carga de JS/CSS por Nginx | Sí | Pendiente |
| Build TEST con prefijos `/test/...` | Sí (local, sin desplegar) | Pendiente |
| Nginx compartido, HTTPS, DNS y despliegue EC2 | No | Pendiente |
| Jenkins con dos ambientes y credenciales separadas | No | Pendiente |
| Respaldo/restauración automatizada en EC2 | No | Pendiente |

## Alcance pendiente

- Reconciliación manual de los 5 préstamos activos históricos: antes de habilitar préstamos reales contra InventLab.
- Entrega de la API real de InventLab (Nivel A) por parte del equipo de InventLab; la integración queda bloqueada hasta ese momento.
- Despliegue de los builds TEST/PROD en EC2 y recarga coordinada del proxy compartido.


## Despliegue TEST y PROD (fase 2.6)

### Arquitectura local vs despliegue
- Local: docker-compose.local.yml levanta MySQL propio, publica web en WEB_PORT (5181) y API en API_PORT (8091).
- Despliegue: docker-compose.yml solo declara web y pi. Usa redes Docker externas y MySQL compartido; no publica puertos al host. El proxy Nginx compartido (fuera de este repo) enruta por prefijos.

### Proyectos, bases y redes
- Proyectos Compose: prestalab-test, prestalab-prod.
- Bases MySQL: prestamos_test (TEST), prestamos_db (PROD).
- Redes externas (creadas una vez en EC2):
  - labconnect-test-edge, labconnect-test-db
  - labconnect-prod-edge, labconnect-prod-db
- Alias de servicio dentro de las redes:
  - prestalab-test-web, prestalab-test-api
  - prestalab-prod-web, prestalab-prod-api
- MySQL se alcanza por alias mysql en la red DB del ambiente. DB_HOST=mysql.

### Variables requeridas
Cada ambiente usa un Secret file de Jenkins (prestalab-test-env o prestalab-prod-env) con todas las variables de .env.example. Las m�nimas por ambiente:

| Variable | TEST | PROD |
|---|---|---|
| APP_ENV | 	est | prod |
| EDGE_NETWORK | labconnect-test-edge | labconnect-prod-edge |
| DB_NETWORK | labconnect-test-db | labconnect-prod-db |
| WEB_ALIAS | prestalab-test-web | prestalab-prod-web |
| API_ALIAS | prestalab-test-api | prestalab-prod-api |
| DB_NAME | prestamos_test | prestamos_db |
| DB_HOST / DB_PORT / DB_USER | mysql / 3306 / prestamos_test | mysql / 3306 / prestamos_db |
| INVENTORY_BASE_URL | http://inventlab-test-api:8080 | http://inventlab-prod-api:8080 |
| VITE_BASE_PATH | /test/prestamos/ | /prestamos/ |
| VITE_API_BASE_URL | /test/prestamos-api/api/v1 | /prestamos-api/api/v1 |
| JWT_ISSUER / JWT_AUDIENCE | prestalab-test | prestalab-prod |

Secretos obligatorios: DB_PASSWORD, JWT_SECRET, PRESTALAB_SUPERADMIN_PASSWORD, PRESTALAB_ENCARGADO_PASSWORD, INVENTORY_INTEGRATION_KEY. (`DB_ROOT_PASSWORD` solo aplica al MySQL local de la plantilla base `.env.example`.) No versionar .env real ni imprimirlo.

### Validaci�n Compose
`powershell
docker compose -f docker-compose.yml --env-file <archivo> -p prestalab-test config --quiet
docker compose -f docker-compose.yml --env-file <archivo> -p prestalab-prod config --quiet
`

### Construcci�n aislada
`powershell
docker compose -f docker-compose.yml --env-file .env.test -p prestalab-test build
docker compose -f docker-compose.yml --env-file .env.prod -p prestalab-prod build
`

### Rutas
- PROD frontend: /prestamos/
- PROD API: /prestamos-api/api/v1/...
- TEST frontend: /test/prestamos/
- TEST API: /test/prestamos-api/api/v1/...
- Health API interno: /api/v1/actuator/health (sin detalle sensible).

### Jenkins
- Dos jobs independientes: prestalab-test y prestalab-prod.
- Cada job obtiene el Jenkinsfile desde la rama correspondiente (	est o prod).
- Credenciales: prestalab-test-env y prestalab-prod-env (Secret file).
- disableConcurrentBuilds() evita despliegues concurrentes del mismo job.
- Etapas: checkout, pruebas Maven, migraciones con MySQL desechable, 
pm ci, lint, tests, build frontend, validaci�n Compose, build de im�genes, despliegue, espera de healthchecks y smoke autenticado.
- La carga de credenciales usa withCredentials([file(...)]); no se usa set -x ni se imprimen secretos.

### Recuperaci�n
- No ejecutar docker compose down -v sobre el proyecto principal ni destruir el volumen MySQL.
- Detener sin borrar datos: docker compose -p prestalab-<env> down.
- Reanudar: docker compose -p prestalab-<env> --env-file <archivo> up -d.
- Volver a una imagen anterior: desplegar la imagen/commit conocido con docker compose ... up -d usando el SHA anterior; no revertir migraciones Flyway autom�ticamente.
- Respaldar la base MySQL antes de cambios relevantes. Las migraciones usan ddl-auto=validate.
- Verificar persistencia con consultas SQL sobre la base correspondiente.
