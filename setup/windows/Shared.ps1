$ErrorActionPreference = 'Stop'

function Invoke-Program {
    param([string]$Executable, [string[]]$Arguments, [string]$Directory)
    Push-Location -LiteralPath $Directory
    try {
        & $Executable @Arguments
        if ($LASTEXITCODE -ne 0) { throw "$Executable exited with code $LASTEXITCODE." }
    } finally { Pop-Location }
}

function Get-Tool {
    param([string]$Command, [string]$Label)
    $existing = Get-Command $Command -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$existing) { throw "$Label is missing. Review README.txt and approve the prerequisite through its own installer before rerunning Setup." }
    $existing.Source
}

function Clone-ProjectRepository {
    param([string]$Git, [string]$Url, [string]$Destination, [string]$Directory)
    $variables = @('GIT_TERMINAL_PROMPT','GCM_INTERACTIVE','GIT_TRACE_CURL','GIT_CURL_VERBOSE','GIT_CONFIG_COUNT')
    $previous = @{}
    foreach ($name in $variables) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
    $key = $null
    $value = $null
    try {
        $env:GIT_TERMINAL_PROMPT = '0'
        $env:GCM_INTERACTIVE = 'never'
        Remove-Item Env:GIT_TRACE_CURL,Env:GIT_CURL_VERBOSE -ErrorAction SilentlyContinue
        if ($Url -match '^https://github\.com/kareemsaber/(AIP-AI-Agent|Simulator|PDCS)\.git$') {
            $token = $env:GH_TOKEN
            if (!$token) {
                $credential = & {
                    $ErrorActionPreference = 'SilentlyContinue'
                    "protocol=https`nhost=github.com`nusername=kareemsaber`n`n" | & $Git credential fill 2>$null
                }
                $password = $credential | Where-Object { $_ -like 'password=*' } | Select-Object -First 1
                if ($password) { $token = $password.Substring(9) }
            }
            if ($token) {
                $position = if ($env:GIT_CONFIG_COUNT) { [int]$env:GIT_CONFIG_COUNT } else { 0 }
                $key = "GIT_CONFIG_KEY_$position"
                $value = "GIT_CONFIG_VALUE_$position"
                $previous[$key] = [Environment]::GetEnvironmentVariable($key,'Process')
                $previous[$value] = [Environment]::GetEnvironmentVariable($value,'Process')
                [Environment]::SetEnvironmentVariable($key,'http.https://github.com/.extraheader','Process')
                $header = 'Authorization: Basic ' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("x-access-token:$token"))
                [Environment]::SetEnvironmentVariable($value,$header,'Process')
                $env:GIT_CONFIG_COUNT = [string]($position + 1)
            }
        }
        # Disable credential writes and prompts during installation. An existing token stays in memory.
        Invoke-Program $Git @('-c','credential.helper=','clone','--no-checkout','--',$Url,$Destination) $Directory
    } finally {
        foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
    }
}

function Get-Project {
    param([string]$Directory)
    $record = Get-Content -Raw -LiteralPath (Join-Path $Directory 'project.json') | ConvertFrom-Json
    if ($record.id -notin @('charting','simulator','pdcs','dynamic','realestate','portfolio')) { throw 'Unknown project package.' }
    if ($record.folder -notmatch '^[a-zA-Z0-9][a-zA-Z0-9 ._-]*[a-zA-Z0-9]$' -or
        $record.shortcut -notmatch '^[a-zA-Z0-9][a-zA-Z0-9 ._-]*[a-zA-Z0-9]$' -or
        $record.repos.Count -lt 1 -or $record.repos.Count -gt 2 -or
        $record.repos.Count -ne @($record.repos.name | Sort-Object -Unique).Count) { throw 'Invalid project paths or repository list.' }
    foreach ($repo in $record.repos) {
        if ($repo.name -notmatch '^[a-zA-Z0-9][a-zA-Z0-9._-]*$' -or $repo.commit -notmatch '^[a-f0-9]{40}$' -or
            $repo.url -notmatch '^https://github\.com/(?:kareemsaber|Karim-saber0)/[a-zA-Z0-9._-]+\.git$') {
            throw 'A repository entry in the setup manifest is invalid.'
        }
    }
    $record
}

