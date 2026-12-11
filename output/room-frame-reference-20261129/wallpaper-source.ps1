Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-frame-reference-20261129';$p=Get-Content -LiteralPath (Join-Path $d 'before.json') -Raw|ConvertFrom-Json
$l=$p.layers|Where-Object{$_.sheetIndex-eq1-and$_.name-eq'墙纸 · 奶油竖纹'}
if(!$l){throw 'Current wallpaper layer missing'}
$raw=[Convert]::FromBase64String(($l.frameData.'1_0_0'.dataURL-split',')[1]);$s=New-Object IO.MemoryStream(,$raw);$b=[Drawing.Bitmap]::FromStream($s)
$body=$b.Clone((New-Object Drawing.Rectangle 8,11,32,28),[Drawing.Imaging.PixelFormat]::Format32bppArgb);$body.Save((Join-Path $d 'wallpaper-body-from-project.png'))
$rows=@();for($y=0;$y-lt28;$y++){$row=@();for($x=0;$x-lt32;$x++){$c=$body.GetPixel($x,$y);if($c.A-ne255){throw 'Wallpaper body not fully opaque'};$row+=$c.Name};$rows+=,($row)}
$rows|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d 'wallpaper-pixels.json') -Encoding utf8
$body.Dispose();$b.Dispose();$s.Dispose()
