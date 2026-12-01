# Academia Alma Mater

[![PHP 8.4](https://img.shields.io/badge/PHP-8.4-777BB4?logo=php&logoColor=white)](https://www.php.net/)
[![MySQL 8.4](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![Licencia MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub Actions CI](https://github.com/Ancodi1/Academia-Alma-Ancodi/actions/workflows/ci.yml/badge.svg)](https://github.com/Ancodi1/Academia-Alma-Ancodi/actions/workflows/ci.yml)

[English](#english)

Aplicación web de gestión académica para centros de refuerzo escolar. Reúne la operación diaria del equipo y ofrece un portal para alumnado y familias. Está desarrollada en PHP y MySQL, con interfaz en español.

## Vista general / Overview

![Panel de control con indicadores, clases y ausencias / Dashboard with metrics, classes and absences](docs/media/01_panel.webp)

[Ver vídeo de demostración / Watch the demo](docs/media/Academia_Alma_Mater_demo.mp4)

### Galería / Gallery

| Panel / Dashboard | Alumnos / Students |
| --- | --- |
| ![Panel de control con métricas académicas / Dashboard with academic metrics](docs/media/01_panel.webp) | ![Lista de alumnos con filtros y exportación / Student list with filters and export options](docs/media/02_alumnos.webp) |
| **Asignaturas / Subjects** | **Calendario / Timetable** |
| ![Gestión y búsqueda de asignaturas / Subject management and search](docs/media/03_asignaturas.webp) | ![Calendario semanal de clases / Weekly class timetable](docs/media/04_calendario.webp) |
| **Tareas / Assignments** | **Reportes / Reports** |
| ![Creación de tareas y seguimiento de entregas / Assignment creation and submission tracking](docs/media/05_tareas.webp) | ![Reportes de promedios y exportación / Average grade reports and export options](docs/media/06_reportes.webp) |
| **Usuarios y roles / Users and roles** | **Pagos / Payments** |
| ![Administración de usuarios y roles / User and role administration](docs/media/07_roles.webp) | ![Registro y consulta de pagos / Payment entry and tracking](docs/media/08_pagos.webp) |

## Funcionalidades

- Alumnos, asignaturas, matrículas, profesores y horarios semanales.
- Asistencia individual y en bloque, exámenes, tareas y seguimiento académico.
- Pagos, documentos de alumnos, panel de indicadores y reportes exportables.
- Portal para alumnado y familias, administración de usuarios y registro de acciones sensibles.
- API JSON con sesión, interfaz adaptable y modo claro/oscuro.

## Tecnologías y arquitectura

PHP 8.4, MySQL 8.4, Apache, Composer y PHPMailer; HTML, CSS y JavaScript en el cliente. Docker Compose proporciona un entorno local. Las páginas PHP de la raíz utilizan controladores en `controllers/`, acceso a datos y servicios en `models/` y componentes comunes en `views/`. Los scripts `database_*.sql` amplían el esquema inicial; `pruebas/` contiene las comprobaciones automatizadas.

## Roles

| Rol | Acceso |
| --- | --- |
| `admin` | Gestión interna, usuarios y auditoría. |
| `teacher` | Gestión interna amplia, incluidos alumnos, pagos y documentos. |
| `student` | Portal del alumno vinculado. |
| `family` | Portal del alumno vinculado. |

## Instalación local

Requisitos: Docker y Docker Compose. Define contraseñas locales distintas y ejecuta:

```bash
export DB_PASSWORD='clave-local-unica'
export MYSQL_ROOT_PASSWORD='otra-clave-local-unica'
docker compose up -d --build
docker compose exec web php scripts/crear-admin.php USUARIO
```

El último comando solicita una contraseña de al menos 12 caracteres. Abre <http://localhost:8080>. MySQL solo está disponible en la red interna de Compose. La inicialización SQL se ejecuta únicamente al crear el volumen de base de datos. Para instalación manual, SMTP, permisos y despliegue, consulta [DEPLOYMENT.md](DEPLOYMENT.md).

## Pruebas

```bash
# Sintaxis PHP, excluyendo dependencias
find . -path ./vendor -prune -o -name '*.php' -type f -exec php -l {} \;
# Funciones de seguridad (requiere PHP)
php pruebas/seguridad.php
# Integración HTTP/HTTPS con MySQL temporal (requiere Docker)
docker build -t academia-ci .
TEST_IMAGE=academia-ci ./pruebas/funcionales.sh
```

El workflow de [CI](.github/workflows/ci.yml) añade validación de Composer y auditoría de dependencias. El resultado remoto se puede consultar en el badge de CI. Las pruebas no constituyen una certificación completa de accesibilidad WCAG.

## Estado y límites

La secuencia SQL está destinada a instalaciones nuevas. La migración de datos antiguos al volumen MySQL 8.4 no se ha validado. El SQL inicial contiene datos ficticios de prueba. El repositorio original conserva versiones anteriores con registros de origen desconocido potencialmente personales; este repositorio se publicó con historial nuevo.

El entorno Compose es para desarrollo local, no para exposición pública. Consulta las condiciones de operación y seguridad en [DEPLOYMENT.md](DEPLOYMENT.md). Contribuciones: [CONTRIBUTING.md](CONTRIBUTING.md). Historial: [CHANGELOG.md](CHANGELOG.md). Licencia: [MIT](LICENSE).

## English

Academia Alma Mater is a PHP and MySQL web application for managing a tutoring centre. Its Spanish-language interface supports staff workflows and a student and family portal. See the [overview, demo and gallery](#vista-general--overview) above.

**Features:** students, subjects, enrolments, teachers and schedules; attendance, exams and assignments; payments, student documents, dashboards and reports; user administration, audit logging and a session-protected JSON API.

**Stack and structure:** PHP 8.4, MySQL 8.4, Apache, Composer and PHPMailer, with HTML, CSS and JavaScript. Root PHP pages use `controllers/`, `models/` and shared `views/`; Docker Compose provides a local environment.

**Roles:** `admin` manages the application and users; `teacher` has broad access to academic records, payments and documents; `student` and `family` access the linked student's portal.

**Setup:** install Docker and Docker Compose, set distinct `DB_PASSWORD` and `MYSQL_ROOT_PASSWORD` environment variables, run `docker compose up -d --build`, then run `docker compose exec web php scripts/crear-admin.php USER`. Open <http://localhost:8080>. See [DEPLOYMENT.md](DEPLOYMENT.md) for manual setup and deployment.

**Testing:** the commands above check PHP syntax, security functions and HTTP/HTTPS integration with a temporary MySQL database. The GitHub Actions workflow also validates Composer metadata and audits dependencies; its current remote result is shown in the CI badge.

**Known limitations:** migration of existing data to the MySQL 8.4 volume has not been validated; the application does not have full WCAG certification. The initial SQL contains fictional test data. The original repository retains earlier records of unknown origin that may contain personal or academic data; this repository was published with a new history. Compose is intended for local development.
