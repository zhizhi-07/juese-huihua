Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-frame-reference-20261129';$f='C:\Users\ADMINI~1\AppData\Local\Temp\codex-clipboard-e8249028-fc65-4579-be7d-3192a138951c.png'
$r=[Drawing.Bitmap]::FromFile($f);$n=New-Object Drawing.Bitmap 180,180;$rows=@();for($y=0;$y-lt180;$y++){$row=@();for($x=0;$x-lt180;$x++){$c=$r.GetPixel([Math]::Floor(($x+0.5)*640/180),[Math]::Floor(($y+0.5)*640/180));$n.SetPixel($x,$y,$c);$row+=$c.Name};$rows+=,($row)};$r.Dispose();$n.Save((Join-Path $d 'reference-native.png'));$rows|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d 'reference-pixels.json') -Encoding utf8
Get-FileHash -LiteralPath $f -Algorithm SHA256|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $d 'reference-sha256.json') -Encoding utf8
$map=@{'ff2f3b3d'='K';'ffba9273'='L';'ff9e7565'='M';'ff5e4452'='D';'ff80575b'='S';'ff84685d'='J';'ffdecdaa'='w';'ffccaf8f'='b';'ffc19a7a'='f'}
function ShowBlock($x0,$x1,$y0,$y1){Write-Output "BLOCK $x0..$x1 y$y0..$y1";for($y=$y0;$y-le$y1;$y++){$s='';for($x=$x0;$x-le$x1;$x++){$v=$n.GetPixel($x,$y).Name;$s+=if($map.ContainsKey($v)){$map[$v]}else{'?'}};Write-Output "$y $s"}}
ShowBlock 28 36 18 145
ShowBlock 94 106 130 161
ShowBlock 58 68 134 161
ShowBlock 104 151 135 145
ShowBlock 33 41 52 82
$n.Dispose()
