# Focus Lock native messaging host
# Chrome launches this via host.bat and talks to it over stdin/stdout using
# the native messaging protocol: a 4-byte little-endian length prefix
# followed by that many bytes of UTF-8 JSON, in both directions.

$ErrorActionPreference = "Stop"

$stdin = [Console]::OpenStandardInput()
$stdout = [Console]::OpenStandardOutput()

function Send-Response([string]$json) {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $lengthPrefix = [BitConverter]::GetBytes([int32]$bytes.Length)
    $stdout.Write($lengthPrefix, 0, 4)
    $stdout.Write($bytes, 0, $bytes.Length)
    $stdout.Flush()
}

try {
    # Read (and discard) the incoming message — we don't need its contents,
    # any message from the extension just means "open the planner".
    $lengthBytes = New-Object byte[] 4
    $stdin.Read($lengthBytes, 0, 4) | Out-Null
    $msgLength = [BitConverter]::ToInt32($lengthBytes, 0)
    if ($msgLength -gt 0) {
        $msgBytes = New-Object byte[] $msgLength
        $offset = 0
        while ($offset -lt $msgLength) {
            $n = $stdin.Read($msgBytes, $offset, $msgLength - $offset)
            if ($n -le 0) { break }
            $offset += $n
        }
    }

    # Build today's day planner path: MMddyyyy.md
    $today = Get-Date -Format "MMddyyyy"
    $plannerDir = "C:\Users\Exaforte\OneDrive\Obsidian\Vaults\Personal\Day Planners"
    $plannerPath = Join-Path $plannerDir ($today + ".md")

    if (-not (Test-Path $plannerDir)) {
        New-Item -ItemType Directory -Path $plannerDir -Force | Out-Null
    }
    if (-not (Test-Path $plannerPath)) {
        New-Item -ItemType File -Path $plannerPath -Force | Out-Null
    }

    Start-Process -FilePath "notepad.exe" -ArgumentList "`"$plannerPath`""

    $escapedPath = $plannerPath -replace '\\', '\\\\'
    Send-Response ('{"status":"ok","path":"' + $escapedPath + '"}')
}
catch {
    $escapedMessage = $_.Exception.Message -replace '\\', '\\\\' -replace '"', '\"'
    Send-Response ('{"status":"error","message":"' + $escapedMessage + '"}')
}
