# Corrige tono de las 4 hamburguesas y agrega pepitas negras de pan angus
# a artesanal, tocineta y doble carne. Usa System.Drawing nativo de Windows.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$csharp = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class BurgerFixer
{
    private static double Clamp(double v, double min, double max)
    {
        return v < min ? min : (v > max ? max : v);
    }

    private static byte ToByte(double v)
    {
        return (byte)Math.Round(Clamp(v, 0, 255));
    }

    private static double SmoothEdge(double v, double start, double end, double fade)
    {
        double a = Clamp((v - start) / fade, 0, 1);
        double b = Clamp((end - v) / fade, 0, 1);
        return a * b;
    }

    private static void TonePixel(
        ref double r, ref double g, ref double b,
        double brightness, double contrast, double saturation,
        double warmR, double warmG, double warmB)
    {
        // Saturación
        double luma = 0.299 * r + 0.587 * g + 0.114 * b;
        r = luma + (r - luma) * saturation;
        g = luma + (g - luma) * saturation;
        b = luma + (b - luma) * saturation;

        // Contraste alrededor de gris medio
        r = (r - 128.0) * contrast + 128.0;
        g = (g - 128.0) * contrast + 128.0;
        b = (b - 128.0) * contrast + 128.0;

        // Brillo y balance cálido
        r = r * brightness * warmR;
        g = g * brightness * warmG;
        b = b * brightness * warmB;
    }

    private static bool IsBunColor(int r, int g, int b)
    {
        if (r < 65) return false;
        if (r < g + 8) return false;
        if (g < b + 8) return false;
        if (b > r * 0.78) return false; // evita ajonjolí blanco/fondos claros
        if (g > r * 0.92) return false; // evita brillos blancos
        return true;
    }

    private static void DrawSeeds(Bitmap bmp, int target, int cx, int cy, int rx, int ry, int yMax, int seed)
    {
        Random rnd = new Random(seed);
        var placed = new System.Collections.Generic.List<PointF>();
        int attempts = 0;

        using (Graphics g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;

            while (placed.Count < target && attempts < 250000)
            {
                attempts++;
                double angle = rnd.NextDouble() * Math.PI * 2.0;
                double radius = Math.Sqrt(rnd.NextDouble()) * 0.92;
                int x = (int)Math.Round(cx + Math.Cos(angle) * rx * radius);
                int y = (int)Math.Round(cy + Math.Sin(angle) * ry * radius);
                if (x < 2 || y < 2 || x >= bmp.Width - 2 || y >= bmp.Height - 2) continue;
                if (y > yMax) continue;

                Color px = bmp.GetPixel(x, y);
                if (!IsBunColor(px.R, px.G, px.B)) continue;

                bool tooClose = false;
                double minDist = placed.Count > target * 0.75 ? 7.5 : 10.0;
                foreach (PointF p in placed)
                {
                    double dx = p.X - x;
                    double dy = p.Y - y;
                    if (dx * dx + dy * dy < minDist * minDist)
                    {
                        tooClose = true;
                        break;
                    }
                }
                if (tooClose) continue;

                float w = 3.2f + (float)rnd.NextDouble() * 2.6f; // 3.2 - 5.8 px
                float h = 2.0f + (float)rnd.NextDouble() * 1.4f; // 2.0 - 3.4 px
                float rot = (float)(rnd.NextDouble() * 180.0);

                int baseR = 25 + rnd.Next(0, 10);
                int baseG = 15 + rnd.Next(0, 7);
                int baseB = 10 + rnd.Next(0, 6);

                GraphicsState state = g.Save();
                g.TranslateTransform(x, y);
                g.RotateTransform(rot);

                using (var shadow = new SolidBrush(Color.FromArgb(120, 10, 6, 4)))
                    g.FillEllipse(shadow, -w / 2f + 0.5f, -h / 2f + 0.7f, w, h);

                using (var main = new SolidBrush(Color.FromArgb(240, baseR, baseG, baseB)))
                    g.FillEllipse(main, -w / 2f, -h / 2f, w, h);

                using (var shine = new SolidBrush(Color.FromArgb(78, 112, 86, 60)))
                    g.FillEllipse(shine, -w * 0.25f, -h * 0.28f, w * 0.34f, h * 0.32f);

                g.Restore(state);
                placed.Add(new PointF(x, y));
            }
        }
    }

    public static void Process(string path, bool isDobleCarne, bool addSeeds, int seedTarget, int cx, int cy, int rx, int ry, int yMax, int seed)
    {
        string tempPath = path + ".tmp.jpg";
        using (var bmp = new Bitmap(path))
        {
            if (bmp.Width != 600 || bmp.Height != 600)
                throw new Exception("Se esperaba 600x600 en " + path);

            for (int y = 0; y < bmp.Height; y++)
            {
                for (int x = 0; x < bmp.Width; x++)
                {
                    Color p = bmp.GetPixel(x, y);
                    double r = p.R, g = p.G, b = p.B;

                    // Ajuste suave uniforme para las 4 hamburguesas.
                    TonePixel(ref r, ref g, ref b, 1.0, 1.035, 1.03, 1.02, 1.0, 0.965);

                    if (isDobleCarne)
                    {
                        // Zona del pan superior: -16% brillo, +10% contraste, +8% saturación, tono cálido.
                        double maskX = SmoothEdge(x, 18, 368, 22);
                        double maskY = SmoothEdge(y, 168, 312, 22);
                        double weight = maskX * maskY;

                        if (weight > 0)
                        {
                            // Solo píxeles cálidos del pan (evita fondo oscuro y accesorios).
                            int pr = (int)Math.Round(Clamp(r, 0, 255));
                            int pg = (int)Math.Round(Clamp(g, 0, 255));
                            int pb = (int)Math.Round(Clamp(b, 0, 255));
                            if (!IsBunColor(pr, pg, pb)) weight = 0;
                        }

                        if (weight > 0)
                        {
                            double sr = r, sg = g, sb = b;
                            TonePixel(ref sr, ref sg, ref sb, 0.84, 1.10, 1.08, 1.045, 1.01, 0.92);
                            r = r + (sr - r) * weight;
                            g = g + (sg - g) * weight;
                            b = b + (sb - b) * weight;
                        }
                    }

                    bmp.SetPixel(x, y, Color.FromArgb(ToByte(r), ToByte(g), ToByte(b)));
                }
            }

            if (addSeeds)
            {
                DrawSeeds(bmp, seedTarget, cx, cy, rx, ry, yMax, seed);
            }

            ImageCodecInfo codec = null;
            foreach (ImageCodecInfo info in ImageCodecInfo.GetImageEncoders())
            {
                if (info.MimeType == "image/jpeg") { codec = info; break; }
            }
            var ep = new EncoderParameters(1);
            ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, (long)82L);
            bmp.Save(tempPath, codec, ep);
        }

        File.Copy(tempPath, path, true);
        File.Delete(tempPath);
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$imgDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'img'

# 4 hamburguesas: ajuste uniforme. Las 3 primeras reciben pepitas negras.
[BurgerFixer]::Process((Join-Path $imgDir 'burger-artesanal.jpg'),    $false, $true,  48, 200, 244, 150, 68, 285, 101)
[BurgerFixer]::Process((Join-Path $imgDir 'burger-tocineta.jpg'),     $false, $true,  48, 222, 242, 160, 72, 288, 202)
[BurgerFixer]::Process((Join-Path $imgDir 'burger-doble-carne.jpg'),  $true,  $true,  46, 190, 246, 155, 65, 288, 303)
[BurgerFixer]::Process((Join-Path $imgDir 'burger-americana.jpg'),    $false, $false, 0,   0,   0,   0,   0, 0,   404)

Write-Output 'Hamburguesas corregidas:'
Write-Output '  img/burger-artesanal.jpg (tono uniforme + ~48 pepitas negras)'
Write-Output '  img/burger-tocineta.jpg (tono uniforme + ~48 pepitas negras)'
Write-Output '  img/burger-doble-carne.jpg (pan dorado/cálido + ~46 pepitas negras)'
Write-Output '  img/burger-americana.jpg (tono uniforme)'
