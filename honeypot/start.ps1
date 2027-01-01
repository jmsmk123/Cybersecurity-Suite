# Start Trapman and the local agent recorder. Both stay on loopback.
param(
    [switch]$Token,
    [switch]$WithDns
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Trapman = Join-Path $Root "trapman"

if (-not (Test-Path (Join-Path $Trapman "src\main.js"))) {
    throw "Trapman is missing at $Trapman"
}

$env:TRAP_HOST = "127.0.0.1"
$env:DASH_HOST = "127.0.0.1"
$env:TRAP_PORT = "8088"
$env:DASH_PORT = "9091"
$env:TRAP_DOMAIN = "tarnwick.localhost"
$env:TRAP_COMPACT = "1"
$env:TRAP_CAPTURE = "0"

Set-Location $Trapman
if ($Token) {
    node src/token.js
    exit $LASTEXITCODE
}

$dns = $null
$ruleName = $null
$collector = $null
try {
    if ($WithDns) {
        $dns = Start-Process -FilePath "node" -ArgumentList (Join-Path $Root "local-dns.js") -WorkingDirectory $Root -PassThru -WindowStyle Hidden
        Start-Sleep -Seconds 1
        if ($dns.HasExited) {
            throw "Local DNS did not stay up. Port 53 may need an elevated PowerShell."
        }
        $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
        if ($admin) {
            $rule = Add-DnsClientNrptRule -Namespace ".tarnwick.localhost" -NameServers "127.0.0.1" -Comment "honeypot trapman" -PassThru
            $ruleName = $rule.Name
            Write-Host "Names:     *.tarnwick.localhost -> 127.0.0.1"
        } else {
            Write-Host "Names:     DNS is running, but this shell is not elevated, so Windows will not use it."
            Write-Host "           Re-run from an elevated PowerShell: .\start.ps1 -WithDns"
        }
    }

    Write-Host "Maze:      http://127.0.0.1:$($env:TRAP_PORT)"
    Write-Host "Dashboard: http://127.0.0.1:$($env:DASH_PORT)"
    Write-Host "Dossier:   $(Join-Path $Root 'collection\agents.json')"
    if (-not $WithDns) {
        Write-Host "Links to *.tarnwick.localhost need .\start.ps1 -WithDns from an elevated shell."
    }

    $collector = Start-Process -FilePath "node" -ArgumentList @((Join-Path $Root "collect.js"), "--watch") -WorkingDirectory $Root -PassThru -WindowStyle Hidden
    node src/main.js
} finally {
    if ($ruleName) {
        Remove-DnsClientNrptRule -Name $ruleName -Force
    }
    if ($dns -and -not $dns.HasExited) {
        Stop-Process -Id $dns.Id -Force
    }
    if ($collector -and -not $collector.HasExited) {
        Stop-Process -Id $collector.Id -Force
    }
}
