# PrestaLab

Registro de préstamos de equipos de laboratorio con catálogo de categorías y equipos. Cliente web en español, API Spring Boot y MySQL. El rol se determina en el servidor a partir del usuario autenticado.

Esta versión corresponde a la fase 2.3: frontend migrado a React, además de prestatarios e historial de la fase 2.2 y la seguridad de la fase 2.1. Los préstamos conservan temporalmente las rutas antiguas hasta la fase 2.4.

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
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Abrir: `http://localhost:5181/prestamos/`

Desarrollo del frontend sin reconstruir el contenedor (la API debe estar levantada en `8091`):

```powershell
cd client
npm ci
npm run dev
```

Vite usa `VITE_BASE_PATH` y `VITE_API_BASE_URL`; con los valores locales por defecto el cliente se sirve en `/prestamos/` y consume `/prestamos-api/api/v1`.

Las migraciones Flyway (`V1`–`V5`) se aplican solas al arrancar la API. `V4` renombra el rol persistido `SUPERADMIN` a `SUPER_ADMIN` y agrega el estado `activo` sin borrar usuarios, contraseñas, IDs ni préstamos. `V5` es aditiva: crea `borrowers` y agrega a `prestamos` las columnas de prestatario, equipo externo, fechas, autor y estado contractual sin alterar IDs, textos, estados ni fechas históricas.

## Rutas reales

| Elemento | URL |
|---|---|
| Frontend local | `http://localhost:5181/prestamos/` |
| Pantallas | `/prestamos/`, `/prestamos/login`, `/prestamos/prestamos`, `/prestamos/historial`, `/prestamos/prestatarios`, `/prestamos/usuarios`, `/prestamos/catalogos` |
| API a través de Nginx | `http://localhost:5181/prestamos-api/api/v1/` |
| Login | `POST /prestamos-api/api/v1/auth/login` |
| Usuario actual | `GET /prestamos-api/api/v1/auth/me` |
| Ruta antigua compatible | `POST /prestamos-api/auth/login`, `GET /prestamos-api/auth/me` |
| Usuarios | `GET/POST /prestamos-api/api/v1/users`, `GET/PATCH /prestamos-api/api/v1/users/{id}`, `PATCH /prestamos-api/api/v1/users/{id}/status` |
| Prestatarios | `GET/POST /prestamos-api/api/v1/borrowers`, `GET/PATCH/DELETE /prestamos-api/api/v1/borrowers/{id}` |
| Préstamos | `GET/POST /prestamos-api/api/v1/prestamos` |
| Devolución temporal | `PATCH /prestamos-api/api/v1/prestamos/{id}/devolucion` |
| Categorías | `GET/POST /prestamos-api/api/v1/categorias`, `GET/PUT/DELETE /prestamos-api/api/v1/categorias/{id}` |
| Equipos | `GET/POST /prestamos-api/api/v1/equipos`, `GET/PUT/DELETE /prestamos-api/api/v1/equipos/{id}` |
| API directa (solo depuración) | `http://localhost:8091/api/v1/...` |

Nginx elimina el prefijo externo `/prestamos-api/api/v1/` y lo reenvía a la API interna bajo `/api/v1/`. El cliente React usa esa ruta; las rutas antiguas `/prestamos-api/<recurso>` se conservan solo por compatibilidad.

Compatibilidad temporal:

- Los tokens emitidos antes de esta versión no incluyen emisor/audiencia y deben renovarse con un nuevo login.
- Las operaciones de préstamo conservan `/prestamos` y `PATCH /{id}/devolucion`; su contrato definitivo (`/loans`, `POST /{id}/return`, 409 en devolución repetida) se implementará en la fase 2.4.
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
- Préstamos activos, registro y devolución.
- Historial completo con filtros por estado, origen y texto.
- Catálogo local de categorías y equipos para conservar la funcionalidad previa.

El token JWT se guarda exclusivamente en memoria. No se usa `localStorage`, `sessionStorage` ni cookies: al recargar la página se requiere un nuevo login. Axios adjunta el token, cierra la sesión ante un 401, muestra mensajes de 403 y traduce los errores de validación del backend. La interfaz incluye estados de carga, vacío, error, éxito y confirmaciones para altas sensibles, bajas y devoluciones.

Los préstamos y el historial ya muestran las columnas previstas para la fase 2.4 (`borrowerId`, equipo externo, fechas, autor y estado contractual), pero no simulan InventLab ni presentan el catálogo local como inventario externo. El alta actual sigue enviando `equipoId` y `responsable` a la API existente.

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

## Flujo de catálogos y préstamos

1. El `SUPER_ADMIN` crea usuarios, categorías y equipos (código de inventario único).
2. El `SUPER_ADMIN` o el `ENCARGADO` registra un préstamo eligiendo un equipo activo y sin préstamo vigente. El servidor guarda el `equipoId` y el usuario autenticado en `registrado_por`.
3. Un segundo préstamo activo del mismo equipo devuelve 409. La transacción bloquea la fila del equipo y además existe un índice único de préstamo activo en MySQL.
4. La devolución actual es idempotente: repetirla responde 200 y deja el préstamo en `DEVUELTO`. La fase 2.4 cambiará a `POST /loans/{id}/return` con 409 en repetición.
5. El equipo vuelve a estar disponible al devolverlo y desaparece del selector mientras está prestado.
6. Ambos roles consultan el historial y operan préstamos; solo `SUPER_ADMIN` administra catálogos y usuarios.

## Datos históricos y baja de equipos

- Los préstamos nuevos exigen `equipo_id` válido.
- Los préstamos anteriores a la migración conservan su texto, ID, responsable, estado y fechas (`issued_at` y `returned_at` quedan `NULL` porque no existían en el origen).
- `V5` mapea el estado histórico de forma determinista: `PRESTADO` → `ACTIVE` y `DEVUELTO` → `RETURNED`. `created_by` se copia de `registrado_por` cuando existe. No se inventan prestatarios, fechas ni referencias de InventLab.
- Las referencias locales (`equipo_id`) y externas (`equipment_id_external`, `equipment_code`, `equipment_name`) están separadas. En los históricos todas las referencias externas quedan `NULL` hasta la reconciliación.
- La baja de un equipo solo se bloquea por un préstamo activo **enlazado por `equipo_id`**. No se atribuye un préstamo histórico a una unidad física por coincidencia de nombre.
- La baja es lógica (`activo = 0`, `fecha_baja`) y conserva el historial.

### Reconciliación previa a InventLab

Antes de habilitar préstamos reales contra InventLab deben revisarse los 5 préstamos históricos activos (IDs 2, 3, 6, 8 y 9): todos tienen `equipo_id = NULL`, no tienen prestatario asociado y no poseen `equipment_id_external`. Los IDs 2 y 3 comparten el texto `Proyector A`, por lo que no se les debe asignar una unidad física solo por el nombre. La reconciliación requiere decisión manual del encargado; no se ejecutó en esta fase.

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

- Contrato definitivo de préstamos (`/loans`), vencimientos y devolución con 409: fase 2.4.
- Reconciliación manual de los 5 préstamos activos históricos: antes de habilitar préstamos reales contra InventLab.
- Contrato definitivo de préstamos (`/loans`, vencimiento y devolución con 409): fase 2.4.
- Consumidor de InventLab: bloqueado hasta que el equipo comparta su API; no se implementó en esta fase.
- Despliegue de los builds TEST/PROD en EC2 y recarga coordinada del proxy compartido.
