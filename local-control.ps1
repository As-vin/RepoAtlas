param([ValidateSet('start','stop')][string]$Action='start',[switch]$NoBrowser)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$state=Join-Path $root '.state'
$server=Join-Path $root 'server.mjs'
$port=5173
$url="http://127.0.0.1:$port"
New-Item -ItemType Directory -Force -Path $state | Out-Null

function Get-LocalServer {
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
    $_.CommandLine -and $_.CommandLine.Contains($server)
  }
}
try {
  if($Action -eq 'stop') {
    $processes=@(Get-LocalServer)
    foreach($process in $processes){Stop-Process -Id $process.ProcessId}
    Write-Host 'RepoAtlas stopped.'
    exit 0
  }
  $running=@(Get-LocalServer)
  $listener=Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if(!$running.Count -and $listener) {
    throw "Port $port is occupied. Close the existing service first."
  }
  if(!$running.Count) {
    $node=Join-Path $root 'runtime/node.exe'
    if(!(Test-Path -LiteralPath $node)){$node=(Get-Command node -ErrorAction Stop).Source}
    $version=[version]((& $node --version).Trim().TrimStart('v').Split('-')[0])
    if($version -lt [version]'22.16.0'){throw 'Node.js 22.16 or newer is required.'}
    Start-Process -FilePath $node -ArgumentList @(('"{0}"' -f $server),'--port',"$port") -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $state 'server.log') -RedirectStandardError (Join-Path $state 'server-error.log') | Out-Null
  }
  $ready=$false
  for($attempt=0;$attempt -lt 30;$attempt++) {
    try {$response=Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 1;if($response.StatusCode -eq 200){$ready=$true;break}}catch {}
    Start-Sleep -Milliseconds 300
  }
  if(!$ready){throw 'Startup failed. Check .state/server-error.log.'}
  if(!$NoBrowser){Start-Process $url}
  Write-Host "RepoAtlas is running at $url"
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  exit 1
}
