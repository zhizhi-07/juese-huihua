Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-beams-20261129'
$groups=@(
 @{name='横向支架 · 原画复原';layer='横梁';items=@(@('horizontal_43','原图双梁 · 43px'),@('horizontal_48','长双梁 · 48px无缝'),@('horizontal_32','中双梁 · 32px无缝'),@('horizontal_16','短双梁 · 16px无缝'),@('horizontal_main_16','粗主梁 · 16px拼接'),@('horizontal_thin_16','细横梁 · 16px拼接'))},
 @{name='竖向支架 · 原画复原';layer='立柱';items=@(@('vertical_original_88','原图转角柱 · 88px含底脚'),@('vertical_48','长立柱 · 48px无缝'),@('vertical_32','中立柱 · 32px无缝'),@('vertical_16','短立柱 · 16px无缝'),@('vertical_light_16','亮面顶柱 · 16px拼接'))}
)
$ref=[Drawing.Bitmap]::FromFile((Join-Path $d 'reference-native-sampled.png'))
$verified=@()
foreach($cfg in @(@('horizontal_43',104,53),@('vertical_original_88',96,20))){$b=[Drawing.Bitmap]::FromFile((Join-Path $d "out\sprites\$($cfg[0]).png"));$n=0;for($y=0;$y-lt$b.Height;$y++){for($x=0;$x-lt$b.Width;$x++){$c=$b.GetPixel($x,$y);if($c.A){if($c.Name -ne $ref.GetPixel($x+$cfg[1],$y+$cfg[2]).Name){throw "Reference mismatch $($cfg[0]) $x,$y"};$n++}}};$verified+="$($cfg[0]): $n nontransparent pixels equal sampled native reference";$b.Dispose()};$ref.Dispose()
foreach($group in $groups){$entries=@();$height=0;$width=0;foreach($item in $group.items){$b=[Drawing.Bitmap]::FromFile((Join-Path $d "out\sprites\$($item[0]).png"));$entries+=@{file=$item[0];name=$item[1];width=$b.Width;height=$b.Height;sourceY=$height};$height+=$b.Height;$width=[Math]::Max($width,$b.Width);$b.Dispose()};$atlas=New-Object Drawing.Bitmap $width,$height;$g=[Drawing.Graphics]::FromImage($atlas);$g.CompositingMode='SourceCopy';foreach($e in $entries){$b=[Drawing.Bitmap]::FromFile((Join-Path $d "out\sprites\$($e.file).png"));$g.DrawImageUnscaled($b,0,$e.sourceY);$b.Dispose()};$file=if($entries[0].file -like 'horizontal*'){'horizontal-atlas.png'}else{'vertical-atlas.png'};$atlas.Save((Join-Path $d $file));$g.Dispose();$atlas.Dispose();$group.Remove('items');$group.entries=$entries;$group.atlas=$file}
$groups|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $d 'manifest.json') -Encoding utf8
$verified|Set-Content -LiteralPath (Join-Path $d 'pixel-verification.txt') -Encoding utf8
$verified
