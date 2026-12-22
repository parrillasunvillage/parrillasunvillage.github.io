# Recorta las 6 zonas de comida de img/menu_poster.jpeg a JPG 600x600 (calidad ~82%).
# Usa únicamente System.Drawing nativo de Windows.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$posterPath = Join-Path $root 'img\menu_poster.jpeg'

if (-not (Test-Path -LiteralPath $posterPath)) {
  Write-Error "No existe la imagen fuente: $posterPath"
  exit 1
}

# Zonas de comida (coordenadas en el afiche original 896x1200).
# Masks: pequeños restos de texto/decoración del afiche que se cubren con el fondo oscuro.
$items = @(
  @{
    File = 'burger-artesanal.jpg'; X = 116; Y = 255; W = 300; H = 129;
    Masks = @(
      @{ X = 305; Y = 225; W = 120; H = 55 },
      @{ X = 100; Y = 225; W = 75; H = 45 }
    )
  },
  @{ File = 'burger-tocineta.jpg';        X = 548; Y = 255; W = 300; H = 129; Masks = @() },
  @{ File = 'burger-doble-carne.jpg';     X = 116; Y = 531; W = 300; H = 117; Masks = @() },
  @{ File = 'burger-americana.jpg';       X = 548; Y = 531; W = 300; H = 117; Masks = @() },
  @{ File = 'salchipapa-personal.jpg';    X = 116; Y = 813; W = 300; H = 100; Masks = @() },
  @{ File = 'salchipapa-especial.jpg';    X = 548; Y = 813; W = 300; H = 100; Masks = @() }
)

$source = [System.Drawing.Image]::FromFile($posterPath)
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality, [long]82
)

$bgColor = [System.Drawing.Color]::FromArgb(16, 21, 25)
$maskColor = [System.Drawing.Color]::FromArgb(19, 24, 27)

try {
  foreach ($item in $items) {
    $targetPath = Join-Path $root ('img\' + $item.File)
    $srcRect = New-Object System.Drawing.Rectangle $item.X, $item.Y, $item.W, $item.H

    $crop = $source.Clone($srcRect, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    try {
      if ($item.Masks.Count -gt 0) {
        $maskGraphics = [System.Drawing.Graphics]::FromImage($crop)
        try {
          $maskBrush = New-Object System.Drawing.SolidBrush $maskColor
          try {
            foreach ($mask in $item.Masks) {
              $rx = $mask.X - $item.X
              $ry = $mask.Y - $item.Y
              $maskGraphics.FillRectangle($maskBrush, $rx, $ry, $mask.W, $mask.H)
            }
          } finally {
            $maskBrush.Dispose()
          }
        } finally {
          $maskGraphics.Dispose()
        }
      }

      $canvas = New-Object System.Drawing.Bitmap 600, 600
      $graphics = [System.Drawing.Graphics]::FromImage($canvas)
      try {
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.Clear($bgColor)

        $scale = [Math]::Min(600 / $item.W, 600 / $item.H)
        $drawW = [Math]::Round($item.W * $scale)
        $drawH = [Math]::Round($item.H * $scale)
        $drawX = [Math]::Round((600 - $drawW) / 2)
        $drawY = [Math]::Round((600 - $drawH) / 2)

        $dstRect = New-Object System.Drawing.Rectangle $drawX, $drawY, $drawW, $drawH
        $graphics.DrawImage($crop, $dstRect, 0, 0, $item.W, $item.H, [System.Drawing.GraphicsUnit]::Pixel)
      } finally {
        $graphics.Dispose()
      }

      try {
        $canvas.Save($targetPath, $jpegCodec, $encoderParams)
      } finally {
        $canvas.Dispose()
      }
    } finally {
      $crop.Dispose()
    }

    Write-Output "Creado: img/$($item.File) ($($item.W)x$($item.H) -> 600x600)"
  }
} finally {
  $encoderParams.Dispose()
  $source.Dispose()
}
