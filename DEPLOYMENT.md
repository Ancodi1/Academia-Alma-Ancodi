# Guía de despliegue

Esta guía cubre la puesta en marcha de Academia Alma Mater en local, Docker y servidor tradicional. Para producción, cambia credenciales por defecto, activa HTTPS y revisa permisos de subida.

## Requisitos

Mínimos:

- PHP 8.4 (versión utilizada en la imagen y CI; compatibilidad con otras versiones no validada).
- MySQL 5.7 o superior.
- Apache 2.4 o Nginx con soporte PHP.
- Composer.
- Extensiones PHP `mysqli`, `pdo_mysql` y `fileinfo`.

Recomendado:

- PHP 8.4.
- MySQL 8.4 LTS. Compose utiliza un volumen nuevo `db_data_84`; los datos de `db_data` no se migran automáticamente. Para conservar una instalación existente, prepara y valida una migración independiente antes de usarla.
- HTTPS obligatorio.
- Usuario MySQL dedicado con permisos limitados.
- Copias de seguridad programadas.

## Despliegue con Docker

El repositorio ya incluye `Dockerfile` y `docker-compose.yml`.

```bash
export DB_PASSWORD="una-clave-local-distinta-y-aleatoria"
export MYSQL_ROOT_PASSWORD="otra-clave-local-distinta-y-aleatoria"
docker compose up -d --build
```

Servicios:

- Web: http://localhost:8080
- MySQL: disponible únicamente en la red interna de Compose
- Base de datos: `academia`
- Usuario de aplicación: `academia_user`; contraseña indicada en `DB_PASSWORD`

Variables configuradas para el contenedor web:

```env
DB_HOST=db
DB_USER=academia_user
DB_PASSWORD=valor-de-DB_PASSWORD
DB_NAME=academia
```

El contenedor de base de datos importa automáticamente:

1. `almamater.sql`
2. `database_schema_updates.sql`
3. `database_priority_medium_updates.sql`
4. `database_advanced_updates.sql`
5. `database_review_fixes.sql`

Para reconstruir la base desde cero:

```bash
# ATENCIÓN: elimina permanentemente el volumen de datos de Compose.
docker compose down -v
docker compose up -d --build
```

## Despliegue manual en servidor

1. Sube el proyecto al directorio público o clónalo en el servidor:

```bash
git clone https://github.com/Ancodi1/Academia-Alma-Matter-Ancodi.git
```

2. Instala dependencias:

```bash
composer install --no-dev --optimize-autoloader
```

3. Crea la base de datos:

```sql
CREATE DATABASE almamater CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'academia_user'@'localhost' IDENTIFIED BY 'cambia-esta-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, CREATE ROUTINE, ALTER ROUTINE ON almamater.* TO 'academia_user'@'localhost';
FLUSH PRIVILEGES;
```

4. Importa la base:

```bash
mysql -u academia_user -p almamater < almamater.sql
mysql -u academia_user -p almamater < database_schema_updates.sql
mysql -u academia_user -p almamater < database_priority_medium_updates.sql
mysql -u academia_user -p almamater < database_advanced_updates.sql
mysql -u academia_user -p almamater < database_review_fixes.sql
```

5. Configura variables de entorno o ajusta tu entorno PHP/Apache:

```env
DB_HOST=localhost
DB_USER=academia_user
DB_PASSWORD=cambia-esta-password
DB_NAME=almamater
```

6. Asegura que el usuario del servidor web pueda escribir en `uploads/`, limitando propietario y permisos según el servidor.

7. Crea el primer administrador desde CLI: `php scripts/crear-admin.php USUARIO`. Introduce una contraseña única de al menos 12 caracteres. En Docker: `docker compose exec web php scripts/crear-admin.php USUARIO`.

## Apache

Configura el `DocumentRoot` apuntando al directorio del proyecto. Si el proyecto queda en la raíz del virtual host, las rutas absolutas usadas por la aplicación funcionarán directamente.

Ejemplo orientativo:

