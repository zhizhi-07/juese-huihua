Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-structure-8x8-20261129';$out=Join-Path $d '交付'
$b=New-Object Drawing.Bitmap 1040,560;$g=[Drawing.Graphics]::FromImage($b);$g.Clear([Drawing.Color]::FromArgb(74,83,86));$g.InterpolationMode='NearestNeighbor';$g.PixelOffsetMode='Half'
$font=New-Object Drawing.Font 'Microsoft YaHei',12;$brush=[Drawing.Brushes]::White
$g.DrawString('完整结构图集 · 80×96 / 8×8切片',$font,$brush,18,15)
$g.DrawString('模板原位重画 · 80×96',$font,$brush,438,15)
$g.DrawString('踢脚线 · 32×32',$font,$brush,858,15)
foreach($item in @(@('Structure_8x8',20,50,400,480),@('Structure_template_redrawn',440,50,400,480),@('Skirting_8x8',860,50,160,160))){$im=[Drawing.Bitmap]::FromFile((Join-Path $out "$($item[0]).png"));$g.DrawImage($im,(New-Object Drawing.Rectangle $item[1],$item[2],$item[3],$item[4]));$im.Dispose()}
$g.DrawString('左右阶梯收口',$font,$brush,858,230)
$im=[Drawing.Bitmap]::FromFile((Join-Path $d 'endcaps-out\sprites\joint_reference_corrected.png'));$g.DrawImage($im,(New-Object Drawing.Rectangle 860,260,162,45));$im.Dispose()
$g.Dispose();$font.Dispose();$b.Save((Join-Path $d '完整交付预览.png'));$b.Dispose()
Compress-Archive -LiteralPath (Get-ChildItem -LiteralPath $out -File|Select-Object -ExpandProperty FullName) -DestinationPath (Join-Path $d '房屋结构-8x8-完整交付.zip') -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z=[IO.Compression.ZipFile]::OpenRead((Join-Path $d '房屋结构-8x8-完整交付.zip'));Write-Output "ZIP verified: $($z.Entries.Count) entries";$z.Entries|ForEach-Object{Write-Output "$($_.FullName) $($_.Length) bytes"};$z.Dispose()