function Get-InstalledNode {
    param($Project)
    $candidate = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($candidate) {
        $version = & $candidate.Source --version
        if ($LASTEXITCODE -eq 0 -and $version -match '^v(\d+)\.' -and
            [int]$Matches[1] -ge $Project.nodeMin -and [int]$Matches[1] -le $Project.nodeMax -and
            (Test-Path -LiteralPath (Join-Path (Split-Path -Parent $candidate.Source) 'node_modules/npm/bin/npm-cli.js') -PathType Leaf)) {
            return $candidate.Source
        }
    }
}

function Find-ChartPython {
    $launcher = Get-Command py.exe -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($launcher) {
        $path = & {
            $ErrorActionPreference = 'SilentlyContinue'
            & $launcher.Source -3.13 -c 'import sys; print(sys.executable)' 2>$null
        }
        if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $path -PathType Leaf)) { return $path }
    }
    $python = Get-Command python.exe -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($python -and $python.Source -notmatch 'WindowsApps') {
        $version = & $python.Source --version
        if ($LASTEXITCODE -eq 0 -and $version -match '^Python 3\.13\.') { return $python.Source }
    }
}

function Get-ChartTools {
    $autoCadRoots = @('HKLM:\SOFTWARE\Autodesk\AutoCAD','HKLM:\SOFTWARE\WOW6432Node\Autodesk\AutoCAD')
    $cad = (Get-Command acad.exe -ErrorAction SilentlyContinue) -or
        (Get-ChildItem -Path (Join-Path $env:ProgramFiles 'Autodesk/AutoCAD*/acad.exe') -File -ErrorAction SilentlyContinue) -or
        ($autoCadRoots | Where-Object { Test-Path -LiteralPath $_ })
    $gdal = (Get-Command gdalinfo.exe -ErrorAction SilentlyContinue) -or
        (Get-ChildItem -Path (Join-Path $env:ProgramFiles 'QGIS*/bin/gdalinfo.exe') -File -ErrorAction SilentlyContinue)
    $ollama = (Get-Command ollama.exe -ErrorAction SilentlyContinue) -or
        (Test-Path -LiteralPath (Join-Path $env:LOCALAPPDATA 'Programs/Ollama/ollama.exe'))
    Write-Host "AutoCAD installation detected: $([bool]$cad). Confirm your license in AutoCAD."
    Write-Host "GDAL tools detected: $([bool]$gdal). Ollama detected: $([bool]$ollama). See README.txt for applicable workflows."
}

function Resolve-Node {
    param([string]$RuntimeRoot, [string]$Version)
    if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid Node.js version.' }
    $name = "node-v$Version-win-x64"
    $node = Join-Path (Join-Path $RuntimeRoot $name) 'node.exe'
    if (Test-Path -LiteralPath $node -PathType Leaf) { return $node }
    $null = New-Item -ItemType Directory -Path $RuntimeRoot -Force
    $temp = Join-Path $RuntimeRoot ([guid]::NewGuid().ToString('N'))
    $null = New-Item -ItemType Directory -Path $temp
    $archive = Join-Path $temp "$name.zip"
    $url = "https://nodejs.org/dist/v$Version"
    Write-Host "Downloading Node.js $Version for Windows x64."
    Invoke-WebRequest -UseBasicParsing -Uri "$url/$name.zip" -OutFile $archive
    $checksums = (Invoke-WebRequest -UseBasicParsing -Uri "$url/SHASUMS256.txt").Content
    $line = $checksums -split "\r?\n" | Where-Object { $_ -match ('^[a-fA-F0-9]{64}\s+' + [regex]::Escape("$name.zip") + '$') } | Select-Object -First 1
    if (!$line -or (Get-Sha256 $archive) -ine ($line -split '\s+')[0]) {
        throw 'The Node.js download did not match the published SHA-256 checksum.'
    }
    Expand-Archive -LiteralPath $archive -DestinationPath $temp
    if (!(Test-Path -LiteralPath (Join-Path $temp "$name/node.exe") -PathType Leaf)) { throw "Node.js extraction failed in $temp." }
    [IO.Directory]::Move((Join-Path $temp $name), (Join-Path $RuntimeRoot $name))
    Remove-Item -LiteralPath $archive
    [IO.Directory]::Delete($temp)
    if (!(Test-Path -LiteralPath $node -PathType Leaf)) { throw 'Node.js was not found after extraction.' }
    $node
}

