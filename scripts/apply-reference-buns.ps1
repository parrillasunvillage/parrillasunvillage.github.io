# Toma la cupula de pan de img/ejemplo.jpeg, corrige su tono a dorado calido
# y la integra con fundido suave en las 4 hamburguesas (600x600).
# Usa PowerShell + System.Drawing (C# embebido para procesamiento de pixeles).

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$csharp = @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;

public static class ReferenceBunComposer
{
    private static double Clamp(double v, double min, double max)
    {
        return v < min ? min : (v > max ? max : v);
    }

    private static byte ToByte(double v)
    {
        return (byte)Math.Round(Clamp(v, 0, 255));
    }

    private static double Smooth(double t)
    {
        t = Clamp(t, 0, 1);
        return t * t * (3.0 - 2.0 * t);
    }

    private static void TonePixel(
        ref double r, ref double g, ref double b,
        double brightness, double contrast, double saturation,
        double warmR, double warmG, double warmB)
    {
        double luma = 0.299 * r + 0.587 * g + 0.114 * b;
        r = luma + (r - luma) * saturation;
        g = luma + (g - luma) * saturation;
        b = luma + (b - luma) * saturation;

        r = (r - 128.0) * contrast + 128.0;
        g = (g - 128.0) * contrast + 128.0;
        b = (b - 128.0) * contrast + 128.0;

        r *= brightness * warmR;
        g *= brightness * warmG;
        b *= brightness * warmB;
    }

    private static bool IsWarmBun(int r, int g, int b)
    {
        if (r < 55) return false;
        if (r < g - 2) return false;
        if (g < b - 6) return false;
        if (b > r * 0.86) return false;
        return true;
    }

    // Corrige el tinte frio/verdoso de la foto de referencia y protege el ajonjoli blanco.
    private static void CorrectReferencePixel(Color p, out double r, out double g, out double b)
    {
        double sr = p.R, sg = p.G, sb = p.B;
        double minc = Math.Min(sr, Math.Min(sg, sb));
        double maxc = Math.Max(sr, Math.Max(sg, sb));
        double sat = maxc > 0 ? (maxc - minc) / maxc : 0;

        bool whiteSesame = minc > 100 && sat < 0.46 && maxc > 145;
        bool darkSeed = maxc < 70;

        if (whiteSesame)
        {
            // Mantiene el ajonjoli blanco/crema, solo con leve calidez.
            TonePixel(ref sr, ref sg, ref sb, 1.02, 1.06, 0.98, 1.035, 1.005, 0.955);
        }
        else if (darkSeed)
        {
            // Ajonjoli negro: oscuro, con un minimo de calidez.
            sr = sr * 0.96 + 2;
            sg = sg * 0.94 + 1;
            sb = sb * 0.90;
        }
        else
        {
            // Pan: compensa reflejos frios del plastico hacia dorado calido.
            double r0 = sr, g0 = sg, b0 = sb;
            sr = r0 * 1.115 + 7;
            sg = g0 * 1.015 + 1;
            sb = b0 * 0.79;

            TonePixel(ref sr, ref sg, ref sb, 1.02, 1.12, 1.15, 1.035, 1.0, 0.95);
        }

        r = Clamp(sr, 0, 255);
        g = Clamp(sg, 0, 255);
        b = Clamp(sb, 0, 255);
    }

    private static void SampleCorrected(
        Bitmap bmp, double sx, double sy,
        out double r, out double g, out double b)
    {
        int x0 = (int)Math.Floor(sx);
        int y0 = (int)Math.Floor(sy);
        int x1 = Math.Min(bmp.Width - 1, x0 + 1);
        int y1 = Math.Min(bmp.Height - 1, y0 + 1);
        x0 = Math.Max(0, Math.Min(bmp.Width - 1, x0));
        y0 = Math.Max(0, Math.Min(bmp.Height - 1, y0));
        double fx = sx - Math.Floor(sx);
        double fy = sy - Math.Floor(sy);

        Color c00 = bmp.GetPixel(x0, y0);
        Color c10 = bmp.GetPixel(x1, y0);
        Color c01 = bmp.GetPixel(x0, y1);
        Color c11 = bmp.GetPixel(x1, y1);

        double r00, g00, b00, r10, g10, b10, r01, g01, b01, r11, g11, b11;
        CorrectReferencePixel(c00, out r00, out g00, out b00);
        CorrectReferencePixel(c10, out r10, out g10, out b10);
        CorrectReferencePixel(c01, out r01, out g01, out b01);
        CorrectReferencePixel(c11, out r11, out g11, out b11);

        double w00 = (1 - fx) * (1 - fy);
        double w10 = fx * (1 - fy);
        double w01 = (1 - fx) * fy;
        double w11 = fx * fy;

        r = r00 * w00 + r10 * w10 + r01 * w01 + r11 * w11;
        g = g00 * w00 + g10 * w10 + g01 * w01 + g11 * w11;
        b = b00 * w00 + b10 * w10 + b01 * w01 + b11 * w11;
    }

