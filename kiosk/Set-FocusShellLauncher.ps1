[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)] [string] $FocusExe,
  [Parameter(Mandatory = $true)] [string] $KioskUser,
  [string] $OutputPath = '.\Focus-ShellLauncher.xml'
)

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Run this script from an elevated PowerShell session.'
}

$resolved = (Resolve-Path -LiteralPath $FocusExe -ErrorAction Stop).Path
if ([IO.Path]::GetExtension($resolved) -ne '.exe') { throw 'FocusExe must point to an executable.' }
if (-not (Get-LocalUser -Name $KioskUser -ErrorAction SilentlyContinue)) { throw "Kiosk user '$KioskUser' does not exist." }

$profileId = [guid]::NewGuid().ToString('B').ToUpperInvariant()
$escapedExe = [System.Security.SecurityElement]::Escape($resolved)
$escapedUser = [System.Security.SecurityElement]::Escape($KioskUser)
$xml = @"
<?xml version="1.0" encoding="utf-8"?>
<ShellLauncherConfiguration xmlns="http://schemas.microsoft.com/ShellLauncher/2018/Configuration" xmlns:V2="http://schemas.microsoft.com/ShellLauncher/2019/Configuration">
  <Profiles>
    <DefaultProfile>
      <Shell Shell="%SystemRoot%\explorer.exe" />
    </DefaultProfile>
    <Profile Id="$profileId" Name="Focus">
      <Shell Shell="$escapedExe" V2:AppType="Desktop" V2:AllAppsFullScreen="true">
        <DefaultAction Action="RestartShell" />
      </Shell>
    </Profile>
  </Profiles>
  <Configs>
    <Config>
      <Account Name="$escapedUser" />
      <Profile Id="$profileId" />
    </Config>
  </Configs>
</ShellLauncherConfiguration>
"@

$OutputPath = [IO.Path]::GetFullPath($OutputPath)
Set-Content -LiteralPath $OutputPath -Value $xml -Encoding UTF8
Write-Warning "This changes the Windows shell for '$KioskUser' when applied. Keep an administrator recovery account."
Write-Host "Generated Shell Launcher XML: $OutputPath"
Write-Host 'Review the XML and apply it through your organization''s approved Assigned Access CSP/MDM process.'
Write-Host 'No system policy was changed by this script.'
