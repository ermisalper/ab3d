[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).ProviderPath
$siteCheckout = Join-Path (Split-Path -Parent $project) 'ab3d-sites-live'
$archive = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'AB3D\Sicherungen'
$started = [DateTime]::UtcNow
$destination = Join-Path $archive $started.ToString('yyyy-MM-dd_HH-mm-ss-fffZ')

function Invoke-LocalGit($Repository, [string[]]$GitArguments) {
    $result = & git -C $Repository @GitArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Git-Vorgang fehlgeschlagen ($($GitArguments[0]))."
    }
    return $result
}

function Save-Repository($Repository, $Name) {
    $top = Invoke-LocalGit $Repository @('rev-parse', '--show-toplevel')
    if ((Resolve-Path -LiteralPath $top).ProviderPath -ne (Resolve-Path -LiteralPath $Repository).ProviderPath) {
        throw "Unerwarteter Repository-Pfad für $Name."
    }

    $head = Invoke-LocalGit $Repository @('rev-parse', 'HEAD')
    $refs = @(Invoke-LocalGit $Repository @('for-each-ref', '--format=%(objectname) %(refname)'))
    $changes = @(Invoke-LocalGit $Repository @('status', '--porcelain=v1', '--untracked-files=normal'))
    $branch = Invoke-LocalGit $Repository @('branch', '--show-current')
    $bundleName = "$Name.bundle"
    $bundle = Join-Path $destination $bundleName

    Invoke-LocalGit $Repository @('bundle', 'create', $bundle, '--all') | Out-Null
    Invoke-LocalGit $Repository @('bundle', 'verify', $bundle) | Out-Null
    $bundleRefs = @(Invoke-LocalGit $Repository @('bundle', 'list-heads', $bundle))
    if ($bundleRefs -notcontains "$head HEAD" -or @($refs | Where-Object { $_ -notin $bundleRefs }).Count -gt 0) {
        throw "Die Sicherung enthält nicht alle erwarteten Git-Referenzen für $Name."
    }

    $patches = @()
    if (@($changes | Where-Object { -not $_.StartsWith('??') }).Count -gt 0) {
        $privatePaths = @(
            ':(exclude,glob)**/.env*'
            ':(exclude,glob)**/.dev.vars*'
            ':(exclude,glob)**/*.pem'
            ':(exclude,glob)**/*.pfx'
            ':(exclude,glob)**/*.sqlite*'
            ':(exclude,glob)**/*.db'
        )
        foreach ($entry in @(@{ Name = 'vorgemerkt'; Flags = @('--cached', 'HEAD') }, @{ Name = 'arbeitsdateien'; Flags = @() })) {
            $patchName = "$Name-$($entry.Name).patch"
            $patch = Join-Path $destination $patchName
            $arguments = @('diff', '--binary', '--no-ext-diff', '--no-textconv', "--output=$patch") + $entry.Flags + @('--', '.') + $privatePaths
            Invoke-LocalGit $Repository $arguments | Out-Null
            $patches += @{ file = $patchName; sha256 = (Get-FileHash -LiteralPath $patch -Algorithm SHA256).Hash }
        }
    }

    if ((Invoke-LocalGit $Repository @('rev-parse', 'HEAD')) -ne $head -or
        (Compare-Object $refs @(Invoke-LocalGit $Repository @('for-each-ref', '--format=%(objectname) %(refname)')))) {
        throw "Die Git-Referenzen von $Name haben sich während der Sicherung geändert."
    }

    $untracked = @(Invoke-LocalGit $Repository @('ls-files', '--others', '--exclude-standard')).Count
    if ($untracked) { Write-Warning "$Name enthält $untracked noch nicht in Git aufgenommene Dateien. Diese liegen weiter im Arbeitsordner." }

    return [ordered]@{
        name = $Name
        branch = $branch
        head = $head
        refs = $refs.Count
        bundle = $bundleName
        sha256 = (Get-FileHash -LiteralPath $bundle -Algorithm SHA256).Hash
        patches = $patches
        untrackedFiles = $untracked
    }
}

[System.IO.Directory]::CreateDirectory($archive) | Out-Null
New-Item -ItemType Directory -Path $destination | Out-Null
$repositories = @(
    (Save-Repository $project 'ab3d')
    (Save-Repository $siteCheckout 'ab3d-sites-live')
)

$projectFiles = @(
    'outputs/cappatex-blank-4200x4800.png'
    'outputs/release-2026-12-25/AB3D-CAPPATEX-Startcheckliste.pdf'
)
$projectFiles += @(Get-ChildItem -LiteralPath (Join-Path $project 'outputs') -File -Filter 'ab3d-claude-*.bundle' -ErrorAction SilentlyContinue |
    ForEach-Object { "outputs/$($_.Name)" })
$copies = foreach ($relative in $projectFiles) {
    $source = Join-Path $project $relative
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { continue }
    if ((Get-Item -LiteralPath $source).Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
        throw 'Ein Projektartefakt ist ein Verweis auf eine andere Datei.'
    }
    $file = Join-Path $destination "Projektdateien/$relative"
    [System.IO.Directory]::CreateDirectory((Split-Path -Parent $file)) | Out-Null
    $hash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
    Copy-Item -LiteralPath $source -Destination $file
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) { throw 'Prüfsumme einer Projektdatei stimmt nicht.' }
    [ordered]@{ file = "Projektdateien/$relative"; sha256 = $hash }
}

[ordered]@{
    completedUtc = [DateTime]::UtcNow.ToString('o')
    repositories = $repositories
    projectFiles = @($copies)
} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $destination 'Inventar.json') -Encoding utf8

Write-Output $destination
