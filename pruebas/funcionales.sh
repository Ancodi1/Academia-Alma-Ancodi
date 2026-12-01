#!/bin/sh
# Solo crea contenedores y una red temporales; MySQL mantiene sus datos en tmpfs.
set -eu
image=${TEST_IMAGE:-academia-ci}
name="academia-test-$$"
net="$name-net"
db="$name-db"
web="$name-web"
cleanup() { code=$?; if [ "$code" != 0 ]; then docker logs "$web" 2>&1 | tail -30 || :; fi; docker rm -f "$web" "$db" >/dev/null 2>&1 || :; docker network rm "$net" >/dev/null 2>&1 || :; }
trap cleanup EXIT HUP INT TERM
docker network create --internal "$net" >/dev/null
docker run -d --name "$db" --network "$net" --tmpfs /var/lib/mysql:rw,size=512m -e MYSQL_ROOT_PASSWORD=temporary-test-only -e MYSQL_DATABASE=academia -e MYSQL_USER=academia_user -e MYSQL_PASSWORD=temporary-test-only mysql:8.4 >/dev/null
ready=0
for i in $(seq 1 90); do
    if docker exec "$db" mysql -uroot -ptemporary-test-only academia -e "SELECT 1" >/dev/null 2>&1; then ready=1; break; fi
    sleep 1
done
[ "$ready" = 1 ] || { docker logs "$db"; exit 1; }
for f in almamater.sql database_schema_updates.sql database_priority_medium_updates.sql database_advanced_updates.sql database_review_fixes.sql; do
    docker exec -i "$db" mysql -uroot -ptemporary-test-only academia < "$f"
done
docker run -d --name "$web" --network "$net" --network-alias web -e DB_HOST="$db" -e DB_USER=academia_user -e DB_PASSWORD=temporary-test-only -e DB_NAME=academia "$image" >/dev/null
docker exec "$web" sh -c 'openssl req -x509 -nodes -newkey rsa:2048 -keyout /tmp/test.key -out /tmp/test.crt -days 1 -subj /CN=web >/dev/null 2>&1 && a2enmod ssl >/dev/null && printf "<VirtualHost *:443>\nServerName web\nDocumentRoot /var/www/html\nSSLEngine on\nSSLCertificateFile /tmp/test.crt\nSSLCertificateKeyFile /tmp/test.key\n</VirtualHost>\n" > /etc/apache2/sites-available/test-ssl.conf && a2ensite test-ssl >/dev/null && apache2ctl graceful'
docker exec "$web" sh -c 'mkdir -p uploads/alumnos && printf "documento ficticio uno" > uploads/alumnos/uno.pdf && printf "documento ficticio dos" > uploads/alumnos/dos.pdf && chown -R www-data:www-data uploads/alumnos'
hash=$(docker exec "$web" php -r 'echo password_hash("temporary-test-only", PASSWORD_DEFAULT);')
docker exec -i "$db" mysql -uroot -ptemporary-test-only academia <<SQL
INSERT INTO Usuario (username,password,role,idAlumno) VALUES ('admin','$hash','admin',NULL),('teacher','$hash','teacher',NULL),('student','$hash','student',1),('family','$hash','family',1);
INSERT INTO Archivo (idAlumno,nombre_archivo,tipo,ruta) VALUES (1,'uno.pdf','documento','uploads/alumnos/uno.pdf'),(2,'dos.pdf','documento','uploads/alumnos/dos.pdf');
SQL
docker run --rm --network "$net" --read-only --mount "type=bind,src=$PWD/pruebas,dst=/tests,readonly" node:24-bookworm-slim node /tests/http.mjs

if [ "${BROWSER_TEST:-0}" = 1 ]; then
    ip=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$web")
    TEST_HOST="$ip" node pruebas/navegador.mjs
fi
