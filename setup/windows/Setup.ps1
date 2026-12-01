param(
    [string]$Destination = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Karim Saber Projects'),
    [string]$ShortcutFolder = [Environment]::GetFolderPath('DesktopDirectory'),
    [switch]$Check,
    [switch]$ShortcutOnly,
    [switch]$NoShortcut
)
. "$PSScriptRoot/Shared.ps1"
$project = Get-Project $PSScriptRoot
if ($Check) {
    Write-Host "Validated $($project.title) with $($project.repos.Count) pinned repositories."
    $null = Get-Tool 'git.exe' 'Git for Windows'
    if ($project.nodeVersion) {
        $installedNode = Get-InstalledNode $project
        if ($installedNode) { Write-Host "Compatible Node.js: $(& $installedNode --version)" }
        else { Write-Host "Setup will download portable Node.js $($project.nodeVersion) when needed." }
    }
    if ($project.id -eq 'charting') {
        if (!(Find-ChartPython)) { throw 'Python 3.13 is required. See README.txt.' }
        Get-ChartTools
    }
    if ($project.id -eq 'simulator') { $null = Get-Tool 'uv.exe' 'uv' }
    if ($project.id -in @('simulator','dynamic','realestate')) { $null = Get-Docker }
    exit 0
}
if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64') { throw 'This setup package requires Windows x64.' }

$installRoot = Join-Path ([IO.Path]::GetFullPath($Destination)) $project.folder
$toolkit = Join-Path $installRoot '.setup-tools'
$runtimeRoot = Join-Path $toolkit 'runtimes'
$owner = Join-Path $toolkit 'kit-id'
if (!$ShortcutOnly) {
    $git = Get-Tool 'git.exe' 'Git for Windows'
    if ($project.id -eq 'charting') {
        $chartPython = Find-ChartPython
        if (!$chartPython) { throw 'Python 3.13 is required. Review README.txt and approve its installation before rerunning Setup.' }
        Get-ChartTools
    }
    if ($project.id -eq 'simulator') { $uv = Get-Tool 'uv.exe' 'uv' }
    if ($project.id -in @('simulator','dynamic','realestate')) { $docker = Get-Docker }
}
if (Test-Path -LiteralPath $installRoot) {
    if (!(Test-Path -LiteralPath $owner -PathType Leaf) -or (Get-Content -LiteralPath $owner -Raw) -cne $project.id) {
        throw "Setup will preserve the existing folder at $installRoot. Choose another destination."
    }
}
$null = New-Item -ItemType Directory -Path $toolkit -Force
Save-NewText $owner $project.id
$lock = [IO.File]::Open((Join-Path $toolkit 'setup.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
foreach ($item in 'project.json','Shared.ps1','Run.ps1','Run.cmd','README.txt') {
    $target = Join-Path $toolkit $item
    if (!(Test-Path -LiteralPath $target)) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $target }
}
if ($project.id -eq 'portfolio') {
    foreach ($item in 'launch-portfolio-editor.cjs','open-portfolio-editor.js') {
        $target = Join-Path $toolkit $item
        if (!(Test-Path -LiteralPath $target)) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $target }
    }
}
if ($project.id -eq 'dynamic') {
    $target = Join-Path $toolkit 'loopback-only.cjs'
    if (!(Test-Path -LiteralPath $target)) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'loopback-only.cjs') -Destination $target }
}
function Complete-Setup {
    if (!$NoShortcut) {
        if (!(Test-Path -LiteralPath $ShortcutFolder -PathType Container)) { throw 'The desktop folder is unavailable.' }
        $createdLink = Add-ProjectShortcut $ShortcutFolder $project.shortcut (Join-Path $toolkit 'Run.cmd')
        Write-Host "Shortcut: $createdLink"
    }
    Write-Host "Project folder: $installRoot"
}
if ($ShortcutOnly) { Complete-Setup; exit 0 }

foreach ($repo in $project.repos) {
    $checkout = Join-Path $installRoot $repo.name
    if (!(Test-Path -LiteralPath $checkout)) {
        $staging = Join-Path $toolkit ("clone-" + [guid]::NewGuid().ToString('N'))
        Clone-ProjectRepository $git $repo.url $staging $installRoot
        if ($project.id -eq 'portfolio') {
            Invoke-Program $git @('merge-base','--is-ancestor',$repo.commit,'origin/main') $staging
            Invoke-Program $git @('checkout','main') $staging
        } else {
            Invoke-Program $git @('checkout','--detach',$repo.commit) $staging
        }
        Save-NewText (Join-Path $staging '.git/windows-setup') $repo.url
        [IO.Directory]::Move($staging, $checkout)
    } else {
        $marker = Join-Path $checkout '.git/windows-setup'
        if (!(Test-Path -LiteralPath $marker -PathType Leaf) -or (Get-Content -LiteralPath $marker -Raw) -cne $repo.url) {
            throw "The checkout was not created by this kit and will be preserved: $checkout"
        }
        $origin = & $git -C $checkout config --local --get remote.origin.url
        if ($LASTEXITCODE -ne 0 -or $origin -ine $repo.url) { throw "The existing checkout has a different origin: $checkout" }
        $head = & $git -C $checkout rev-parse HEAD
        if ($head -ne $repo.commit) {
            Write-Host "Keeping the existing checkout at $head. This kit was prepared for $($repo.commit)."
        }
    }
}

