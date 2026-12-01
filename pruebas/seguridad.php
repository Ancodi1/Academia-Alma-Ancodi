<?php
// Pruebas aisladas de las funciones puras de autorización y CSRF.
require_once __DIR__ . '/../models/csrf.php';
require_once __DIR__ . '/../models/auth.php';

function comprobar($condicion, $mensaje) {
    if (!$condicion) {
        fwrite(STDERR, "FALLO: $mensaje\n");
        exit(1);
    }
}

$_SESSION = [];
comprobar(!validarTokenCSRF(null), 'un token ausente debe rechazarse');
$token = generarTokenCSRF();
comprobar(strlen($token) === 64 && validarTokenCSRF($token), 'token generado válido');
comprobar(!validarTokenCSRF($token . 'x') && !validarTokenCSRF([]), 'tokens inválidos');
comprobar(generarTokenCSRF() === $token, 'el token se mantiene durante la sesión');
unset($_SESSION['csrf_token']);
comprobar(!validarTokenCSRF($token), 'token anterior invalidado');

foreach (['admin', 'teacher', 'student', 'family', 'desconocido'] as $rol) {
    $_SESSION['role'] = $rol;
    comprobar(usuarioActualEsAdmin() === ($rol === 'admin'), "admin: $rol");
    comprobar(usuarioActualEsInterno() === in_array($rol, ['admin', 'teacher'], true), "interno: $rol");
    comprobar(usuarioActualEsPortal() === in_array($rol, ['student', 'family'], true), "portal: $rol");
    comprobar(usuarioActualTieneRol(['admin', 'teacher']) === in_array($rol, ['admin', 'teacher'], true), "roles: $rol");
}
$params = session_get_cookie_params();
comprobar($params['httponly'] && $params['samesite'] === 'Lax', 'atributos de cookie');
session_destroy();
echo "Pruebas de CSRF, roles y atributos de sesión superadas.\n";