    public static void Process(
        string burgerPath, string referencePath,
        int cx, int cy, int rx, int ry,
        bool strongBunCorrection)
    {
        // Cupula interior de la referencia (720x1280), sin plastico ni sticker.
        const double refCx = 270.0;
        const double refCy = 468.0;
        const double refRx = 192.0;
        const double refRy = 90.0;

        string tempPath = burgerPath + ".tmp.jpg";

        using (var burger = new Bitmap(burgerPath))
        using (var reference = new Bitmap(referencePath))
        {
            if (burger.Width != 600 || burger.Height != 600)
                throw new Exception("Se esperaba 600x600 en " + burgerPath);

            // 1) Ajuste de tono base y correccion de la cupula original.
            for (int y = 0; y < burger.Height; y++)
            {
                for (int x = 0; x < burger.Width; x++)
                {
                    Color p = burger.GetPixel(x, y);
                    double r = p.R, g = p.G, b = p.B;

                    // Grado suave uniforme para las 4 hamburguesas.
                    TonePixel(ref r, ref g, ref b, 1.0, 1.03, 1.025, 1.012, 1.0, 0.978);

                    double dx = (x - cx) / (double)(rx + 26);
                    double dy = (y - cy) / (double)(ry + 26);
                    double d = Math.Sqrt(dx * dx + dy * dy);
                    double weight = Smooth(Clamp((1.18 - d) / 0.28, 0, 1));

                    if (weight > 0 && IsWarmBun((int)r, (int)g, (int)b))
                    {
                        double sr = r, sg = g, sb = b;
                        if (strongBunCorrection)
                        {
                            // Doble carne: pan dorado calido, sin blancos lavados.
                            TonePixel(ref sr, ref sg, ref sb, 0.82, 1.10, 1.10, 1.065, 1.02, 0.88);
                        }
                        else
                        {
                            TonePixel(ref sr, ref sg, ref sb, 0.97, 1.055, 1.055, 1.03, 1.0, 0.92);
                        }
                        r = r + (sr - r) * weight;
                        g = g + (sg - g) * weight;
                        b = b + (sb - b) * weight;
                    }

                    burger.SetPixel(x, y, Color.FromArgb(ToByte(r), ToByte(g), ToByte(b)));
                }
            }

            // 2) Integra la cupula corregida de la referencia con mascara eliptica suave.
            int minX = Math.Max(0, cx - rx - 1);
            int maxX = Math.Min(burger.Width - 1, cx + rx + 1);
            int minY = Math.Max(0, cy - ry - 1);
            int maxY = Math.Min(burger.Height - 1, cy + ry + 1);

            for (int y = minY; y <= maxY; y++)
            {
                for (int x = minX; x <= maxX; x++)
                {
                    double u = (x - cx) / (double)rx;
                    double v = (y - cy) / (double)ry;
                    double d = Math.Sqrt(u * u + v * v);
                    if (d >= 1.0) continue;

                    double alpha = Smooth(Clamp((1.0 - d) / 0.24, 0, 1));
                    // Suaviza especialmente el borde inferior para no invadir el relleno.
                    if (v > 0.55)
                        alpha *= Smooth(Clamp((1.0 - v) / 0.45, 0, 1));
                    alpha *= 0.95;

                    if (alpha <= 0.002) continue;

                    double sx = refCx + u * refRx;
                    double sy = refCy + v * refRy;
                    if (sx < 0 || sy < 0 || sx > reference.Width - 1 || sy > reference.Height - 1)
                        continue;

                    double sr, sg, sb;
                    SampleCorrected(reference, sx, sy, out sr, out sg, out sb);

                    Color dst = burger.GetPixel(x, y);
                    double or = dst.R * (1 - alpha) + sr * alpha;
                    double og = dst.G * (1 - alpha) + sg * alpha;
                    double ob = dst.B * (1 - alpha) + sb * alpha;
                    burger.SetPixel(x, y, Color.FromArgb(ToByte(or), ToByte(og), ToByte(ob)));
                }
            }

            ImageCodecInfo codec = null;
            foreach (ImageCodecInfo info in ImageCodecInfo.GetImageEncoders())
            {
                if (info.MimeType == "image/jpeg") { codec = info; break; }
            }
            var ep = new EncoderParameters(1);
            ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, (long)88L);
            burger.Save(tempPath, codec, ep);
        }

        File.Copy(tempPath, burgerPath, true);
        File.Delete(tempPath);
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$imgDir = Join-Path $root 'img'
$refPath = Join-Path $imgDir 'ejemplo.jpeg'

if (-not (Test-Path -LiteralPath $refPath)) {
  Write-Error "No existe la imagen de referencia: $refPath"
  exit 1
}

# Correcciones de exposicion suaves ya aplicadas en el tono base;
# la cupula de referencia se integra en la zona interior de cada pan.
[ReferenceBunComposer]::Process((Join-Path $imgDir 'burger-artesanal.jpg'),   $refPath, 206, 239, 164, 57, $false)
[ReferenceBunComposer]::Process((Join-Path $imgDir 'burger-tocineta.jpg'),    $refPath, 230, 233, 170, 60, $false)
[ReferenceBunComposer]::Process((Join-Path $imgDir 'burger-doble-carne.jpg'), $refPath, 192, 241, 167, 61, $true)
[ReferenceBunComposer]::Process((Join-Path $imgDir 'burger-americana.jpg'),   $refPath, 210, 246, 136, 52, $false)

Write-Output 'Hamburguesas actualizadas con la cupula de img/ejemplo.jpeg:'
Write-Output '  img/burger-artesanal.jpg'
Write-Output '  img/burger-tocineta.jpg'
Write-Output '  img/burger-doble-carne.jpg (exposicion corregida a dorado calido)'
Write-Output '  img/burger-americana.jpg'
