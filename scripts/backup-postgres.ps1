param(
  [string]$Container = "horizonps-postgres-1",
  [string]$OutputDir = ".\backups"
)

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$file = Join-Path $OutputDir "hrms-lite-$timestamp.sql"
docker exec $Container pg_dump -U hrms hrms_lite | Out-File -Encoding utf8 $file
Write-Host "Backup written to $file"
