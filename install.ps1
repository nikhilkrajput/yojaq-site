# Yojaq setup starter. Run it from the Windows Run box (Windows key + R):
#   powershell -ep Bypass -c "irm https://nikhilkrajput.github.io/yojaq-site/install.ps1 | iex"
# It fetches the latest version from this site, checks the file's SHA-256 against the published value, unpacks it in your
# temporary folder and opens the setup window. It changes nothing on the computer by itself; the setup window asks first.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $site = 'https://nikhilkrajput.github.io/yojaq-site/'
    if ($env:YOJAQ_SITE) { $site = $env:YOJAQ_SITE }
    try {
        Write-Host ''
        Write-Host '  Yojaq setup' -ForegroundColor Yellow
        Write-Host '  Getting the latest version...'
        $d = Invoke-RestMethod ($site + 'data/download.json?t=' + [DateTime]::UtcNow.Ticks) -UseBasicParsing
        $file = if ($d.zip) { $d.zip } else { $d.file }
        $sha = if ($d.zip_sha256) { $d.zip_sha256 } else { $d.sha256 }
        $dir = Join-Path $env:TEMP 'Yojaq-setup'
        if (Test-Path $dir) { Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue }
        New-Item -ItemType Directory -Force $dir | Out-Null
        $zip = Join-Path $dir (Split-Path $file -Leaf)
        Write-Host ('  Downloading Yojaq {0} ({1:0.0} MB)...' -f $d.version, ([double]$d.zip_size / 1MB))
        Invoke-WebRequest ($site + $file) -OutFile $zip -UseBasicParsing
        $got = (Get-FileHash $zip -Algorithm SHA256).Hash
        if ($got -ne $sha) { throw "The downloaded file does not match the published SHA-256 ($got). It was not opened. Please try again later." }
        Write-Host '  Checked: the file is exactly the one published on the site.'
        Expand-Archive $zip (Join-Path $dir 'files') -Force
        $wizard = Get-ChildItem (Join-Path $dir 'files') -Recurse -Filter wizard.ps1 | Select-Object -First 1
        if (-not $wizard) { throw 'The setup window is missing from the download.' }
        $a = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-WindowStyle', 'Hidden', '-File', "`"$($wizard.FullName)`"")
        if ($env:YOJAQ_SETUP_ARGS) { $a += $env:YOJAQ_SETUP_ARGS -split ' ' }
        Start-Process powershell.exe -ArgumentList $a
        Write-Host '  The setup window is opening. You can close this window.' -ForegroundColor Green
        Start-Sleep 3
    } catch {
        Write-Host ''
        Write-Host "  Setup could not start: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host '  Check the internet connection and try again. Help: contact@qcore.io'
        Read-Host '  Press Enter to close'
    }
}
