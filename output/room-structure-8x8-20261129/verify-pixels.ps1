Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-structure-8x8-20261129';$b=[Drawing.Bitmap]::FromFile((Join-Path $d 'out\sprites\Structure_8x8.png'))
if($b.Width-ne80-or$b.Height-ne96){throw 'Atlas dimensions'}
$checks=0
for($a=0;$a-lt16;$a++){for($c=0;$c-lt16;$c++){
 $ax=($a%4)*16;$ay=[Math]::Floor($a/4)*16;$cx=($c%4)*16;$cy=[Math]::Floor($c/4)*16
 if(($a-band2)-and($c-band8)){for($i=0;$i-lt16;$i++){if($b.GetPixel($ax+15,$ay+$i).ToArgb()-ne$b.GetPixel($cx,$cy+$i).ToArgb()){throw "Horizontal seam $a / $c"}};$checks++}
 if(($a-band4)-and($c-band1)){for($i=0;$i-lt16;$i++){if($b.GetPixel($ax+$i,$ay+15).ToArgb()-ne$b.GetPixel($cx+$i,$cy).ToArgb()){throw "Vertical seam $a / $c"}};$checks++}
}}
for($a=0;$a-lt16;$a++){for($c=0;$c-lt16;$c++){
 $ax=($a%4)*8;$ay=64+[Math]::Floor($a/4)*8;$cx=($c%4)*8;$cy=64+[Math]::Floor($c/4)*8
 if(($a-band2)-and($c-band8)){for($i=0;$i-lt8;$i++){if($b.GetPixel($ax+7,$ay+$i).ToArgb()-ne$b.GetPixel($cx,$cy+$i).ToArgb()){throw "Skirting horizontal seam $a / $c"}};$checks++}
 if(($a-band4)-and($c-band1)){for($i=0;$i-lt8;$i++){if($b.GetPixel($ax+$i,$ay+7).ToArgb()-ne$b.GetPixel($cx+$i,$cy).ToArgb()){throw "Skirting vertical seam $a / $c"}};$checks++}
}}
$ref=[Drawing.Bitmap]::FromFile((Join-Path $d 'endcaps-out\sprites\joint_reference_corrected.png'))
for($y=0;$y-lt15;$y++){for($x=0;$x-lt16;$x++){$rx=if($x-lt8){$x}else{$x+38};if($b.GetPixel(64+$x,80+$y).ToArgb()-ne$ref.GetPixel($rx,$y).ToArgb()){throw "Endcap mismatch $x,$y"}}};$ref.Dispose()
$occupied=0;for($ty=0;$ty-lt12;$ty++){for($tx=0;$tx-lt10;$tx++){$has=$false;for($y=0;$y-lt8;$y++){for($x=0;$x-lt8;$x++){$alpha=$b.GetPixel($tx*8+$x,$ty*8+$y).A;if($alpha-ne0-and$alpha-ne255){throw 'Non-pixel alpha'};if($alpha){$has=$true}}};if($has){$occupied++}}};$b.Dispose()
"PASS: 80x96 = 10x12 cells of 8x8, no margins or separation, $occupied nonempty cells; $checks matching-connection edge tests; alpha only 0/255."|Tee-Object -FilePath (Join-Path $d 'seam-verification.txt')
