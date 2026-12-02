<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sova_json_response(405, ['ok' => false, 'error' => 'Метод не поддерживается']);
}

$config = sova_require_admin();
$rootDir = dirname(__DIR__, 2);
$assetsDir = $rootDir . '/assets';

if (!is_dir($assetsDir) && !mkdir($assetsDir, 0755, true)) {
    sova_json_response(500, ['ok' => false, 'error' => 'Не удалось создать папку assets']);
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    sova_json_response(400, ['ok' => false, 'error' => 'Файл не передан или повреждён']);
}

$file = $_FILES['file'];
$maxSize = (int)($config['max_file_size'] ?? (15 * 1024 * 1024));
if ($file['size'] > $maxSize) {
    sova_json_response(400, ['ok' => false, 'error' => 'Файл превышает допустимый размер (15 МБ)']);
}

$rawName = (string)($_POST['filename'] ?? $file['name']);
$baseName = preg_replace('/[^a-zA-Z0-9_-]/', '', pathinfo($rawName, PATHINFO_FILENAME));
if ($baseName === '') {
    $baseName = 'photo-' . time();
}

$keepExt = ($_POST['keepExtension'] ?? '') === '1';
$origExt = strtolower((string)pathinfo($rawName, PATHINFO_EXTENSION));
$targetExt = ($keepExt && in_array($origExt, ['webp', 'png', 'jpg', 'jpeg'], true)) ? $origExt : 'webp';
$targetFilename = $baseName . '.' . $targetExt;
$targetPath = $assetsDir . '/' . $targetFilename;

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$allowed = ['image/webp', 'image/jpeg', 'image/png', 'image/gif'];
if (!in_array($mime, $allowed, true)) {
    sova_json_response(400, ['ok' => false, 'error' => 'Недопустимый формат изображения: ' . $mime]);
}

if ($targetExt === 'webp' && $mime !== 'image/webp') {
    if (!function_exists('imagewebp')) {
        sova_json_response(500, ['ok' => false, 'error' => 'На сервере не включена поддержка WebP в PHP GD']);
    }
    $img = null;
    if ($mime === 'image/jpeg') {
        $img = @imagecreatefromjpeg($file['tmp_name']);
    } elseif ($mime === 'image/png') {
        $img = @imagecreatefrompng($file['tmp_name']);
        if ($img) {
            imagepalettetotruecolor($img);
            imagealphablending($img, true);
            imagesavealpha($img, true);
        }
    } elseif ($mime === 'image/gif') {
        $img = @imagecreatefromgif($file['tmp_name']);
    }

    if (!$img) {
        sova_json_response(400, ['ok' => false, 'error' => 'Не удалось декодировать изображение']);
    }
    $quality = (int)($config['webp_quality'] ?? 82);
    $ok = imagewebp($img, $targetPath, $quality);
    imagedestroy($img);
    if (!$ok) {
        sova_json_response(500, ['ok' => false, 'error' => 'Ошибка конвертации в WebP на сервере']);
    }
} else {
    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        sova_json_response(500, ['ok' => false, 'error' => 'Не удалось сохранить файл']);
    }
}

sova_json_response(200, [
    'ok' => true,
    'path' => '/assets/' . $targetFilename,
    'size' => filesize($targetPath) ?: 0
]);
