<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sova_json_response(405, ['ok' => false, 'error' => 'Метод не поддерживается']);
}

sova_require_admin();
$rootDir = dirname(__DIR__, 2);
$worksPath = $rootDir . '/works.json';

$decoded = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($decoded) || !isset($decoded['works']) || !is_array($decoded['works'])) {
    sova_json_response(400, ['ok' => false, 'error' => 'Некорректная структура works.json']);
}

sova_backup_file($rootDir, $worksPath, 'works');
$encoded = json_encode($decoded, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
if (file_put_contents($worksPath, $encoded . "\n", LOCK_EX) === false) {
    sova_json_response(500, ['ok' => false, 'error' => 'Не удалось сохранить works.json']);
}

sova_json_response(200, ['ok' => true, 'count' => count($decoded['works'])]);
