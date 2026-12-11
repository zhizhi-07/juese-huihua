$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\sync-user-frame-20261129'
$wood=[Drawing.Bitmap]::FromFile((Join-Path $d 'UserWood.png'))
$wall=[Drawing.Bitmap]::FromFile((Join-Path $d 'UserWall.png'))
foreach($pair in @(@('wood',$wood),@('wall',$wall))){
 $rows=@();for($y=0;$y-lt180;$y++){$r=@();for($x=0;$x-lt180;$x++){$c=$pair[1].GetPixel($x,$y);$r+=if($c.A){$c.Name}else{'.'}};$rows+=,($r)}
 $rows|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d "$($pair[0])-pixels.json") -Encoding utf8
}
function CopyPart($dst,$source,$sx,$sy,$w,$h,$dx,$dy){
 $part=$source.Clone((New-Object Drawing.Rectangle $sx,$sy,$w,$h),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $g=[Drawing.Graphics]::FromImage($dst);$g.CompositingMode='SourceCopy';$g.DrawImageUnscaled($part,$dx,$dy);$g.Dispose();$part.Dispose()
 for($y=0;$y-lt$h;$y++){for($x=0;$x-lt$w;$x++){if($dst.GetPixel($dx+$x,$dy+$y).ToArgb()-ne$source.GetPixel($sx+$x,$sy+$y).ToArgb()){throw 'Crop copy changed pixels'}}}
}
$template=[Drawing.Bitmap]::FromFile((Join-Path $d 'before-sheet-3.png'))
for($y=48;$y-lt96;$y++){for($x=48;$x-lt80;$x++){if($template.GetPixel($x,$y).A){throw 'Target template region is not empty; stop'}}}
$parts=@(
 @('内转角向上接柱',96,80,16,16,48,48),
 @('用户手改内角与踢脚线',96,96,16,16,48,64),
 @('简单踢脚线长横段',112,99,16,8,64,48),
 @('简单踢脚线短横段',112,99,8,8,64,56),
 @('暗柱8px续接',96,88,8,8,72,56),
 @('右侧亮柱向上续接',136,80,16,16,64,64),
 @('右端踢脚线与柱收口',136,96,16,16,64,80),
 @('匹配转角相位横向续接',112,96,16,16,48,80)
)
foreach($p in $parts){CopyPart $template $wood $p[1] $p[2] $p[3] $p[4] $p[5] $p[6]}
$old=[Drawing.Bitmap]::FromFile((Join-Path $d 'before-sheet-3.png'))
for($y=0;$y-lt96;$y++){for($x=0;$x-lt80;$x++){if($x-ge48-and$y-ge48){continue};if($template.GetPixel($x,$y).ToArgb()-ne$old.GetPixel($x,$y).ToArgb()){throw 'Existing template pixels changed'}}};$old.Dispose()
$template.Save((Join-Path $d 'HouseStructure.png'))
$master=[Drawing.Bitmap]::FromFile((Join-Path $d 'before-sheet-2.png'))
CopyPart $master $template 48 48 32 32 0 64
CopyPart $master $wood 112 99 16 8 64 64
CopyPart $master $wood 96 88 16 8 64 72
$master.Save((Join-Path $d 'HouseStructure_Complete.png'));$master.Dispose()
$skirting=$template.Clone((New-Object Drawing.Rectangle 48,48,32,48),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$skirting.Save((Join-Path $d 'Skirting_FromUser.png'));$skirting.Dispose()
$manifest=@();foreach($p in $parts){$manifest+=@{name=$p[0];source=@($p[1],$p[2],$p[3],$p[4]);destination=@($p[5],$p[6]);atlasCell=@(($p[5]/8),($p[6]/8));sizeCells=@(($p[3]/8),($p[4]/8))}}
$manifest|ConvertTo-Json -Depth 5|Set-Content -LiteralPath (Join-Path $d 'house-parts.json') -Encoding utf8
$template.Dispose();$wood.Dispose();$wall.Dispose()
Write-Output 'PASS user crops copied 1:1 into 80x96 house structure; original template outside blank region unchanged; 8px aligned.'
