param(
  [string]$ComposeFile = "infra/docker-compose.yml",
  [string]$OutputDir = "backups",
  [string]$DatabaseUser = "hrms",
  [string]$DatabaseName = "hrms_lite"
)

$ErrorActionPreference = "Stop"

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$postgres = docker compose -f $ComposeFile ps --status running --services | Select-String -Pattern "^postgres$"
if (-not $postgres) {
  throw "Postgres container is not running. Start it with: docker compose -f $ComposeFile up -d postgres"
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $OutputDir "postgres-$timestamp.dump"

docker compose -f $ComposeFile exec -T postgres pg_dump -U $DatabaseUser -Fc $DatabaseName > $target

if (-not (Test-Path $target) -or ((Get-Item $target).Length -le 0)) {
  throw "Backup failed or produced an empty file: $target"
}

Write-Output "Backup created: $target"
