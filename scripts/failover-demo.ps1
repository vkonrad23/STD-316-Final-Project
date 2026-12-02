param(
    [int]$DurationSeconds = 60,
    [int]$IntervalMilliseconds = 250,
    [string]$Url = "http://127.0.0.1:8080/health/ready",
    [string]$OutputPath = "failover-results.csv"
)

$ErrorActionPreference = "Stop"
$records = [System.Collections.Generic.List[object]]::new()
$deadline = [DateTimeOffset]::UtcNow.AddSeconds($DurationSeconds)
$firstFailure = $null
$outageSeconds = $null

Write-Host "Polling $Url for $DurationSeconds seconds. Delete one RocketBench pod in another terminal."
while ([DateTimeOffset]::UtcNow -lt $deadline) {
    $timestamp = [DateTimeOffset]::UtcNow
    $stopwatch = [Diagnostics.Stopwatch]::StartNew()
    try {
        $response = Invoke-WebRequest -Uri $Url -TimeoutSec 2 -UseBasicParsing
        $status = [int]$response.StatusCode
        $result = "ok"
        $errorMessage = ""
        if ($null -ne $firstFailure) {
            $outageSeconds = [math]::Round(($timestamp - $firstFailure).TotalSeconds, 2)
            Write-Host "Service recovered at $($timestamp.ToString('o')); approximate failed-request window: $outageSeconds seconds."
            $firstFailure = $null
        }
    } catch {
        $status = 0
        $result = "failed"
        $errorMessage = $_.Exception.Message
        if ($null -eq $firstFailure) { $firstFailure = $timestamp }
    } finally {
        $stopwatch.Stop()
    }
    $records.Add([pscustomobject]@{
        timestamp_utc = $timestamp.ToString("o")
        result = $result
        status_code = $status
        elapsed_ms = [math]::Round($stopwatch.Elapsed.TotalMilliseconds, 1)
        error = $errorMessage
    })
    Start-Sleep -Milliseconds $IntervalMilliseconds
}

$records | Export-Csv -Path $OutputPath -NoTypeInformation
if ($null -ne $firstFailure) {
    Write-Warning "No recovery observed before polling ended. Review $OutputPath and the cluster state."
} elseif ($null -eq $outageSeconds) {
    $failures = @($records | Where-Object result -eq "failed").Count
    Write-Host "Observed $failures failed requests across $($records.Count) samples. Poll interval: $IntervalMilliseconds ms."
    if ($failures -eq 0) {
        Write-Host "No outage was observed at the configured sampling interval."
    }
}
Write-Host "Saved request log to $OutputPath"
