$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$d=Join-Path $PSScriptRoot ''
$a=[System.Drawing.Bitmap]::new((Join-Path $d 'Wall1-original.png'))
$b=[System.Drawing.Bitmap]::new((Join-Path $d 'out/sprites/wall.png'))
if($b.Width -ne $a.Width -or $b.Height -ne $a.Height){throw 'Dimensions differ'}
$alphaMismatch=0;$outsideChanges=0;$originalEdgeChanges=0;$changed=0
for($y=0;$y -lt 48;$y++){for($x=0;$x -lt 48;$x++){
 $ca=$a.GetPixel($x,$y);$cb=$b.GetPixel($x,$y)
 if($ca.A -ne $cb.A){$alphaMismatch++}
 if($ca.ToArgb() -ne $cb.ToArgb()){
  $changed++
  if($ca.A -eq 0){$outsideChanges++}
  if($y -ge 39){$originalEdgeChanges++}
 }
}}
$v=@{size=@(48,48);alphaMismatch=$alphaMismatch;outsideChanges=$outsideChanges;originalEdgeChanges=$originalEdgeChanges;changedPixels=$changed}
$v | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $d 'pixel-verification.json') -Encoding utf8
if($alphaMismatch -or $outsideChanges -or $originalEdgeChanges){throw ($v|ConvertTo-Json)}
$p=[System.Drawing.Bitmap]::new(384,384)
$g=[System.Drawing.Graphics]::FromImage($p)
$g.Clear([System.Drawing.Color]::FromArgb(240,238,233))
$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
$g.DrawImage($b,[System.Drawing.Rectangle]::new(0,0,384,384),0,0,48,48,[System.Drawing.GraphicsUnit]::Pixel)
$p.Save((Join-Path $d 'wall-preview.png'),[System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose();$p.Dispose();$a.Dispose();$b.Dispose()
$v|ConvertTo-Json
