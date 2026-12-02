param([switch]$Serve)

$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskUrl = 'http://127.0.0.1:4321/'
$taskRuntime = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies'
$taskPnpm = Join-Path $taskRuntime 'bin\fallback\pnpm.cmd'
$taskNodeDir = Join-Path $taskRuntime 'node\bin'

function Test-Preview {
    try {
        $taskResponse = Invoke-WebRequest -Uri $taskUrl -UseBasicParsing -TimeoutSec 2
        return ($taskResponse.StatusCode -eq 200)
    } catch { return $false }
}

if ($Serve) {
    Set-Location -LiteralPath $taskRoot
    if (Test-Path -LiteralPath $taskNodeDir) { $env:PATH = "$taskNodeDir;$env:PATH" }
    if (!(Test-Path -LiteralPath $taskPnpm)) { $taskPnpm = (Get-Command pnpm.cmd -ErrorAction Stop).Source }
    & $taskPnpm dev --host 127.0.0.1 --port 4321
    exit $LASTEXITCODE
}

try {
    if (!(Test-Preview)) {
        Write-Host 'Starting blog preview...'
        $taskLogDir = Join-Path $taskRoot 'preview'
        New-Item -ItemType Directory -Path $taskLogDir -Force | Out-Null
        $taskArguments = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -Serve' -f $PSCommandPath
        $taskProcess = Start-Process -FilePath "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -ArgumentList $taskArguments -WorkingDirectory $taskRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $taskLogDir 'local-preview.log') -RedirectStandardError (Join-Path $taskLogDir 'local-preview-error.log') -PassThru
        $taskReady = $false
        for ($taskAttempt = 0; $taskAttempt -lt 60; $taskAttempt++) {
            if (Test-Preview) { $taskReady = $true; break }
            if ($taskProcess.HasExited) { break }
            Start-Sleep -Seconds 1
        }
        if (!$taskReady) { throw "Preview did not start. See logs in: $taskLogDir" }
    }
    Start-Process $taskUrl
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    Read-Host 'Press Enter to close'
    exit 1
}
