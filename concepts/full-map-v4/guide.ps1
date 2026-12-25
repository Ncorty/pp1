Add-Type -AssemblyName System.Drawing
$i=[Drawing.Bitmap]::new(1536,1024)
$g=[Drawing.Graphics]::FromImage($i)
$g.SmoothingMode="AntiAlias"
function brush($c){[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($c))}
function spot($x,$y,$w,$h,$c){$g.FillEllipse((brush $c),($x-$w/2),($y-$h/2),$w,$h)}
function block($x,$y,$w,$h,$c){$g.FillRectangle((brush $c),($x-$w/2),($y-$h/2),$w,$h)}
$g.Clear([Drawing.ColorTranslator]::FromHtml('#21444a'))
block 768 512 1250 890 '#9aaf5b'
spot 768 512 1230 963 '#b9c168'
foreach($x in 372,768,1164){block $x 512 74 704 '#e5c777'}
foreach($y in 128,896){spot 768 $y 870 90 '#dfc57f'}
block 768 512 1536 102 '#246788'
block 768 512 1536 83 '#139899'
foreach($x in 372,1164){block $x 512 89 152 '#795043';foreach($j in -6..6){block $x (512+11*$j) 76 9 '#cc9656'}}
spot 768 512 150 151 '#65615c'
spot 768 512 133 145 '#e6d3ac'
spot 768 512 92 88 '#b6a48b'
spot 768 512 75 71 '#e6d3ac'
foreach($y in 128,896){$c=if($y -eq 128){'#ab3230'}else{'#1c468e'};spot 768 $y 141 116 '#8a6f53';block 768 $y 102 73 '#faf0cd';block 768 ($y-17) 124 48 $c;block 768 ($y-46) 72 26 $c;block 768 ($y+20) 32 33 '#332931'}
foreach($p in @(@(306,800),@(306,608),@(900,704),@(636,320),@(1230,416),@(1230,224))){$x,$y=$p;spot $x $y 119 92 '#264835';spot ($x+18) ($y-15) 79 74 '#d94a26';spot ($x-20) ($y-8) 74 77 '#ef702b'}
foreach($p in @(@(636,704),@(966,608),@(570,416),@(900,320))){$x,$y=$p;block $x $y 106 54 '#695543';block $x ($y-18) 106 39 '#aca38e';block ($x-28) ($y-23) 39 61 '#c9baa1'}
$i.Save("$pwd/layout.png");$g.Dispose();$i.Dispose()
