# Les cadres signalent les zones à comparer sans modifier les prises originales.
param(
    [string]$Dossier = '.moteur/revue/affichage/budget',
    [string]$PriseA = 'Aplan1',
    [string]$PriseB = 'Bplan1'
)
Add-Type -AssemblyName System.Drawing
$Dossier = (Resolve-Path -LiteralPath $Dossier).Path
$plans = Get-Content -LiteralPath (Join-Path $Dossier 'legendes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$largeur = 544
$hauteur = 306
$pas = 894
$page = [Drawing.Bitmap]::new(1752,174+$pas*$plans.Count)
$g = [Drawing.Graphics]::FromImage($page)
$g.Clear([Drawing.Color]::FromArgb(27,25,22))
$g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$titre = [Drawing.Font]::new('Georgia',32)
$section = [Drawing.Font]::new('Georgia',22)
$texte = [Drawing.Font]::new('Segoe UI',16)
$etiquette = [Drawing.Font]::new('Consolas',15)
$or = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(245,201,125))
$plume = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(248,242,226))
$marque = [Drawing.Pen]::new([Drawing.Color]::FromArgb(255,215,100),2)
$fond = [Drawing.Pen]::new([Drawing.Color]::FromArgb(180,23,20,17),5)
$g.DrawString('Quand le joueur lève les yeux', $titre, $plume, 46, 26)
$g.DrawString('Belle    /    1 920 × 1 080    /    0,5 s entre les vues    /    Les cercles indiquent le même détail au fil du mouvement.', $texte, $or, 48, 96)
for ($i=0; $i -lt $plans.Count; $i++) {
    $ligne = $plans[$i]
    $y = 149 + $pas*$i
    $g.DrawString($ligne.titre, $section, $or, 48, $y)
    for ($rang=0; $rang -lt 2; $rang++) {
        $prise = @($PriseA,$PriseB)[$rang]
        $nom = @('AVANT','APRÈS')[$rang]
        for ($j=0; $j -lt 3; $j++) {
            $numero = [int]$ligne.debut + $j
            $x = 44 + 560*$j
            $v = $y + 84 + 354*$rang
            $image = '{0}-2-{1}-{2:00}.jpg' -f $prise,$ligne.lieu,$numero
            $source = [Drawing.Image]::FromFile((Join-Path $Dossier $image))
            $g.DrawImage($source,$x,$v,$largeur,$hauteur)
            $source.Dispose()
            $g.DrawString(('{0}   {1:0.0} s' -f $nom,($numero*.5)), $etiquette, $plume, $x, $v-32)
            $zone = $ligne.zones[$j]
            if ($zone[2] -gt 0) {
                $cercle = [Drawing.RectangleF]::new(($x+$zone[0]-$zone[2]),($v+$zone[1]-$zone[2]),2*$zone[2],2*$zone[2])
                $g.DrawEllipse($fond,$cercle)
                $g.DrawEllipse($marque,$cercle)
            }
        }
    }
    $g.DrawString($ligne.texte, $texte, $plume, [Drawing.RectangleF]::new(46,$y+765,1658,113))
}
$g.Dispose()
$page.Save((Join-Path $Dossier 'Planche.png'),[Drawing.Imaging.ImageFormat]::Png)
$apercu = [Drawing.Bitmap]::new($page,1051,[int]($page.Height*0.6))
$apercu.Save((Join-Path $Dossier 'Planche.jpg'),[Drawing.Imaging.ImageFormat]::Jpeg)
$apercu.Dispose()
$page.Dispose()
foreach ($outil in @($titre,$section,$texte,$etiquette,$or,$plume,$marque,$fond)) { $outil.Dispose() }
