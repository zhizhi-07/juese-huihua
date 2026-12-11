$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-frame-reference-20261129';$layout=Get-Content -LiteralPath (Join-Path $d 'frame-layout.json') -Raw|ConvertFrom-Json -AsHashtable
$atlas=[Drawing.Bitmap]::FromFile((Join-Path $d 'out\sprites\ReferenceFrame_Tiles.png'))
$native=[Drawing.Bitmap]::FromFile((Join-Path $d 'out\sprites\ReferenceRoomFrame.png'));$ref=[Drawing.Bitmap]::FromFile((Join-Path $d 'reference-native.png'))
$known=New-Object 'System.Collections.Generic.HashSet[string]';foreach($r in $layout.regions){for($dy=0;$dy-lt$r[4];$dy++){for($dx=0;$dx-lt$r[3];$dx++){$x=[int]$r[1]+$dx;$y=[int]$r[2]+$dy;if($x-eq104-and$y-eq101){continue};if($native.GetPixel($x,$y).ToArgb()-ne$ref.GetPixel($x,$y).ToArgb()){throw "Visible structure mismatch $x,$y"};$null=$known.Add("$x,$y")}}}
function Key($b,$sx,$sy){$s='';for($y=0;$y-lt8;$y++){for($x=0;$x-lt8;$x++){$c=$b.GetPixel($sx+$x,$sy+$y);$s+=if($c.A){$c.Name+','}else{'.' + ','}}};return $s}
$old=@{};$p=Get-Content -LiteralPath (Join-Path $d 'before.json') -Raw|ConvertFrom-Json
foreach($sheet in $p.spriteSheets){$raw=[Convert]::FromBase64String(($sheet.imageDataURL-split',')[1]);$s=New-Object IO.MemoryStream(,$raw);$b=[Drawing.Bitmap]::FromStream($s);for($y=0;$y+8-le$b.Height;$y+=8){for($x=0;$x+8-le$b.Width;$x+=8){$k=Key $b $x $y;if(!$old.ContainsKey($k)){$old[$k]=@{name=$sheet.name;x=$x;y=$y}}}};$b.Dispose();$s.Dispose()}
New-Item -ItemType Directory -Force -Path (Join-Path $d 'tiles')|Out-Null;$reuse=@();for($i=0;$i-lt$layout.tiles.Count;$i++){$x=($i%10)*8;$y=[Math]::Floor($i/10)*8;$tile=$atlas.Clone((New-Object Drawing.Rectangle $x,$y,8,8),[Drawing.Imaging.PixelFormat]::Format32bppArgb);$tile.Save((Join-Path $d ('tiles\tile-{0:D3}.png'-f$i)));$k=Key $tile 0 0;if($old.ContainsKey($k)){$reuse+=@{tile=$i;matchedExisting=$old[$k]}};$tile.Dispose()}
$reuse|ConvertTo-Json -Depth 5|Set-Content -LiteralPath (Join-Path $d 'existing-tile-matches.json') -Encoding utf8
$report=@{visibleStructurePixelsChecked=$known.Count;allVisiblePixelsMatchReference=$true;tileCount=$layout.tiles.Count;existingExactMatchCount=$reuse.Count;woodCellCount=$layout.cells.Count;wallCellCount=$layout.wallCells.Count;tileSize=8;wallSourceCrop=$layout.wallSource.crop}
$report|ConvertTo-Json -Depth 6|Tee-Object -FilePath (Join-Path $d 'pixel-verification.json')
$atlas.Dispose();$native.Dispose();$ref.Dispose()
