<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

sova_require_admin();
$rootDir = dirname(__DIR__, 2);
$assetsDir = $rootDir . '/assets';

$items = [];
if (is_dir($assetsDir)) {
    foreach (scandir($assetsDir) ?: [] as $name) {
        if ($name === '.' || $name === '..') {
            continue;
        }
        $full = $assetsDir . '/' . $name;
        if (is_file($full)) {
            $items[] = [
                'name' => $name,
                'path' => '/assets/' . $name,
                'size' => filesize($full) ?: 0,
                'mtime' => filemtime($full) ?: 0
            ];
        }
    }
}

sova_json_response(200, ['ok' => true, 'files' => $items]);