function Get-Sha256 {
    param([string]$Path)
    $stream = [IO.File]::OpenRead($Path)
    $algorithm = [Security.Cryptography.SHA256]::Create()
    try { ([BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-', '').ToLowerInvariant() }
    finally {
        $stream.Dispose()
        $algorithm.Dispose()
    }
}

function Use-Node {
    param([string]$Node)
    if (!(Test-Path -LiteralPath $Node -PathType Leaf)) { throw 'The project Node.js runtime is missing. Run Setup.cmd again.' }
    $env:Path = "$(Split-Path -Parent $Node);$env:Path"
    Join-Path (Split-Path -Parent $Node) 'node_modules/npm/bin/npm-cli.js'
}

function Get-Docker {
    $docker = Get-Tool 'docker.exe' 'Docker Desktop with WSL 2'
    $context = & $docker context show
    if ($LASTEXITCODE -ne 0 -or $context -ne 'desktop-linux' -or $env:DOCKER_HOST -or $env:DOCKER_CONTEXT) {
        throw 'Select the local Docker Desktop Linux engine and remove shell-only Docker context overrides before rerunning Setup.'
    }
    $endpoint = & $docker context inspect desktop-linux --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or $endpoint -ne 'npipe:////./pipe/dockerDesktopLinuxEngine') {
        throw 'The Docker Desktop context does not point at the local Linux engine.'
    }
    $server = & {
        $ErrorActionPreference = 'SilentlyContinue'
        & $docker --context desktop-linux info --format '{{.OSType}}' 2>$null
    }
    if ($LASTEXITCODE -ne 0 -or $server -ne 'linux') { throw 'Open Docker Desktop and approve any required WSL 2 setup, then rerun Setup.' }
    $null = & $docker compose version
    if ($LASTEXITCODE -ne 0) { throw 'The Docker Compose v2 plugin is required.' }
    $docker
}

function Get-ComposeProjectName {
    param([string]$Project, [string]$Root)
    $hash = [Security.Cryptography.SHA256]::Create()
    try { $bytes = $hash.ComputeHash([Text.Encoding]::UTF8.GetBytes($Root.ToLowerInvariant())) }
    finally { $hash.Dispose() }
    "$Project-$(([BitConverter]::ToString($bytes,0,4)).Replace('-', '').ToLowerInvariant())"
}

function New-LocalPassword {
    $bytes = New-Object byte[] 24
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    ([BitConverter]::ToString($bytes)).Replace('-', '').ToLowerInvariant()
}

function Save-NewText {
    param([string]$Path, [string]$Text)
    if (!(Test-Path -LiteralPath $Path)) {
        $temporary = "$Path.$([guid]::NewGuid().ToString('N')).tmp"
        [IO.File]::WriteAllText($temporary, $Text, (New-Object Text.UTF8Encoding($false)))
        [IO.File]::Move($temporary, $Path)
    }
}

function Use-Config {
    param([string]$Path)
    if (!(Test-Path -LiteralPath $Path -PathType Leaf)) { throw 'Project settings are missing. Run Setup.cmd again.' }
    foreach ($line in Get-Content -LiteralPath $Path) {
        if ($line -match '^([A-Z][A-Z0-9_]*)=(.*)$') {
            [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
        }
    }
}

function Wait-LocalHttp {
    param([string]$Url, [int]$Attempts = 45)
    for ($try = 0; $try -lt $Attempts; $try++) {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 2
            if ($response.StatusCode -eq 200) { return }
        } catch {}
        Start-Sleep -Seconds 1
    }
    throw "The local service did not respond at $Url. Check the setup log."
}

function Add-ProjectShortcut {
    param([string]$Folder, [string]$Name, [string]$Launcher)
    if (!(Test-Path -LiteralPath $Launcher -PathType Leaf)) { throw 'The shortcut launcher is missing.' }
    $shell = New-Object -ComObject WScript.Shell
    $destination = Join-Path $Folder "$Name.lnk"
    $index = 2
    while (Test-Path -LiteralPath $destination) {
        $old = $shell.CreateShortcut($destination)
        if ($old.TargetPath -eq $Launcher) { break }
        $destination = Join-Path $Folder "$Name ($index).lnk"
        $index++
    }
    $link = $shell.CreateShortcut($destination)
    $link.TargetPath = $Launcher
    $link.WorkingDirectory = Split-Path -Parent $Launcher
    $link.Description = "Start $Name"
    $link.Save()
    $destination
}
