$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$d=$PSScriptRoot
$im=[System.Drawing.Bitmap]::new("$d/out/sprites/wall.png")
$edgeMismatch=0;$periodMismatch=0
for($y=11;$y -le 41;$y++){
 if($im.GetPixel(8,$y).ToArgb() -ne $im.GetPixel(39,$y).ToArgb()){$edgeMismatch++}
 for($x=8;$x -lt 24;$x++){if($im.GetPixel($x,$y).ToArgb() -ne $im.GetPixel(($x+16),$y).ToArgb()){$periodMismatch++}}
}
if($edgeMismatch -or $periodMismatch){throw "edge=$edgeMismatch period=$periodMismatch"}
$tile=$im.Clone([System.Drawing.Rectangle]::new(8,11,32,31),[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$tile.Save("$d/wall-tile-32x31.png",[System.Drawing.Imaging.ImageFormat]::Png)
$strip=[System.Drawing.Bitmap]::new(176,48)
$sg=[System.Drawing.Graphics]::FromImage($strip)
$sg.Clear([System.Drawing.Color]::Transparent)
for($i=0;$i -lt 5;$i++){$sg.DrawImageUnscaled($im,($i*32),0)}
$sg.Dispose()
$strip.Save("$d/five-tiles.png",[System.Drawing.Imaging.ImageFormat]::Png)
$preview=[System.Drawing.Bitmap]::new(1056,288)
$pg=[System.Drawing.Graphics]::FromImage($preview)
$pg.Clear([System.Drawing.Color]::FromArgb(240,238,233))
$pg.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$pg.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
$pg.DrawImage($strip,[System.Drawing.Rectangle]::new(0,0,1056,288),0,0,176,48,[System.Drawing.GraphicsUnit]::Pixel)
$preview.Save("$d/five-tiles-preview.png",[System.Drawing.Imaging.ImageFormat]::Png)
$pg.Dispose();$preview.Dispose();$strip.Dispose();$tile.Dispose();$im.Dispose()
@{edgeMismatch=$edgeMismatch;periodMismatch=$periodMismatch;repeatPeriod=16;tileStepX=32;renderedCopies=5;templateSize=@(48,48)}|ConvertTo-Json|Set-Content -LiteralPath "$d/tiling-verification.json" -Encoding utf8
Get-Content -LiteralPath "$d/tiling-verification.json"
