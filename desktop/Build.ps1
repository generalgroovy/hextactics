param(
    [string] $Output=(Join-Path $env:LOCALAPPDATA 'HEX Tactics'),
    [string] $Sdk=(Join-Path $env:LOCALAPPDATA 'HexBuild\WebView2-1.0.4402.50'),
    [switch] $Shortcut,
    [string] $Zip
)
$ErrorActionPreference='Stop'
$Output=[IO.Path]::GetFullPath($Output)
$Sdk=[IO.Path]::GetFullPath($Sdk)
if(!(Test-Path -LiteralPath "$Sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll")){
    $pkg=Join-Path $env:TEMP ('hex-sdk-'+[Guid]::NewGuid().ToString()+'.zip')
    Invoke-WebRequest -UseBasicParsing -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile $pkg
    if((Get-FileHash -LiteralPath $pkg).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'){throw 'Unexpected WebView2 SDK archive'}
    Expand-Archive -LiteralPath $pkg -DestinationPath $Sdk
    Remove-Item -LiteralPath $pkg
}
New-Item -ItemType Directory -Force -Path $Output | Out-Null
$exe=Join-Path $Output 'HEX Tactics.exe'
node "$PSScriptRoot\bundle.mjs" $Output
if($LASTEXITCODE){throw 'Game bundle failed'}
Copy-Item -LiteralPath "$Sdk\lib\net462\Microsoft.Web.WebView2.Core.dll","$Sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$Sdk\runtimes\win-x64\native\WebView2Loader.dll","$Sdk\LICENSE.txt","$Sdk\NOTICE.txt" -Destination $Output
Add-Type -AssemblyName System.Drawing
$icon=Join-Path $Output 'hex.ico'
$bitmap=New-Object System.Drawing.Bitmap 64,64
$art=@(
'       gg       ',
'     ggttgg     ',
'   ggttttttgg   ',
' ggtt######ttgg ',
' gt##g####g##tg ',
' gt##w####w##tg ',
' gt##w####w##tg ',
' gt##wwwwww##tg ',
' gt##wggggw##tg ',
' gt##w####w##tg ',
' gt##g####g##tg ',
' gt##########tg ',
' ggtt######ttgg ',
'   ggttttttgg   ',
'     ggttgg     ',
'       gg       ')
$colors=@{g='#ebad4d';t='#188979';'#'='#192739';w='#fff0c1'}
for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){
    $k=$art[$y -shr 2][$x -shr 2].ToString()
    if($colors[$k]){$bitmap.SetPixel($x,$y,[Drawing.ColorTranslator]::FromHtml($colors[$k]))}
}}
$file=[IO.File]::Create($icon)
try{[Drawing.Icon]::FromHandle($bitmap.GetHicon()).Save($file)}finally{$file.Dispose();$bitmap.Dispose()}
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ "/out:$exe" "/win32icon:$icon" "/r:$Output\Microsoft.Web.WebView2.Core.dll" "/r:$Output\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\HexWindow.cs"
if($LASTEXITCODE){throw 'Desktop compiler failed'}
if($Zip) {
    $items=@('game','HEX Tactics.exe','hex.ico','LICENSE.txt','NOTICE.txt','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll')
    & tar.exe -a -cf $Zip -C $Output @items
    if($LASTEXITCODE){throw 'Portable archive failed'}
}
if($Shortcut){
    $link=Join-Path ([Environment]::GetFolderPath('Desktop')) 'HEX Tactics.lnk'
    $shell=New-Object -ComObject WScript.Shell
    $s=$shell.CreateShortcut($link)
    if($s.TargetPath -and ($s.TargetPath -ne $exe)){throw "A different shortcut already uses $link"}
    $s.TargetPath=$exe
    $s.WorkingDirectory=$Output
    $s.IconLocation=$exe+',0'
    $s.Description='HEX Tactics'
    $s.Save()
}
Write-Output $exe
