# Regenerate the web branding assets on Windows using System.Drawing.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$branding = Join-Path $root "apps/web/branding"
$public = Join-Path $root "apps/web/public"
$icon = [System.Drawing.Image]::FromFile((Join-Path $branding "conti-icon.png"))
$mascot = [System.Drawing.Image]::FromFile((Join-Path $branding "conti-mascot.jpeg"))

function New-ContiBitmap([int]$width, [int]$height) {
  return [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
}

function Set-ContiQuality($graphics) {
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
}

function New-ContiIcon([int]$size) {
  $bitmap = New-ContiBitmap $size $size
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  Set-ContiQuality $graphics
  $side = [Math]::Min($icon.Width, $icon.Height)
  $source = [System.Drawing.Rectangle]::new(
    [int](($icon.Width - $side) / 2), [int](($icon.Height - $side) / 2), $side, $side
  )
  $destination = [System.Drawing.Rectangle]::new(0, 0, $size, $size)
  $graphics.DrawImage($icon, $destination, $source, [System.Drawing.GraphicsUnit]::Pixel)
  $graphics.Dispose()
  return $bitmap
}

try {
  $sizes = @{
    "favicon-32x32.png" = 32
    "apple-touch-icon.png" = 180
    "icon-192.png" = 192
    "icon-512.png" = 512
    "icon-maskable-192.png" = 192
    "icon-maskable-512.png" = 512
  }
  foreach ($name in $sizes.Keys) {
    $bitmap = New-ContiIcon $sizes[$name]
    $bitmap.Save((Join-Path $public $name), [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
  }

  $smallIcon = New-ContiIcon 256
  $png = [System.IO.MemoryStream]::new()
  $smallIcon.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
  $encoded = [Convert]::ToBase64String($png.ToArray())
  $png.Dispose()
  $smallIcon.Dispose()
  $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><title>Conti</title><image width="256" height="256" href="data:image/png;base64,' + $encoded + '"/></svg>'
  $utf8 = [System.Text.UTF8Encoding]::new($false)
  [System.IO.File]::WriteAllText((Join-Path $public "images/conti-mark.svg"), $svg, $utf8)
  [System.IO.File]::WriteAllText((Join-Path $public "favicon.svg"), $svg, $utf8)

  $iconSizes = @(16, 24, 32, 48)
  $frames = @()
  foreach ($size in $iconSizes) {
    $bitmap = New-ContiIcon $size
    $stream = [System.IO.MemoryStream]::new()
    $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    $frames += ,$stream.ToArray()
    $stream.Dispose()
    $bitmap.Dispose()
  }
  $file = [System.IO.File]::Create((Join-Path $public "favicon.ico"))
  $writer = [System.IO.BinaryWriter]::new($file)
  $writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]$frames.Count)
  $offset = 6 + 16 * $frames.Count
  for ($i = 0; $i -lt $frames.Count; $i++) {
    $writer.Write([byte]$iconSizes[$i]); $writer.Write([byte]$iconSizes[$i])
    $writer.Write([byte]0); $writer.Write([byte]0)
    $writer.Write([uint16]1); $writer.Write([uint16]32)
    $writer.Write([uint32]$frames[$i].Length); $writer.Write([uint32]$offset)
    $offset += $frames[$i].Length
  }
  foreach ($frame in $frames) { $writer.Write([byte[]]$frame) }
  $writer.Dispose()

  $cutout = New-ContiBitmap $mascot.Width $mascot.Height
  $graphics = [System.Drawing.Graphics]::FromImage($cutout)
  $attributes = [System.Drawing.Imaging.ImageAttributes]::new()
  $attributes.SetColorKey([System.Drawing.Color]::Black, [System.Drawing.Color]::FromArgb(24, 24, 24))
  $bounds = [System.Drawing.Rectangle]::new(0, 0, $mascot.Width, $mascot.Height)
  $graphics.DrawImage($mascot, $bounds, 0, 0, $mascot.Width, $mascot.Height, [System.Drawing.GraphicsUnit]::Pixel, $attributes)
  $attributes.Dispose()
  $graphics.Dispose()
  $cutout.Save((Join-Path $public "images/conti-mascot.png"), [System.Drawing.Imaging.ImageFormat]::Png)

  $avatar = New-ContiBitmap 256 256
  $graphics = [System.Drawing.Graphics]::FromImage($avatar)
  Set-ContiQuality $graphics
  $avatarWidth = 224
  $avatarHeight = [int]($avatarWidth * $cutout.Height / $cutout.Width)
  $destination = [System.Drawing.Rectangle]::new(
    [int]((256 - $avatarWidth) / 2), [int]((256 - $avatarHeight) / 2), $avatarWidth, $avatarHeight
  )
  $graphics.DrawImage($cutout, $destination)
  $graphics.Dispose()
  $avatar.Save((Join-Path $public "avatars/default_icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $avatar.Dispose()

  Get-ChildItem (Join-Path $public "images/splash") -Filter "*.png" | ForEach-Object {
    if ($_.Name -notmatch '^splash-(\d+)x(\d+)-(dark|light)\.png$') { return }
    $width = [int]$Matches[1]
    $height = [int]$Matches[2]
    $theme = $Matches[3]
    $bitmap = New-ContiBitmap $width $height
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    Set-ContiQuality $graphics
    $background = if ($theme -eq "dark") { "#172033" } else { "#f6f4f1" }
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml($background))
    $displayWidth = [int]($width * 0.36)
    $displayHeight = [int]($displayWidth * $cutout.Height / $cutout.Width)
    $destination = [System.Drawing.Rectangle]::new(
      [int](($width - $displayWidth) / 2), [int](($height - $displayHeight) / 2),
      $displayWidth, $displayHeight
    )
    $graphics.DrawImage($cutout, $destination)
    $graphics.Dispose()
    $bitmap.Save($_.FullName, [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
  }
  $cutout.Dispose()

  $dashboardPath = Join-Path $public "images/dashboard.png"
  if (Test-Path $dashboardPath) {
    $source = [System.Drawing.Image]::FromFile($dashboardPath)
    $dashboard = New-ContiBitmap $source.Width $source.Height
    $graphics = [System.Drawing.Graphics]::FromImage($dashboard)
    $graphics.DrawImage($source, 0, 0)
    $thumbnail = New-ContiIcon 38
    $graphics.DrawImage($thumbnail, 137, 17, 38, 38)
    $thumbnail.Dispose()
    $graphics.Dispose()
    $source.Dispose()
    $dashboard.Save($dashboardPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dashboard.Dispose()
  }
} finally {
  $icon.Dispose()
  $mascot.Dispose()
}
