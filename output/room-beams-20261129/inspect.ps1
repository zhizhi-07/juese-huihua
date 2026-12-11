Add-Type -AssemblyName System.Drawing
$dir=Join-Path $PWD 'output\room-beams-20261129'
$b=[Drawing.Bitmap]::FromFile('C:\Users\Administrator\Desktop\Hana Caraka - Fantasy Interior [sample]\Structure\Structure.png')
$o=New-Object Drawing.Bitmap 640,768
$g=[Drawing.Graphics]::FromImage($o);$g.Clear([Drawing.Color]::FromArgb(255,90,100,100));$g.InterpolationMode='NearestNeighbor';$g.PixelOffsetMode='Half';$g.DrawImage($b,(New-Object Drawing.Rectangle 0,0,640,768));$o.Save((Join-Path $dir 'structure-8x.png'));$g.Dispose();$o.Dispose()
$colors=@{};for($y=0;$y-lt$b.Height;$y++){for($x=0;$x-lt$b.Width;$x++){$c=$b.GetPixel($x,$y);if($c.A){$colors[$c.Name]=1}}};Write-Output ($colors.Keys -join ', ')
$b.Dispose()
$r=[Drawing.Bitmap]::FromFile('C:\Users\Administrator\Desktop\生图模板\0+Y0gG (1).png');$n=New-Object Drawing.Bitmap 180,180;for($y=0;$y-lt180;$y++){for($x=0;$x-lt180;$x++){$n.SetPixel($x,$y,$r.GetPixel([Math]::Floor(($x+0.5)*640/180),[Math]::Floor(($y+0.5)*640/180)))}};$n.Save((Join-Path $dir 'reference-native-sampled.png'));$r.Dispose();$n.Dispose()
