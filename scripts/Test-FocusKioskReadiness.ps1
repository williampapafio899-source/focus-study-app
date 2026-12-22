[CmdletBinding()]
param()

$os = Get-CimInstance Win32_OperatingSystem
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
$isAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
$shellLauncher = [bool](Get-Command Set-ShellLauncher -ErrorAction SilentlyContinue)
$assignedAccess = [bool](Get-Command Set-AssignedAccess -ErrorAction SilentlyContinue)
$enterpriseEdition = $os.Caption -match 'Enterprise|Education|IoT Enterprise'

[pscustomobject]@{
  WindowsEdition = $os.Caption
  Build = $os.BuildNumber
  Administrator = $isAdmin
  ShellLauncherCommandAvailable = $shellLauncher
  AssignedAccessCommandAvailable = $assignedAccess
  OfficialShellLauncherReady = ($enterpriseEdition -and $isAdmin)
  AppFocusModeAvailable = $true
} | Format-List

if (-not $enterpriseEdition) {
  Write-Warning 'Official Shell Launcher requires Windows Enterprise/Education/IoT Enterprise. App-level focus mode remains available.'
}
if (-not $isAdmin) {
  Write-Warning 'Administrator elevation is required to configure a Windows kiosk policy.'
}
