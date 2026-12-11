$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\house-sheet-only-proof-20261129'
$report=Get-Content -LiteralPath (Join-Path $d 'coverage-before.json') -Raw|ConvertFrom-Json
$atlas=[Drawing.Bitmap]::FromFile((Join-Path $d 'HouseStructure.png'));$wood=[Drawing.Bitmap]::FromFile((Join-Path $d 'UserWood.png'))
function Protected($x,$y){
 foreach($r in @(@(8,6,32,38),@(50,2,28,29),@(48,48,32,48))){if($x*8-lt$r[0]+$r[2]-and$x*8+8-gt$r[0]-and$y*8-lt$r[1]+$r[3]-and$y*8+8-gt$r[1]){return $true}}
 return $false
}
$slots=@($report.emptyCells|Where-Object{!(Protected $_.x $_.y)}|Sort-Object y,x)
$missing=@($report.missing|Sort-Object y,x)
if($slots.Count-lt$missing.Count){throw "Not enough external blank cells: $($slots.Count) / $($missing.Count)"}
$added=@();for($i=0;$i-lt$missing.Count;$i++){
 $m=$missing[$i];$s=$slots[$i];$crop=$wood.Clone((New-Object Drawing.Rectangle ($m.x*8),($m.y*8),8,8),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $g=[Drawing.Graphics]::FromImage($atlas);$g.CompositingMode='SourceCopy';$g.DrawImageUnscaled($crop,($s.x*8),($s.y*8));$g.Dispose();$crop.Dispose()
 $added+=@{atlasX=$s.x;atlasY=$s.y;sourceX=$m.x;sourceY=$m.y;uses=$m.uses}
}
$old=[Drawing.Bitmap]::FromFile((Join-Path $d 'HouseStructure.png'))
for($y=0;$y-lt96;$y++){for($x=0;$x-lt80;$x++){if($old.GetPixel($x,$y).A-ne0-and$atlas.GetPixel($x,$y).ToArgb()-ne$old.GetPixel($x,$y).ToArgb()){throw 'Original artwork overwritten'};if((Protected ([Math]::Floor($x/8)) ([Math]::Floor($y/8)))-and$atlas.GetPixel($x,$y).ToArgb()-ne$old.GetPixel($x,$y).ToArgb()){throw 'Original part including transparent holes changed'}}}
$atlas.Save((Join-Path $d 'HouseStructure_CompleteProof.png'))
$added|ConvertTo-Json -Depth 5|Set-Content -LiteralPath (Join-Path $d 'added-cells.json') -Encoding utf8
foreach($pair in @(@('atlas',$atlas),@('wood',$wood))){$rows=@();for($y=0;$y-lt$pair[1].Height;$y++){$row=@();for($x=0;$x-lt$pair[1].Width;$x++){$c=$pair[1].GetPixel($x,$y);$row+=if($c.A){$c.Name}else{'.'}};$rows+=,($row)};$rows|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d "$($pair[0])-pixels.json") -Encoding utf8}
$wall=[Drawing.Bitmap]::FromFile((Join-Path $d 'UserWall.png'));$rows=@();for($y=0;$y-lt180;$y++){$row=@();for($x=0;$x-lt180;$x++){$c=$wall.GetPixel($x,$y);$row+=if($c.A){$c.Name}else{'.'}};$rows+=,($row)};$rows|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath (Join-Path $d 'wall-pixels.json') -Encoding utf8
$wall.Dispose();$old.Dispose();$atlas.Dispose();$wood.Dispose()
Write-Output "PASS: $($added.Count) missing types copied into external blank slots, original parts and internal holes unchanged."