```apache
<VirtualHost *:80>
    ServerName academia.example.com
    DocumentRoot /var/www/academia

    <Directory /var/www/academia>
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

Activa módulos habituales:

```bash
sudo a2enmod rewrite headers
sudo systemctl reload apache2
```

## Nginx

Ejemplo orientativo con PHP-FPM:

```nginx
server {
    listen 80;
    server_name academia.example.com;
    root /var/www/academia;
    index index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ ^/(uploads|models|pruebas|scripts)/ { deny all; }
    location ~* (Controller\.php$|^/config.*\.php$|\.(sql|md|txt|log|lock|json|ya?ml|ini|bak|dist)$) { deny all; }
    location = /manifest.json { try_files $uri =404; }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
    }

    location ~ /\. {
        deny all;
    }
}
```

## Configuración de producción

En producción:

- Usa HTTPS.
- Crea el administrador inicial desde CLI con una contraseña única.
- Usa un usuario MySQL dedicado.
- Desactiva la presentación de errores en la configuración efectiva de PHP y revisa `DEBUG_MODE` en `config.php` si se utiliza para correo.
- Revisa `upload_max_filesize` y `post_max_size`.
- Protege backups, logs y archivos `.sql` si quedan dentro del directorio público.
- Excluye `config.php`, `.env`, `vendor/` generado y `uploads/` sensibles de commits.

Ejemplo de `php.ini`:

```ini
display_errors = Off
log_errors = On
error_log = /var/log/php_errors.log
max_execution_time = 30
memory_limit = 256M
upload_max_filesize = 10M
post_max_size = 10M
```

## Correo SMTP

El sistema puede enviar avisos con PHPMailer. Configura `config.php` a partir de `config.example.php`:

```php
define('MAIL_HOST', 'smtp.example.com');
define('MAIL_PORT', 587);
define('MAIL_USERNAME', 'usuario@example.com');
define('MAIL_PASSWORD', 'password');
define('MAIL_ENCRYPTION', 'tls');
define('MAIL_FROM', 'no-reply@example.com');
define('MAIL_FROM_NAME', 'Academia Alma Mater');
```

## Backups

Base de datos:

```bash
mysqldump -u academia_user -p almamater > backup_$(date +%Y%m%d_%H%M%S).sql
```

Archivos subidos:

```bash
tar -czf uploads_$(date +%Y%m%d_%H%M%S).tar.gz uploads/
```

Restaura primero la base y después `uploads/` para mantener referencias de archivos consistentes.

## Verificación posterior

- Abrir `/login.php`.
- Entrar como administrador.
- Confirmar que `/index.php` carga métricas del panel.
- Crear o editar un alumno de prueba.
- Subir un archivo pequeño en la ficha del alumno.
- Registrar asistencia y revisar reportes.
- Probar `/api.php?recurso=estado` con sesión iniciada.

## Límites del entorno de desarrollo

Compose es solo para desarrollo local: usa HTTP, monta el repositorio y no expone MySQL al host. No lo publiques en Internet. Para producción usa HTTPS, credenciales independientes, un usuario MySQL con permisos mínimos y una raíz web que deniegue `uploads`, `models`, `pruebas`, `scripts`, archivos ocultos, SQL, configuración y documentación. Las reglas `.htaccess` incluidas requieren Apache con `AllowOverride All`; con Nginx u otro servidor se deben aplicar reglas equivalentes antes de publicar. No se confía en cabeceras de proxy para determinar si la cookie requiere Secure: termina TLS en PHP/Apache o configura de forma segura el proxy y el servidor.

La secuencia canónica de instalación limpia es `almamater.sql`, `database_schema_updates.sql`, `database_priority_medium_updates.sql`, `database_advanced_updates.sql`, `database_review_fixes.sql`, en ese orden. `optimizaciones.sql` es histórico y no debe combinarse con esta secuencia. Los registros actuales de `almamater.sql` son ficticios. Las versiones anteriores en el historial Git incluyen registros de origen desconocido potencialmente personales y requieren revisión independiente antes de publicar. La secuencia está destinada a bases nuevas; no la ejecutes sobre datos persistentes sin respaldo y revisión específica.

El rol `teacher` conserva acceso amplio a todos los alumnos, pagos y documentos. La limitación de login es local a cada instancia, por IP y con ventana de 15 minutos; tras reinicios o en despliegues con varios servidores necesita un control compartido en el perímetro.

En un volumen MySQL ya inicializado, las variables `MYSQL_USER` y `MYSQL_PASSWORD` de la imagen no crean ni actualizan usuarios automáticamente. Un administrador de la base deberá proporcionar por separado el usuario de aplicación y sus permisos; no reinicies ni elimines el volumen para aplicar esta configuración. La retirada de la cuenta predeterminada de los scripts solo afecta a instalaciones nuevas: revisa y cambia las credenciales de cualquier cuenta ya existente.


## Validaciones pendientes

La instalación limpia en MySQL 8.4 se ha probado en una base de datos temporal. La migración de datos antiguos desde el volumen `db_data` **no está validada**; antes de usar datos existentes debe ensayarse por separado. El flujo actualizado de GitHub Actions se ha probado localmente, pero **está pendiente de ejecución remota** en GitHub.

No existe una certificación completa de accesibilidad WCAG.
