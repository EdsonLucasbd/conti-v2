$ErrorActionPreference = "Stop"

$repositoryUrl = if ($env:CONTI_REPOSITORY_URL) {
    $env:CONTI_REPOSITORY_URL
} else {
    "https://github.com/EdsonLucasbd/conti-v2.git"
}
$installDirectory = if ($env:CONTI_INSTALL_DIR) {
    [System.IO.Path]::GetFullPath($env:CONTI_INSTALL_DIR)
} else {
    Join-Path (Get-Location) "conti"
}
$publicUrl = if ($env:CONTI_URL) {
    $env:CONTI_URL
} else {
    "http://localhost:7002"
}
$requestedVersion = $env:CONTI_VERSION
$releaseChannel = if ($env:CONTI_CHANNEL) { $env:CONTI_CHANNEL } else { "stable" }
$stableVersionPattern = '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$'
$semanticVersionPattern = '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-beta\.([1-9]\d*))?$'

function Assert-Command {
    param([Parameter(Mandatory = $true)][string]$Name)

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name is required."
    }
}

function Assert-LastCommandSucceeded {
    param([Parameter(Mandatory = $true)][string]$Operation)

    if ($LASTEXITCODE -ne 0) {
        throw "$Operation failed with exit code $LASTEXITCODE."
    }
}

function New-RandomSecret {
    $bytes = New-Object byte[] 32
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $generator.GetBytes($bytes)
    } finally {
        $generator.Dispose()
    }

    return -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

function Set-EnvironmentValue {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][string]$Key,
        [Parameter(Mandatory = $true)][string]$Value
    )

    $lines = [System.Collections.Generic.List[string]]::new()
    $lines.AddRange([string[]][System.IO.File]::ReadAllLines($Path))
    $updated = $false

    for ($index = 0; $index -lt $lines.Count; $index++) {
        if ($lines[$index].StartsWith("$Key=")) {
            $lines[$index] = "$Key=$Value"
            $updated = $true
            break
        }
    }

    if (-not $updated) {
        $lines.Add("$Key=$Value")
    }

    [System.IO.File]::WriteAllLines($Path, $lines, [System.Text.UTF8Encoding]::new($false))
}

Assert-Command "git"
Assert-Command "docker"

& docker compose version *> $null
Assert-LastCommandSucceeded "Docker Compose validation"
& docker info *> $null
Assert-LastCommandSucceeded "Docker daemon validation"

if (Test-Path $installDirectory) {
    throw "$installDirectory already exists. Choose another location with CONTI_INSTALL_DIR."
}

if ($releaseChannel -ne "stable" -and $releaseChannel -ne "beta") {
    throw "CONTI_CHANNEL must be 'stable' or 'beta'."
}

if ($requestedVersion) {
    $version = $requestedVersion -replace "^v", ""
    if ($version -notmatch $semanticVersionPattern) {
        throw "CONTI_VERSION must be a published version such as 0.21.0 or 0.22.0-beta.1 (or use CONTI_CHANNEL=beta for the latest beta)."
    }
}

$lookupPattern = if ($requestedVersion -or $releaseChannel -eq "beta") {
    $semanticVersionPattern
} else {
    $stableVersionPattern
}

$publishedVersions = @(
    & git ls-remote --tags --refs $repositoryUrl "v*" |
        ForEach-Object { ($_ -split "\s+")[1] -replace "^refs/tags/v", "" } |
        Where-Object { $_ -match $lookupPattern }
)
Assert-LastCommandSucceeded "Published version lookup"

if ($requestedVersion) {
    if ($publishedVersions -notcontains $version) {
        throw "Version $version was not found in the published releases."
    }
} else {
    $version = $publishedVersions |
        Sort-Object -Descending -Property @(
            { [int]($_ -split '[\.-]')[0] },
            { [int]($_ -split '[\.-]')[1] },
            { [int]($_ -split '[\.-]')[2] },
            { if ($_ -match '-beta\.(\d+)$') { 0 } else { 1 } },
            { if ($_ -match '-beta\.(\d+)$') { [int]$Matches[1] } else { 0 } }
        ) |
        Select-Object -First 1
    if (-not $version) {
        throw "No published version was found."
    }
    if ($releaseChannel -eq "beta" -and $version -notmatch '-beta\.') {
        Write-Host "Note: no beta pre-release is newer than the current stable release; installing $version."
    }
}

Write-Host "Cloning Conti $version into $installDirectory..."
& git -c advice.detachedHead=false clone --depth 1 --branch "v$version" $repositoryUrl $installDirectory
Assert-LastCommandSucceeded "Repository clone"

$environmentFile = Join-Path $installDirectory ".env"
Copy-Item (Join-Path $installDirectory ".env.example") $environmentFile

$databasePassword = New-RandomSecret
Set-EnvironmentValue $environmentFile "CONTI_VERSION" $version
Set-EnvironmentValue $environmentFile "POSTGRES_PASSWORD" $databasePassword
Set-EnvironmentValue $environmentFile "BETTER_AUTH_SECRET" (New-RandomSecret)
Set-EnvironmentValue $environmentFile "DEVICE_TOKEN_SECRET" (New-RandomSecret)
Set-EnvironmentValue $environmentFile "PERSON_CONNECTION_SECRET" (New-RandomSecret)
Set-EnvironmentValue $environmentFile "AI_SERVICE_SECRET" (New-RandomSecret)
Set-EnvironmentValue $environmentFile "AI_HOME_SECRET" (New-RandomSecret)
Set-EnvironmentValue $environmentFile "CONTI_URL" $publicUrl
Set-EnvironmentValue $environmentFile "BETTER_AUTH_URL" $publicUrl
Set-EnvironmentValue $environmentFile "WEB_URL" $publicUrl
Set-EnvironmentValue $environmentFile "CORS_ORIGIN" $publicUrl

Write-Host "Pulling images and starting Conti..."
Push-Location $installDirectory
try {
    & docker compose pull
    Assert-LastCommandSucceeded "Image pull"
    & docker compose up -d
    Assert-LastCommandSucceeded "Application startup"
    & docker compose ps
    Assert-LastCommandSucceeded "Application status check"
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "Conti $version is ready at $publicUrl"
Write-Host "Installation directory: $installDirectory"
if ($version -match '-beta\.') {
    Write-Host "Note: you installed a beta pre-release. Back up your database before upgrading or returning to a previous stable version."
}
Write-Host "To update, read the upgrade notes, back up your data, check out the new release tag and set the same CONTI_VERSION."
