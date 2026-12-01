<?php
require_once(__DIR__ . "/ArchivoController.php");
require_once(__DIR__ . "/../models/csrf.php");
require_once(__DIR__ . "/../models/auth.php");

requerirInterno();

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Location: ../editorAlumnos.php");
    exit;
}

if (!isset($_POST['csrf_token']) || !validarTokenCSRF($_POST['csrf_token'])) {
    header("Location: ../archivosAlumno.php?id=" . intval($_POST['idAlumno'] ?? 0) . "&error=csrf");
    exit;
}

$idAlumno = isset($_POST['idAlumno']) ? intval($_POST['idAlumno']) : 0;
$controller = new ArchivoController();

if (isset($_POST['eliminarArchivo'])) {
    $idArchivo = isset($_POST['idArchivo']) ? intval($_POST['idArchivo']) : 0;
    $archivo = $controller->getArchivo($idArchivo);
    if ($archivo && intval($archivo['idAlumno']) === $idAlumno && $controller->eliminarArchivo($idArchivo)) {
        $ruta = __DIR__ . "/../" . $archivo['ruta'];
        $base = realpath(__DIR__ . '/../uploads/alumnos');
        $ruta = realpath($ruta);
        if ($base && $ruta && strpos($ruta, $base . DIRECTORY_SEPARATOR) === 0 && is_file($ruta)) @unlink($ruta);
        header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&mensaje=eliminado");
        exit;
    }
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=eliminar");
    exit;
}

if ($idAlumno <= 0 || !isset($_FILES['archivoAlumno']) || $_FILES['archivoAlumno']['error'] !== UPLOAD_ERR_OK) {
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=archivo");
    exit;
}

$permitidas = ['jpg', 'jpeg', 'png', 'gif', 'pdf'];
$mimePermitidos = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif', 'pdf' => 'application/pdf'];
$maxBytes = 5 * 1024 * 1024;
$original = basename($_FILES['archivoAlumno']['name']);
$extension = strtolower(pathinfo($original, PATHINFO_EXTENSION));
if (!in_array($extension, $permitidas)) {
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=tipo");
    exit;
}
if ($_FILES['archivoAlumno']['size'] > $maxBytes) {
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=tamano");
    exit;
}
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($_FILES['archivoAlumno']['tmp_name']);
if (!isset($mimePermitidos[$extension]) || $mime !== $mimePermitidos[$extension]) {
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=tipo");
    exit;
}

$uploadDir = __DIR__ . '/../uploads/alumnos/';
if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
$fileName = bin2hex(random_bytes(24)) . '.' . $extension;
$original = substr(preg_replace('/[\x00-\x1F\x7F]/', '', $original), 0, 255);
$targetFile = $uploadDir . $fileName;

if (move_uploaded_file($_FILES['archivoAlumno']['tmp_name'], $targetFile)) {
    $tipo = isset($_POST['tipo']) ? trim($_POST['tipo']) : 'documento';
    chmod($targetFile, 0640);
    if (!$controller->guardarArchivo($idAlumno, $original, $tipo, 'uploads/alumnos/' . $fileName)) { unlink($targetFile); header('Location: ../archivosAlumno.php?id=' . $idAlumno . '&error=subida'); exit; }
    header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&mensaje=subido");
    exit;
}

header("Location: ../archivosAlumno.php?id=" . $idAlumno . "&error=subida");
exit;
?>
