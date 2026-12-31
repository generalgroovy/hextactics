# Build the QA-only client in its own folder. The playable bundle and player
# profiles are separate. The public service is contacted only with -Live.
param(
    [ValidatePattern('^[A-Z0-9-]{1,14}$')][string] $Seed='TIDE',
    [ValidateSet('free','late','relay')][string] $Route='late',
    [string] $Origin='http://127.0.0.1:5173',
    [switch] $Live
)
$ErrorActionPreference='Stop'
$folder=Join-Path $env:TEMP ('hex-party-'+[Guid]::NewGuid().ToString('N'))
if($Live){$Origin='--live'}
elseif($Origin -notmatch '^http://127\.0\.0\.1(:[0-9]{1,5})?$'){throw 'Use a local server or pass -Live.'}
Write-Output "Using isolated test profiles at $folder"
& "$PSScriptRoot\Build.ps1" -Output $folder
if($LASTEXITCODE){throw 'Build failed'}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ "/out:$folder\PartyCheck.exe" "/r:$folder\Microsoft.Web.WebView2.Core.dll" "/r:$folder\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\PartyCheck.cs"
if($LASTEXITCODE){throw 'Client harness build failed'}
node "$PSScriptRoot\bundle.mjs" $folder --party-check
if($LASTEXITCODE){throw 'Test bundle failed'}
node "$PSScriptRoot\party-check.mjs" $folder $Origin $Seed $Route
if($LASTEXITCODE){throw 'Party check failed'}
