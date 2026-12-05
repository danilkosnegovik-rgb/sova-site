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

if (!isset($_FILES['file'])) {
    sova_json_response(400, ['ok' => false, 'error' => 'Файл не передан (возможно, превышен лимит post_max_size на хостинге)']);
}
if ($_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $errCode = (int)$_FILES['file']['error'];
    if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
        sova_json_response(400, ['ok' => false, 'error' => 'Файл превышает лимит upload_max_filesize в настройках PHP хостинга']);
    }
    sova_json_response(400, ['ok' => false, 'error' => 'Ошибка загрузки файла (код ' . $errCode . ')']);
}

$file = $_FILES['file'];
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);

$allowedImages = ['image/webp', 'image/jpeg', 'image/png', 'image/gif'];
$allowedVideos = ['video/mp4', 'video/webm'];
$isVideo = in_array($mime, $allowedVideos, true);
$isImage = in_array($mime, $allowedImages, true);

if (!$isImage && !$isVideo) {
    sova_json_response(400, ['ok' => false, 'error' => 'Недопустимый формат файла: ' . $mime . '. Разрешены фото (WebP/JPG/PNG) и видео (MP4/WebM)']);
}

$maxImageSize = (int)($config['max_file_size'] ?? (15 * 1024 * 1024));
$maxVideoSize = (int)($config['max_video_size'] ?? (50 * 1024 * 1024));
$maxSize = $isVideo ? $maxVideoSize : $maxImageSize;
if ($file['size'] > $maxSize) {
    $limitMb = (int)round($maxSize / (1024 * 1024));
    sova_json_response(400, ['ok' => false, 'error' => 'Файл превышает допустимый размер (' . $limitMb . ' МБ)']);
}

$rawName = (string)($_POST['filename'] ?? $file['name']);
$baseName = preg_replace('/[^a-zA-Z0-9_-]/', '', pathinfo($rawName, PATHINFO_FILENAME));
if ($baseName === '') {
    $baseName = ($isVideo ? 'video-' : 'photo-') . time();
}

$keepExt = ($_POST['keepExtension'] ?? '') === '1';
$origExt = strtolower((string)pathinfo($rawName, PATHINFO_EXTENSION));
if ($isVideo) {
    $targetExt = ($mime === 'video/webm' || $origExt === 'webm') ? 'webm' : 'mp4';
} else {
    $targetExt = ($keepExt && in_array($origExt, ['webp', 'png', 'jpg', 'jpeg'], true)) ? $origExt : 'webp';
}
$targetFilename = $baseName . '.' . $targetExt;
$targetPath = $assetsDir . '/' . $targetFilename;

if (!$isVideo && $targetExt === 'webp' && $mime !== 'image/webp') {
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
