# Called by the Windows scheduled task "Kanerika nightly watch" (every 30 min, 22:00-05:00).
# The script itself makes sure it runs only once per night.
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
Set-Location -LiteralPath $root
New-Item -ItemType Directory -Force wp-exports\watch | Out-Null
$log = Join-Path $root 'wp-exports\watch\run.log'
"[$(Get-Date -Format s)] start" | Out-File $log -Append -Encoding utf8
& node node_modules\tsx\dist\cli.mjs scripts\watch\kanerika-watch.ts --nightly 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
"[$(Get-Date -Format s)] exit $LASTEXITCODE" | Out-File $log -Append -Encoding utf8

# Media check, once a night too: images the CMS uses must be on the live site; missing ones are uploaded.
$now = Get-Date
$night = if ($now.Hour -lt 5) { $now.AddDays(-1).ToString('yyyy-MM-dd') } else { $now.ToString('yyyy-MM-dd') }
$stamp = Join-Path $root 'wp-exports\watch\media-last-run.txt'
$inWindow = $now.Hour -ge 22 -or $now.Hour -lt 5
$done = (Test-Path $stamp) -and ((Get-Content $stamp -Raw).Trim() -eq $night)
if ($inWindow -and -not $done) {
  "[$(Get-Date -Format s)] media check start" | Out-File $log -Append -Encoding utf8
  & node node_modules\tsx\dist\cli.mjs scripts\watch\media-check.ts --upload 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
  if ($LASTEXITCODE -eq 0) { $night | Out-File $stamp -Encoding ascii -NoNewline }
  "[$(Get-Date -Format s)] media check exit $LASTEXITCODE" | Out-File $log -Append -Encoding utf8
}
