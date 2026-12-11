$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\house-sheet-only-proof-20261129'
$atlas=[Drawing.Bitmap]::FromFile((Join-Path $d 'HouseStructure.png'));$wood=[Drawing.Bitmap]::FromFile((Join-Path $d 'UserWood.png'))
function Key($b,$sx,$sy){$s='';for($y=0;$y-lt8;$y++){for($x=0;$x-lt8;$x++){$c=if($sx+$x-lt$b.Width-and$sy+$y-lt$b.Height){$b.GetPixel($sx+$x,$sy+$y)}else{[Drawing.Color]::Transparent};$s+=if($c.A){$c.Name+','}else{'.' + ','}}};return $s}
$lookup=@{};$empty=@();for($y=0;$y-lt12;$y++){for($x=0;$x-lt10;$x++){$k=Key $atlas ($x*8) ($y*8);if($k-replace'[.,]',''){$lookup[$k]=@{x=$x;y=$y}}else{$empty+=@{x=$x;y=$y}}}}
$matches=@();$missing=@{};for($y=0;$y-lt23;$y++){for($x=0;$x-lt23;$x++){$k=Key $wood ($x*8) ($y*8);if(!($k-replace'[.,]','')){continue};if($lookup.ContainsKey($k)){$matches+=@{x=$x;y=$y;atlas=$lookup[$k]}}else{if(!$missing.ContainsKey($k)){$missing[$k]=@{x=$x;y=$y;uses=0}};$missing[$k].uses++}}}
$report=@{matchedCellCount=$matches.Count;missingUniqueCount=$missing.Count;missingCellCount=(($missing.Values|Measure-Object -Property uses -Sum).Sum);emptyAtlasCells=$empty.Count;missing=$missing.Values;matches=$matches;emptyCells=$empty}
$report|ConvertTo-Json -Depth 7|Set-Content -LiteralPath (Join-Path $d 'coverage-before.json') -Encoding utf8
Write-Output "Matched $($matches.Count) cells; missing $($missing.Count) unique shapes / $($report.missingCellCount) placements; empty atlas slots $($empty.Count)."
$atlas.Dispose();$wood.Dispose()
