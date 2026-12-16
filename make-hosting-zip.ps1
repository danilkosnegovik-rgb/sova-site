# Сборка чистого ZIP-архива сайта С·О·В·А для загрузки на Sprinthost (Linux)
# Запуск: powershell -ExecutionPolicy Bypass -File .\make-hosting-zip.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$outZip = Join-Path (Split-Path -Parent $root) 'SOVA-Sprinthost-ready.zip'

$includeFiles = @(
  'index.html',
  'refresh.css',
  'premium.css',
  'newyear.css',
  'newyear.js',
  'fonts.css',
  'gallery.js',
  'services.js',
  'motion-calc.js',
  'works.json',
  '.htaccess',
  'robots.txt',
  'sitemap.xml',
  '404.html',
  'site.webmanifest',
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'admin.html',
  '.env'
)

$includeDirs = @('admin', 'assets')
$excludeAssets = @(
  'hero-mobile-centered.png',
  'sova-kitchen-poster.jpg',
  'sova-warehouse-new-poster.jpg'
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (Test-Path $outZip) { Remove-Item $outZip -Force }

$zip = [System.IO.Compression.ZipFile]::Open($outZip, [System.IO.Compression.ZipArchiveMode]::Create)
$count = 0
try {
  foreach ($f in $includeFiles) {
    $full = Join-Path $root $f
    if (Test-Path -LiteralPath $full) {
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $f, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      $count++
    }
  }
  foreach ($d in $includeDirs) {
    $dirFull = Join-Path $root $d
    if (-not (Test-Path -LiteralPath $dirFull)) { continue }
    Get-ChildItem -LiteralPath $dirFull -Recurse -File | ForEach-Object {
      if ($excludeAssets -contains $_.Name) { return }
      $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      $count++
    }
  }
} finally {
  $zip.Dispose()
}

$mb = [math]::Round((Get-Item $outZip).Length / 1MB, 2)
Write-Host "OK: $outZip ($count files, $mb MB)"
