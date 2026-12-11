Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-beams-20261129'
$p=Get-Content -LiteralPath (Join-Path $d 'before.json') -Raw|ConvertFrom-Json
$raw=[Convert]::FromBase64String(($p.spriteSheets[1].imageDataURL -split ',')[1]);$stream=New-Object IO.MemoryStream(,$raw);$wall=[Drawing.Bitmap]::FromStream($stream)
function LoadSprite($name){[Drawing.Bitmap]::FromFile((Join-Path $d "out\sprites\$name.png"))}
$h=LoadSprite 'horizontal_43';$v=LoadSprite 'vertical_original_88';$post=LoadSprite 'vertical_light_16'
$b=New-Object Drawing.Bitmap 80,100;$g=[Drawing.Graphics]::FromImage($b);$g.Clear([Drawing.Color]::FromArgb(47,59,61));
for($y=35;$y-lt95;$y+=48){for($x=17;$x-lt65;$x+=48){$g.DrawImageUnscaled($wall,$x,$y)}}
$g.DrawImageUnscaled($h,17,35);$g.DrawImageUnscaled($v,9,2);for($y=34;$y-lt95;$y+=16){$g.DrawImageUnscaled($post,60,$y)};$g.Dispose();$b.Save((Join-Path $d 'join-demo-native.png'))
$up=New-Object Drawing.Bitmap 480,600;$g=[Drawing.Graphics]::FromImage($up);$g.InterpolationMode='NearestNeighbor';$g.PixelOffsetMode='Half';$g.DrawImage($b,(New-Object Drawing.Rectangle 0,0,480,600));$up.Save((Join-Path $d 'join-demo-6x.png'));$g.Dispose();$up.Dispose();$b.Dispose();$h.Dispose();$v.Dispose();$post.Dispose();$wall.Dispose();$stream.Dispose()
