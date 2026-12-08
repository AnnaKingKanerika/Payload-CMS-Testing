# Called by the Windows scheduled task "Kanerika nightly watch" (every 30 min, 22:00-05:00).
# The script itself makes sure it runs only once per night.
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
Set-Location -LiteralPath $root
New-Item -ItemType Directory -Force wp-exports\watch | Out-Null
$log = Join-Path $root 'wp-exports\watch\run.log'
"[$(Get-Date -Format s)] start" | Out-File $log -Append -Encoding utf8
& node node_modules\tsx\dist\cli.mjs scripts\watch\kanerika-watch.ts --nightly 2>&1 | ForEach-Object { "$_" } | Out-File $log -Append -Encoding utf8
"[$(Get-Date -Format s)] exit $LASTEXITCODE" | Out-File $log -Append -Encoding utf8
