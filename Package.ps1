$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$out=Join-Path $root 'packages'
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$folder=Join-Path $out "RepoAtlas-$stamp"
New-Item -ItemType Directory -Path $folder -Force | Out-Null
Get-ChildItem -LiteralPath $root -File | Where-Object {
  $_.Extension -eq '.mjs' -or $_.Name -in @('package.json','README.md','Start.bat','Stop.bat','local-control.ps1')
} | Copy-Item -Destination $folder
foreach($name in @('public','docs')){Copy-Item -LiteralPath (Join-Path $root $name) -Destination $folder -Recurse}
New-Item -ItemType Directory -Path (Join-Path $folder 'runtime') | Out-Null
Copy-Item -LiteralPath (Get-Command node -ErrorAction Stop).Source -Destination (Join-Path $folder 'runtime/node.exe')
$nodeLicense=Join-Path (Split-Path (Get-Command node).Source) 'LICENSE'
if(Test-Path -LiteralPath $nodeLicense){Copy-Item -LiteralPath $nodeLicense -Destination (Join-Path $folder 'runtime/NODE-LICENSE')}
$archive=$folder+'.zip'
Compress-Archive -LiteralPath $folder -DestinationPath $archive
Write-Host "Package created: $archive"
