<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sova_json_response(405, ['ok' => false, 'error' => 'Метод не поддерживается']);
}

sova_require_admin();
$rootDir = dirname(__DIR__, 2);
$indexPath = $rootDir . '/index.html';

$body = json_decode((string)file_get_contents('php://input'), true);
$html = is_array($body) ? (string)($body['html'] ?? '') : '';

if (strlen($html) < 5000 || stripos($html, '<!doctype html') === false || stripos($html, '</html>') === false) {
    sova_json_response(400, ['ok' => false, 'error' => 'Некорректный HTML-документ index.html']);
}

sova_backup_file($rootDir, $indexPath, 'index');
if (file_put_contents($indexPath, $html, LOCK_EX) === false) {
    sova_json_response(500, ['ok' => false, 'error' => 'Не удалось сохранить index.html']);
}

sova_json_response(200, ['ok' => true, 'size' => strlen($html)]);
