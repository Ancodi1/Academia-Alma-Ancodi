<?php
require_once __DIR__ . '/models/session.php';
require_once __DIR__ . '/models/csrf.php';
require_once __DIR__ . '/models/login_limit.php';
require_once("models/mysqlConnect.php");

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (!validarTokenCSRF($_POST['csrf_token'] ?? null)) { http_response_code(403); exit('Solicitud no válida'); }
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!limitarLogin($ip, true)) { http_response_code(429); exit('Demasiados intentos. Inténtalo más tarde.'); }
    $username = is_string($_POST['username'] ?? null) ? $_POST['username'] : '';
    $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
    
    $conn = new mysqlConn();
    $stmt = $conn->preparar("SELECT id, password, role, idAlumno FROM Usuario WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($row = $result->fetch_assoc()) {
        if (password_verify($password, $row['password'])) {
            session_regenerate_id(true);
            unset($_SESSION['csrf_token']);
            $_SESSION['user_id'] = $row['id'];
            $_SESSION['role'] = $row['role'];
            $_SESSION['idAlumno'] = $row['idAlumno'];
            header("Location: " . (in_array($row['role'], ['student', 'family']) ? "portal.php" : "index.php"));
            exit;
        }
    }
    $error = "Credenciales inválidas";
}

?>
<!DOCTYPE html>
<html>
<head>
    <link rel="stylesheet" type="text/css" href="academia.css">
    <link href='https://fonts.googleapis.com/css?family=Actor' rel='stylesheet'>
    <meta charset="utf-8">
    <title>Login - Refuerzo Escolar</title>
</head>
<body class="page-login">
    <div id="contenido" class="login-container">
        <div class="login-card">
            <h1>Inicio de sesión</h1>
            <?php if (isset($error)) echo "<p class='aviso error'>$error</p>"; ?>
            <form method="post" class="login-form">
                <input type="hidden" name="csrf_token" value="<?php echo htmlspecialchars(generarTokenCSRF(), ENT_QUOTES, 'UTF-8'); ?>">
                <div class="form-group">
                    <label for="username">Usuario</label>
                    <input type="text" id="username" name="username" placeholder="admin" required>
                </div>
                <div class="form-group">
                    <label for="password">Contraseña</label>
                    <input type="password" id="password" name="password" required>
                </div>
                <button type="submit">Iniciar Sesión</button>
            </form>
        </div>
    </div>
</body>
</html>