$complete = Join-Path $toolkit 'setup-complete'
if (Test-Path -LiteralPath $complete -PathType Leaf) {
    Write-Host 'Project dependencies are already installed. Keeping the existing checkout, configuration and data.'
    Complete-Setup
    exit 0
}

$primary = Join-Path $installRoot $project.repos[0].name
$settingsPath = Join-Path $toolkit 'runtime.env'
$env:NPM_CONFIG_CACHE = Join-Path $toolkit 'npm-cache'
$env:PIP_CACHE_DIR = Join-Path $toolkit 'pip-cache'
$env:UV_CACHE_DIR = Join-Path $toolkit 'uv-cache'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $runtimeRoot 'python'
if ($project.nodeVersion) {
    $nodePath = Join-Path $toolkit 'node-path.txt'
    if (Test-Path -LiteralPath $nodePath -PathType Leaf) { $node = Get-Content -LiteralPath $nodePath -Raw }
    else {
        $node = Get-InstalledNode $project
        if (!$node) { $node = Resolve-Node $runtimeRoot $project.nodeVersion }
        Save-NewText $nodePath $node
    }
    $npm = Use-Node $node
}

switch ($project.id) {
    'charting' {
        $venv = Join-Path $primary '.venv/Scripts/python.exe'
        if (!(Test-Path -LiteralPath $venv)) { Invoke-Program $chartPython @('-m','venv','.venv') $primary }
        Invoke-Program $venv @('-m','pip','install','-r','requirements.txt') $primary
        Invoke-Program $venv @('-m','pip','check') $primary
        Write-Host 'For raster or CAD work, install QGIS/GDAL and activate licensed AutoCAD as described in README.txt.'
    }
    'simulator' {
        Invoke-Program $uv @('sync','--locked','--python','3.12') $primary
        $front = Join-Path $primary 'frontend'
        Invoke-Program $node @($npm,'ci') $front
        $simEnv = Join-Path $primary '.env'
        $simSettings = Join-Path $toolkit 'simulator-bootstrap.env'
        Save-NewText $simSettings ("SIMULATOR_DB_PASSWORD=$(New-LocalPassword)`r`nSIMULATOR_DB_PORT=55432`r`nSIMULATOR_API_PORT=8001`r`n")
        $initialConfig = Get-Content -LiteralPath $simSettings -Raw
        Save-NewText $simEnv $initialConfig
        if ((Get-Content -LiteralPath $simEnv -Raw) -cne $initialConfig) {
            throw 'Simulator settings were changed before setup finished. Existing settings and databases were preserved.'
        }
        if ($env:SIMULATOR_DATABASE_DSN -or $env:COMPOSE_FILE -or $env:COMPOSE_ENV_FILES) {
            throw 'Run Simulator setup in a clean shell without database or Compose overrides.'
        }
        Use-Config $simSettings
        Save-NewText (Join-Path $front '.env.local') ("SIMULATOR_API_TARGET=http://127.0.0.1:$env:SIMULATOR_API_PORT`r`nVITE_GOOGLE_MAPS_API_KEY=`r`n")
        $env:COMPOSE_PROJECT_NAME = Get-ComposeProjectName simulator $installRoot
        Invoke-Program $docker @('compose','up','-d','--wait','db') $primary
        $python = Join-Path $primary '.venv/Scripts/python.exe'
        Push-Location -LiteralPath $primary
        try {
            @'
import os
from db.migrate import apply_migrations
from tools.run_api import local_environment

environment, _ = local_environment()
os.environ.update(environment)
print("Applied migrations:", len(apply_migrations(environment["SIMULATOR_DATABASE_DSN"])))
'@ | & $python -
            if ($LASTEXITCODE -ne 0) { throw 'Simulator database initialization failed.' }
        } finally { Pop-Location }
        Invoke-Program $python @('-m','tools.run_api','--check') $primary
    }
    'dynamic' {
        $frontend = Join-Path $installRoot $project.repos[1].name
        if (!(Test-Path -LiteralPath $settingsPath)) {
            $password = New-LocalPassword
            $jwt = New-LocalPassword
            Save-NewText $settingsPath @"
DYNAMIC_DB_PASSWORD=$password
DATABASE_URL=postgresql://dynamic:$password@127.0.0.1:55431/dynamic_dev?schema=public
JWT_SECRET=$jwt
JWT_EXPIRES_IN=1d
REDIS_URL=redis://127.0.0.1:56379
PORT=3001
NODE_ENV=development
ENABLE_SWAGGER=true
FRONTEND_URL=http://127.0.0.1:3000
CORS_ORIGIN=http://127.0.0.1:3000
BACKEND_PUBLIC_URL=http://127.0.0.1:3001
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:3001
NEXT_PUBLIC_WS_URL=http://127.0.0.1:3001
MAIL_TRANSPORT=json
LOGIN_HISTORY_GEO_ENABLED=false
VOIP_PROVISIONING_API_URL=
VOIP_PROVISIONING_API_KEY=
"@
        }
        $compose = Join-Path $toolkit 'compose.yaml'
        Save-NewText $compose @'
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: dynamic
      POSTGRES_PASSWORD: ${DYNAMIC_DB_PASSWORD}
      POSTGRES_DB: dynamic_dev
    ports: ["127.0.0.1:55431:5432"]
    volumes: ["db-data:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "dynamic", "-d", "dynamic_dev"]
      interval: 4s
      timeout: 4s
      retries: 20
  redis:
    image: redis:7-alpine
    ports: ["127.0.0.1:56379:6379"]
volumes:
  db-data:
'@
        Use-Config $settingsPath
        Invoke-Program $node @($npm,'ci') $primary
        Invoke-Program $node @($npm,'run','build') $primary
        Invoke-Program $node @($npm,'ci') $frontend
        Invoke-Program $docker @('compose','-f',$compose,'-p',(Get-ComposeProjectName 'dynamic' $installRoot),'up','-d','--wait') $toolkit
        $marker = Join-Path $toolkit 'local-db-initialized'
        if (!(Test-Path -LiteralPath $marker)) {
            $prisma = Join-Path $primary 'node_modules/prisma/build/index.js'
            Invoke-Program $node @($prisma,'db','push','--skip-generate') $primary
            Save-NewText $marker 'Prepared local development schema.'
        }
        Write-Host 'Dynamic uses an empty local dev database. Login and telephony require authorized local configuration.'
    }
    'realestate' {
        $frontend = Join-Path $installRoot $project.repos[1].name
        Invoke-Program $node @($npm,'ci') $frontend
        if (!(Test-Path -LiteralPath $settingsPath)) {
            $password = New-LocalPassword
            $addons = (Join-Path $primary 'custom-addons').Replace('\','/')
            Save-NewText $settingsPath ("ODOO_POSTGRES_PASSWORD=$password`r`nODOO_ADDONS=$addons`r`n")
        }
        $compose = Join-Path $toolkit 'compose.yaml'
        Save-NewText $compose @'
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_USER: odoo
      POSTGRES_PASSWORD: ${ODOO_POSTGRES_PASSWORD}
      POSTGRES_DB: realestate_dev
    volumes: ["pg-data:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "odoo", "-d", "realestate_dev"]
      interval: 4s
      timeout: 4s
      retries: 20
  odoo:
    image: odoo:18.0
    environment:
      HOST: db
      USER: odoo
      PASSWORD: ${ODOO_POSTGRES_PASSWORD}
    ports: ["127.0.0.1:8018:8069"]
    volumes:
      - odoo-data:/var/lib/odoo
      - type: bind
        source: ${ODOO_ADDONS}
        target: /mnt/extra-addons
        read_only: true
    depends_on:
      db:
        condition: service_healthy
volumes:
  pg-data:
  odoo-data:
'@
        Use-Config $settingsPath
        $base = @('compose','-f',$compose,'-p',(Get-ComposeProjectName 'realestate' $installRoot))
        Invoke-Program $docker ($base + @('up','-d','--wait','db')) $toolkit
        $marker = Join-Path $toolkit 'local-db-initialized'
        if (!(Test-Path -LiteralPath $marker)) {
            Invoke-Program $docker ($base + @('run','--rm','odoo','odoo','-d','realestate_dev','-i','realestate-crm-backend','--without-demo=all','--stop-after-init')) $toolkit
            Save-NewText $marker 'Prepared local Odoo database.'
        }
        Write-Host 'The shortcut opens local Odoo. The Next.js frontend is installed and requires an approved local endpoint configuration before it can be run.'
    }
    'portfolio' {
        Invoke-Program $node @($npm,'ci') $primary
        $private = Join-Path $primary '.private'
        $null = New-Item -ItemType Directory -Path $private -Force
        foreach ($asset in 'launch-portfolio-editor.cjs','open-portfolio-editor.js') {
            $target = Join-Path $private $asset
            if (!(Test-Path -LiteralPath $target)) { Copy-Item -LiteralPath (Join-Path $toolkit $asset) -Destination $target }
        }
        $env:PORTFOLIO_REVIEW_MEDIA = '1'
        $env:NEXT_TELEMETRY_DISABLED = '1'
        Invoke-Program $node @($npm,'run','build') $primary
    }
    'pdcs' {
        Write-Host 'PDCS is a requirements workspace. The shortcut opens the checkout for reading and editing documentation.'
    }
}
Save-NewText $complete $project.id
Complete-Setup
} finally { $lock.Dispose() }
