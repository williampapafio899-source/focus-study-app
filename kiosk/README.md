# Windows kiosk deployment

Focus has an application-level fullscreen mode, but a normal Electron window cannot honestly disable every Windows escape path. For managed Windows devices, use Shell Launcher with an administrator-controlled kiosk account.

Microsoft documents two relevant approaches:

- Assigned Access single-app kiosk supports UWP apps or Microsoft Edge.
- Shell Launcher can replace `Explorer.exe` with a Windows desktop application, including Focus, but is supported on Enterprise/Education editions and requires administrator configuration.

The supplied script is opt-in, requires elevation, and must be run with the exact installed Focus executable path. It generates a reviewable `Focus-ShellLauncher.xml` policy but does not apply it. Test it on a disposable standard-user account first. Keep an administrator account available for recovery.

To remove the configuration, use the documented Shell Launcher removal procedure or restore `Explorer.exe` through an administrator recovery session.

References:

- https://learn.microsoft.com/windows/configuration/kiosk
- https://learn.microsoft.com/windows/configuration/shell-launcher/
