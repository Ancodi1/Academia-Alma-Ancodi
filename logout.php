<?php
require_once __DIR__ . '/models/csrf.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_POST['csrf_token']) || !is_string($_POST['csrf_token']) || !validarTokenCSRF($_POST['csrf_token'])) {
    http_response_code(403);
    exit('Solicitud no válida');
}
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $params['path'], 'domain' => $params['domain'], 'secure' => $params['secure'], 'httponly' => true, 'samesite' => 'Lax']);
}
session_destroy();
header('Location: /login.php');
exit;
