param(
    [Parameter(Mandatory = $true)]
    [ValidateRange(1, 65535)]
    [int]$Port,

    [Parameter(Mandatory = $true)]
    [string]$Url,

    [ValidateRange(1, 30)]
    [int]$TimeoutSec = 2
)

$listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
$portIsListening = @($listeners | Where-Object { $_.Port -eq $Port }).Count -gt 0

if (-not $portIsListening) {
    Write-Output "FREE: TCP port $Port is available."
    exit 2
}

try {
    $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $TimeoutSec
    if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
        Write-Output "HEALTHY: $Url returned HTTP $($response.StatusCode)."
        exit 0
    }
}
catch {
    $healthError = $_.Exception.Message
}

$listenerPids = @(
    netstat -ano -p tcp |
        Select-String (":$Port\s+.*LISTENING\s+(\d+)\s*$") |
        ForEach-Object {
            if ($_.Line -match "LISTENING\s+(\d+)\s*$") { $matches[1] }
        } |
        Sort-Object -Unique
)
$pidText = if ($listenerPids.Count -gt 0) { $listenerPids -join "," } else { "unknown" }
$errorText = if ($healthError) { " Error: $healthError" } else { "" }

Write-Error "OCCUPIED: TCP port $Port is listening (PID: $pidText), but $Url is unhealthy.$errorText"
exit 3
