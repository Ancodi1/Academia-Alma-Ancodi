<?php
// Un fichero por dirección IP; cada intento ocupa una ventana de 15 minutos.
function limitarLogin($ip, $registrarFallo = false) {
    $dir = sys_get_temp_dir() . '/academia-login-limit';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) return false;
    $file = @fopen($dir . '/' . hash('sha256', $ip), 'c+');
    if (!$file || !flock($file, LOCK_EX)) return false;
    $now = time();
    $data = json_decode(stream_get_contents($file), true);
    $attempts = is_array($data) ? array_values(array_filter($data, function ($t) use ($now) {
        return is_int($t) && $t > $now - 900;
    })) : [];
    $allowed = count($attempts) < 10;
    if ($registrarFallo && $allowed) $attempts[] = $now;
    rewind($file);
    ftruncate($file, 0);
    fwrite($file, json_encode($attempts));
    fflush($file);
    flock($file, LOCK_UN);
    fclose($file);
    return $allowed;
}
