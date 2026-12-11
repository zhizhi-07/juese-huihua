Add-Type -AssemblyName System.Drawing
$d=Join-Path $PWD 'output\room-structure-8x8-20261129'
$b=[Drawing.Bitmap]::FromFile((Join-Path $PWD 'output\room-beams-20261129\reference-native-sampled.png'))
$map=@{'ff2f3b3d'='k';'ffba9273'='l';'ff9e7565'='m';'ff5e4452'='d';'ff80575b'='s';'ff84685d'='j'}
$rows=@();for($y=0;$y-lt15;$y++){$r='';for($x=0;$x-lt54;$x++){if(($y-eq8-or$y-eq9)-and$x-ge6-and$x-le47){$r+='.'}else{$c=$b.GetPixel(98+$x,53+$y).Name;if(!$map.ContainsKey($c)){throw "Unexpected color at $x,$y $c"};$r+=$map[$c]}};$rows+=$r}
$b.Dispose();$data=$rows-join "`n";$json=ConvertTo-Json -InputObject $data -Compress
$js="pal({k:'#2f3b3d',l:'#ba9273',m:'#9e7565',d:'#5e4452',s:'#80575b',j:'#84685d'});`nsprite('joint_reference_corrected',{w:54,h:15},grid(0,0,$json));`nscene('joint_reference_proof',{w:58,h:19,bg:'#decdaa'},stamp('joint_reference_corrected',2,2));"
$js|Set-Content -LiteralPath (Join-Path $d 'endcaps.px.js') -Encoding utf8
