<?php
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/../models/mysqlConnect.php';
$username = $argv[1] ?? '';
if ($username === '' || strlen($username) > 50) { fwrite(STDERR, "Uso: php scripts/crear-admin.php USUARIO\n"); exit(1); }
fwrite(STDERR, "Contraseña (mínimo 12 caracteres): ");
$tty = function_exists('posix_isatty') && posix_isatty(STDIN);
if ($tty) shell_exec('stty -echo');
$password = rtrim(fgets(STDIN), "\r\n");
if ($tty) { shell_exec('stty echo'); fwrite(STDERR, "\n"); }
if (strlen($password) < 12) { fwrite(STDERR, "Contraseña demasiado corta.\n"); exit(1); }
$conn = new mysqlConn();
$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $conn->preparar("INSERT INTO Usuario (username, password, role) SELECT ?, ?, 'admin' WHERE NOT EXISTS (SELECT 1 FROM Usuario WHERE role = 'admin')");
if (!$stmt) { fwrite(STDERR, "No se pudo preparar la operación.\n"); exit(1); }
$stmt->bind_param('ss', $username, $hash);
if (!$stmt->execute() || $stmt->affected_rows !== 1) { fwrite(STDERR, "No se creó el administrador; comprueba si ya existe uno.\n"); exit(1); }
fwrite(STDOUT, "Administrador creado.\n");
