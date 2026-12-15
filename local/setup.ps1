# One-time setup of this PC as the office catalog server.
# Run:  powershell -ExecutionPolicy Bypass -File local\setup.ps1
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$data = Join-Path (Split-Path $repo -Parent) 'data'

Write-Host "1/4 Data folder: $data"
New-Item -ItemType Directory -Force (Join-Path $data 'uploads') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $data 'backups') | Out-Null

$secretFile = Join-Path $data 'jwt_secret'
if (-not (Test-Path $secretFile)) {
    $bytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    [IO.File]::WriteAllText($secretFile, [Convert]::ToBase64String($bytes))
    Write-Host '    Created a new login secret (jwt_secret).'
}

Write-Host '2/4 Installing packages...'
Push-Location $repo
npm install
Pop-Location

Write-Host '3/4 Allowing other office PCs to connect (Windows Firewall, port 3000)...'
$rule = 'GOMATIC katalog (port 3000)'
if (-not (Get-NetFirewallRule -DisplayName $rule -ErrorAction SilentlyContinue)) {
    $cmd = "New-NetFirewallRule -DisplayName '$rule' -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Domain"
    Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-Command', $cmd
}

Write-Host '4/4 Start the server automatically when Windows starts...'
$startup = [Environment]::GetFolderPath('Startup')
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path $startup 'GOMATIC katalog.lnk'))
$lnk.TargetPath = Join-Path $PSScriptRoot 'start-server.bat'
$lnk.WorkingDirectory = $repo
$lnk.WindowStyle = 7   # minimized
$lnk.Save()

Write-Host ''
Write-Host 'Setup done.'
if (-not (Test-Path (Join-Path $data 'catalog.db'))) {
    Write-Host 'Next: copy the data from the online site:'
    Write-Host '    node local\import-from-railway.mjs https://<online-site-address>'
}
Write-Host 'Then start the server: local\start-server.bat'
