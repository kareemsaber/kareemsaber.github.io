param([switch]$NoBrowser)
. "$PSScriptRoot/Shared.ps1"
$project = Get-Project $PSScriptRoot
$installRoot = Split-Path -Parent $PSScriptRoot
$primary = Join-Path $installRoot $project.repos[0].name
if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot 'setup-complete') -PathType Leaf)) { throw 'Run Setup.cmd to complete this installation.' }
if ($project.nodeVersion) {
    $node = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'node-path.txt') -Raw
    $npm = Use-Node $node
}
$env:NPM_CONFIG_CACHE = Join-Path $PSScriptRoot 'npm-cache'

switch ($project.id) {
    'charting' {
        $arguments = if ($NoBrowser) { @('--server.headless','true') } else { @() }
        Invoke-Program (Join-Path $primary $project.startup.command) $arguments $primary
    }
    'simulator' {
        $null = Get-Docker
        $env:COMPOSE_PROJECT_NAME = Get-ComposeProjectName simulator $installRoot
        $arguments = if ($NoBrowser) { @('--no-browser') } else { @() }
        Invoke-Program (Join-Path $primary $project.startup.command) $arguments $primary
    }
    'pdcs' {
        $readme = Join-Path $primary 'README.md'
        $choice = if (Test-Path -LiteralPath $readme) { $readme } else { Join-Path $primary 'docs/SKILLS_REGISTRY.md' }
        if ($NoBrowser) { Get-Item -LiteralPath $choice | Select-Object -ExpandProperty FullName }
        else { Start-Process explorer.exe -ArgumentList ('/select,"' + $choice + '"') }
    }
    'portfolio' {
        $starter = Join-Path $primary $project.startup.command
        if (!(Test-Path -LiteralPath $starter)) { throw 'The portfolio editor launcher is missing. Run Setup.cmd again.' }
        if ($NoBrowser) { $env:PORTFOLIO_SHORTCUT_VERIFY = '1' }
        Invoke-Program (Join-Path $env:SystemRoot 'System32/cscript.exe') @('//NoLogo',$starter,$node) $primary
    }
    'dynamic' {
        $frontend = Join-Path $installRoot $project.repos[1].name
        Use-Config (Join-Path $PSScriptRoot 'runtime.env')
        $docker = Get-Docker
        $compose = Join-Path $PSScriptRoot 'compose.yaml'
        Invoke-Program $docker @('compose','-f',$compose,'-p',(Get-ComposeProjectName 'dynamic' $installRoot),'up','-d','--wait') $PSScriptRoot
        $serverEntry = Join-Path $primary $project.startup.command
        $bindScript = Join-Path $PSScriptRoot 'loopback-only.cjs'
        if (!(Test-Path -LiteralPath $serverEntry)) { throw 'Dynamic build output is missing. Run Setup.cmd again.' }
        $backendProc = Start-Process -FilePath $node -ArgumentList ('--require "' + $bindScript + '" "' + $serverEntry + '"') -WorkingDirectory $primary -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'api.log') -RedirectStandardError (Join-Path $PSScriptRoot 'api-error.log') -PassThru
        $frontendProc = Start-Process -FilePath $node -ArgumentList ('"' + $npm + '" run dev -- --hostname 127.0.0.1 --port 3000') -WorkingDirectory $frontend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'web.log') -RedirectStandardError (Join-Path $PSScriptRoot 'web-error.log') -PassThru
        Wait-LocalHttp 'http://127.0.0.1:3000/'
        if ($backendProc.HasExited -or $frontendProc.HasExited) { throw 'A Dynamic service exited. Check api-error.log and web-error.log in .setup-tools.' }
        if (!$NoBrowser) { Start-Process 'http://127.0.0.1:3000/' }
    }
    'realestate' {
        Use-Config (Join-Path $PSScriptRoot 'runtime.env')
        $docker = Get-Docker
        Invoke-Program $docker @('compose','-f',(Join-Path $PSScriptRoot 'compose.yaml'),'-p',(Get-ComposeProjectName 'realestate' $installRoot),'up','-d','--wait') $PSScriptRoot
        Wait-LocalHttp 'http://127.0.0.1:8018/web/login'
        if (!$NoBrowser) { Start-Process 'http://127.0.0.1:8018/web/login' }
    }
}
