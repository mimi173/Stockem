# Mimi_codeinvent 2.0 · Web full stack

Migración académica desde Java Swing/NetBeans a Java 17 + Spring Boot, HTML/CSS/JavaScript, SQLite y Docker Compose. El frontend Nginx sirve la interfaz y redirige `/api/` al backend privado. Se reutilizan las clases del dominio, PBKDF2, el esquema original de siete tablas (incluye anulación) y el concepto de venta transaccional. No se requieren formularios `.form` ni librerías NetBeans.

## Inicio con un comando

1. Instala y abre Docker Desktop. En Windows, verifica que utilice contenedores Linux.
2. Descomprime el ZIP. Abre la carpeta que contiene `compose.yaml` en IntelliJ IDEA.
3. Desde su terminal, ejecuta:

```powershell
docker compose up --build
```

Cuando el backend haya terminado de iniciar, abre http://localhost:3000. La primera construcción descarga las imágenes y dependencias de Maven; las pruebas se ejecutan durante la construcción. Si aparece temporalmente un 502, espera a que el backend esté iniciado y recarga.

Cuenta de demostración para una **base nueva**: usuario `admin`, contraseña `MimiDemo2026!`. Son datos públicos de ejemplo y no son credenciales reales. Para cambiarla antes del primer arranque, copia `.env.example` como `.env` y modifica `MIMI_DEMO_PASSWORD`. El cambio no altera una cuenta ya creada. El sitio escucha solo en localhost, no debe exponerse a Internet sin autenticación endurecida, TLS, roles y revisión de seguridad.

```powershell
docker compose ps
docker compose logs backend
docker compose down
```

El archivo `database/tecpro.db` se crea automáticamente y permanece en el equipo aunque se detengan los contenedores. No se publica en Git. Para reiniciar la demo, primero detén los servicios y respalda o mueve ese archivo; no borres datos reales.

## Conservar tu base original

Se incluye el esquema, no la base de datos privada de la entrega (puede contener clientes y credenciales). Si quieres mantener sus registros, antes de arrancar por primera vez:

- Cierra la aplicación Swing para evitar escrituras y realiza una copia consistente de `tecpro.db`.
- Copia **tu** archivo original a `database/tecpro.db`. Si ya existe otro archivo en esa ubicación, respáldalo primero.
- En `.env` establece `MIMI_SEED_DEMO=false`. Usa tu cuenta original; la autenticación mantiene el algoritmo PBKDF2 anterior.
- Arranca con el mismo comando. Las tablas existentes no se eliminan; se crea la tabla de anulaciones si faltaba.

## Qué incluye

- Sesión de trabajador con contraseña verificada por el servidor; cookie HTTP-only.
- Dashboard, inventario y búsqueda; CRUD de productos y proveedores con claves foráneas.
- Tienda: carrito, cliente, cantidades, precio calculado por backend, descuento de stock dentro de una transacción y rollback si falla un artículo.
- Registros: filtros por cliente, documento, código de venta y código de producto; boleta interna imprimible/guardable como PDF, CSV y anulación con devolución de stock una sola vez.
- Reportes de ventas, unidades por categoría y valor del inventario a precio de venta.
- Se conserva el historial de ventas anuladas; no se implementa el borrado masivo de ventas de la interfaz Swing para evitar pérdida de trazabilidad. La boleta es interna, no un comprobante tributario SUNAT.

## Estructura

```text
Mimi_codeinvent_web/
  backend/   Java 17 + Spring Boot + JDBC
    src/main/java/Clases/        dominio original
    src/main/java/Utilidades/    conexión y autenticación
    src/main/java/pe/edu/mimi/   API, repositorio, servicio
    src/main/resources/         esquema y configuración
    src/test/                   pruebas de integración
    pom.xml
    Dockerfile
  frontend/  HTML, CSS, JS, imágenes y Nginx
    Dockerfile
  database/  esquema y archivo local generado
  compose.yaml
```

## GitHub: conservar la versión anterior

Desde el repositorio local existente `Mimi_GitHub`, primero verifica que no haya cambios pendientes (`git status`). Crea una rama para la migración:

```powershell
git switch -c version-web
```

Copia la carpeta completa `Mimi_codeinvent_web` dentro del repositorio, al lado de la carpeta antigua `Mimi_codeinvent`. No copies archivos `.db`, `.env`, credenciales ni carpetas `.git` adicionales. Después de comprobar el funcionamiento:

```powershell
git add Mimi_codeinvent_web
git status
git commit -m "Migra Mimi_codeinvent a arquitectura web con Docker Compose"
git push -u origin version-web
```

La rama `master` se mantiene sin cambios. Puedes crear un pull request y fusionar después de validar. No se ha realizado ningún push desde este entorno.

## Pruebas

`mvn verify` ejecuta pruebas JUnit de autenticación, venta con artículos repetidos, rollback por stock insuficiente, anulación idempotente en su efecto y referencias de proveedores. El Dockerfile ejecuta este comando antes de empaquetar. En este entorno no había Maven, Docker ni el driver JDBC disponibles, así que no se verificó el arranque de Spring Boot ni la construcción de imágenes. Sí se verificaron la compilación Java 17 de la capa de dominio/repositorio/servicio, la sintaxis JavaScript, el YAML y el SQL de SQLite. Comprueba la integración en Docker Desktop.
