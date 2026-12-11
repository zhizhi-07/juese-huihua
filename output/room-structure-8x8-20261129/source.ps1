Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-structure-8x8-20261129'
$f='C:\Users\Administrator\Desktop\Hana Caraka - Fantasy Interior [sample]\Structure\Structure.png'
$b=[Drawing.Bitmap]::FromFile($f);$rows=@();for($y=0;$y-lt$b.Height;$y++){$row=@();for($x=0;$x-lt$b.Width;$x++){$row+=$b.GetPixel($x,$y).Name};$rows+=,($row)};$b.Dispose();ConvertTo-Json -InputObject $rows -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d 'source-pixels.json') -Encoding utf8
Get-FileHash -LiteralPath $f -Algorithm SHA256|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $d 'source-sha256.json') -Encoding utf8
