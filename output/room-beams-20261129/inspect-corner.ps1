Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-beams-20261129'
$b=[Drawing.Bitmap]::FromFile((Join-Path $d 'reference-native-sampled.png'))
$o=New-Object Drawing.Bitmap 896,800;$g=[Drawing.Graphics]::FromImage($o);$g.Clear([Drawing.Color]::FromArgb(47,59,61));$g.InterpolationMode='NearestNeighbor';$g.PixelOffsetMode='Half';$g.DrawImage($b,(New-Object Drawing.Rectangle 0,0,896,800),(New-Object Drawing.Rectangle 94,48,56,50),[Drawing.GraphicsUnit]::Pixel);$o.Save((Join-Path $d 'reference-corner-16x.png'));$g.Dispose();$o.Dispose()
$map=@{'ff2f3b3d'='K';'ffba9273'='L';'ff9e7565'='M';'ff5e4452'='D';'ff80575b'='S';'ffac836c'='A';'ffdbcca6'='W';'ffdbcca4'='w'}
for($y=49;$y-lt108;$y++){ $line=''; for($x=94;$x-lt108;$x++){ $c=$b.GetPixel($x,$y).Name; $line+= if($map.ContainsKey($c)){$map[$c]}else{'?'} };Write-Output "$y $line" }
Write-Output 'HORIZONTAL X120'; for($y=49;$y-lt70;$y++){Write-Output "$y $($b.GetPixel(120,$y).Name)"}
$b.Dispose()
