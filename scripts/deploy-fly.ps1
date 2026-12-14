# Deploys Gassy Watch Repair to Fly.io (run from project root).
# Prerequisites: flyctl installed and `fly auth login` completed.

$ErrorActionPreference = "Continue"

function Ensure-FlyOnPath {
  $flyBin = Join-Path $HOME ".fly\bin"
  if (Test-Path $flyBin) {
    $env:Path = "$flyBin;" + $env:Path
  }
}

Ensure-FlyOnPath

if (-not (Get-Command fly -ErrorAction SilentlyContinue)) {
  Write-Host "flyctl is not installed."
  Write-Host "Install: https://fly.io/docs/hands-on/install-flyctl/"
  Write-Host 'Or: powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"'
  exit 1
}

$app = "gassy-watch-repair"
if (Test-Path "fly.toml") {
  $match = Select-String -Path "fly.toml" -Pattern '^\s*app\s*=\s*"([^"]+)"' | Select-Object -First 1
  if ($match) { $app = $match.Matches[0].Groups[1].Value }
}

Write-Host "Using Fly app: $app"

$whoami = fly auth whoami 2>$null
if (-not $whoami) {
  Write-Host "Not logged in to Fly. Run: fly auth login"
  exit 1
}
Write-Host "Logged in as: $whoami"

$appExists = $false
$statusOut = fly status -a $app 2>&1 | Out-String
if ($LASTEXITCODE -eq 0) {
  $appExists = $true
}

if (-not $appExists) {
  Write-Host "App not found yet. Creating from fly.toml..."
  fly apps create $app --yes 2>&1 | Write-Host
  if ($LASTEXITCODE -ne 0) {
    Write-Host "If the name is taken, edit app = ... in fly.toml and rerun."
    # Continue — launch/deploy may still attach to an existing config.
  }
}

$vols = fly volumes list -a $app 2>&1 | Out-String
if ($vols -notmatch "gassy_data") {
  Write-Host "Creating 1GB volume gassy_data in sin..."
  fly volumes create gassy_data --region sin --size 1 -a $app --yes 2>&1 | Write-Host
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Volume create failed. You may need to create it once in the Fly dashboard."
  }
}

$secret = -join ((1..48) | ForEach-Object { "{0:x}" -f (Get-Random -Max 16) })
$hostUrl = "https://$app.fly.dev"

Write-Host "Setting secrets AUTH_SECRET and APP_URL=$hostUrl"
fly secrets set "AUTH_SECRET=$secret" "APP_URL=$hostUrl" -a $app 2>&1 | Write-Host

Write-Host "Deploying..."
fly deploy -a $app
if ($LASTEXITCODE -ne 0) {
  Write-Host "Deploy failed."
  exit $LASTEXITCODE
}

Write-Host ""
Write-Host "Done. Open: $hostUrl"
Write-Host "Demo staff: admin@gassy.local / admin123"
Write-Host "Demo customer: user@gassy.local / user123"
