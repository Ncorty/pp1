const fs=require('fs'),{Resvg}=require('@resvg/resvg-js')
for(let lower of [false,true])for(let B of [false,true]){
let seed=123,rand=()=> (seed=seed*16807%2147483647)/2147483647, dark='#101122',white='#fff4d7',ink=B?dark:white,field=B?'#ffba67':'#234358',sea=B?'#ef4123':'#0a142d',hot=B?'#ec341b':'#ff553d',mana=B?'#3826df':'#71ffdf',soft=B?'#da813d':'#376077',rim=B?'#ffde98':'#459598'
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="880" viewBox="0 0 1440 880"><defs><pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="'+dark+'"/></pattern><radialGradient id="glow"><stop stop-color="#28f9de" stop-opacity=".85"/><stop offset="1" stop-color="#00ffca" stop-opacity="0"/></radialGradient><clipPath id="card"><rect width="242" height="344" rx="5"/></clipPath></defs>'
let add=x=>s+=x,g=(x,y,t='',op=1)=>add(`<g transform="translate(${x} ${y}) ${t}" opacity="${op}">`),end=()=>add('</g>'),p=(d,c,l='none',w=1,a='')=>add(`<path d="${d}" fill="${c}" stroke="${l}" stroke-width="${w}" ${a}/>`),box=(x,y,w,h,c)=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`),o=(x,y,r,c,l='none',w=1)=>add(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${l}" stroke-width="${w}"/>`),txt=(x,y,v,size,c=ink,a='start',f='Arial',weight=700,ls=0)=>add(`<text x="${x}" y="${y}" fill="${c}" font-family="${f}" font-weight="${weight}" font-size="${size}" text-anchor="${a}" letter-spacing="${ls}">${v}</text>`),line=(d,c,w=1,a='')=>p(d,'none',c,w,a),hex='M0 -76L66 -38V38L0 76L-66 38V-38Z'
box(0,0,1440,880,sea)
function fan(x,y,r,n,c,k=1){
g(x,y,'scale('+r/100+')')
for(let i=0;i<n;i++){g(0,0,'rotate('+360*i/n+')');p('M0 0L-3 -'+(B?100:75+rand()*39)+'L'+k*6+' -60Z',c);end()}end()}
if(B){fan(537,360,950,136,'#ba2c24',.17)}
else for(let i=0;i<38;i++){let x=rand()*1200,y=rand()*760;g(x,y,'scale('+(.4+rand())+')');line('M-65 0q25 -9 47 0t68 -2M-22 8q18 5 54 0','#214566',2);end()}
let coast=B?'M-50 150H300L360 210H510L650 70H940L990 120V216H1240V600H1010L891 719H770L674 623H490L359 754H93V606H-60Z':'M-50 123Q117 66 302 186T580 138Q748 -28 899 78L934 142Q923 261 1170 177L1210 558Q973 490 932 610T660 638Q596 562 420 669T-50 590Z'
for(let j=6;j>=0;j--){g(0,0,'translate(540 380) scale('+(1+j*.024)+') translate(-540 -380)');p(coast,j?'none':field,j==1?dark:rim,j==1?12:1.6);end()}
if(B){
g(540,374)
for(let r=295;r>100;r-=13)o(0,0,r,'none','#eb9140',2)
for(let n=0;n<40;n++){g(0,0,'rotate('+n*9+')');p('M-2 -294L-1 -186H1L2 -294Z','#e89242');end()}
for(let angle of [0,180]){g(0,0,'rotate('+angle+')')
p('M-270 -60L-151 -171H151L270 -60L165 -60L119 -92H-119L-165 -60Z',field)
for(let i=0;i<10;i++){g(0,-201-i*8);box(-70,0,140,3,'#b65528');box(-70,3,140,4,'#ffde98');end()}
end()}end()
}else{
for(let [x,y] of [[144,374],[672,374],[1068,374],[540,374]]){
g(x,y,'scale(1 .79)',.38);for(let n=0;n<8;n++){let r=70+n*n*2;line('M-'+r+' 0a'+r+' '+r+' 0 0 0 '+2*r+' 0',rim,1.3,'stroke-dasharray="48 12 70 30"')}end()}
}
for(let i=0;i<2000;i++){let x=rand()*1130,y=rand()*745;g(x,y,'',rand()*.32);line('M0 0l'+(1+rand()*9)+' '+(B?0:-2),rand()>.5?white:dark,1.3);end()}
function grove(x,y,r){
g(x,y,'scale('+r+')')
if(B){
for(let i=-2;i<3;i++){g(i*37,i%2*32,'skewY(-26)');box(-17,-98,34,170,dark);box(-16,-98,11,166,'#972029');box(-15,-98,28,15,hot);box(-16,43,33,4,hot);end()}
}
else{for(let j=0;j<20;j++){g(rand()*130-65,rand()*75-38,'rotate('+rand()*360+')');for(let i=0;i<11;i++){g(0,0,'rotate('+i*33+') scale('+(.5+rand()*.67)+')');p('M0 0Q-26 -45 8 -93Q1 -53 14 -37Q18 -13 0 0',['#09192c','#0c263a','#103647','#106060'][Math.floor(rand()*4)]);p('M0 0Q-9 -46 7 -85L0 -31Z','#36888a');end()}end()}
for(let i=0;i<7;i++){let a=rand()*132-66,b=rand()*90-45;fan(a,b,13+rand()*19,11,hot);o(a,b,4,'#ffb438')}}
end()}
for(let a of [[46,96,1.25],[264,109,.9],[439,70,.79],[933,76,1.2],[1076,152,.72],[830,686,1.17],[985,638,.8],[1092,687,.96],[62,697,1.6],[493,755,1.3],[616,742,.85]])grove(...a)
function rock(x,y,r,rot){
if(B){g(x,y,'scale('+r+')')
p('M-64 23L-54 -38L-22 -62L66 -19L66 30L23 62Z',dark)
for(let n=0;n<3;n++){g(-42+n*29,n*14-22)
p('M-16 -23L6 -34L34 -19V35L13 48L-16 32Z','#ab3024')
p('M-16 -23L6 -34L34 -19L13 -6Z',hot)
p('M13 -6L34 -19V35L13 48Z',dark)
line('M-10 -12L-9 24M-3 -8V28M5 -4V32',dark,2);end()}end();return}
g(x,y,'rotate('+rot+') scale('+r+')')
p('M-64 -21L-34 -58L28 -55L57 -38L70 27L27 64L-49 57L-69 27Z',dark)
p('M-64 -21L-28 -65L35 -57L57 -38L42 26L-8 40L-53 20Z',B?'#a32a20':'#30667a')
p('M-64 -21L-28 -65L35 -57L-7 -38L-53 20Z',B?hot:'#67acab')
p('M-7 -38L35 -57L57 -38L42 26L22 -18Z','url(#dots)')
line('M-27 -45L-40 -8L-11 0L-19 37M-11 0L15 -12L46 4',dark,4)
end()}
for(let a of [[276,374,.86,23],[804,374,.9,-45],[540,374,.94,7],[738,146,.8,17],[342,602,.95,35],[936,374,.45,45]]){if(a[0]!=936)rock(...a)}
for(let j=-2;j<=2;j++)for(let i=-3;i<=4;i++){
let x=540+i*132+Math.abs(j%2)*66,y=374+j*114
if(x>1110||Math.abs(j)==2&&(x<535&&j<0||x>673&&j>0)||[[276,374],[804,374],[540,374],[342,602]].some(([a,b])=>x==a&&y==b))continue
g(x,y,'',.34);for(let n=0;n<6;n++){g(0,0,'rotate('+n*60+')');line('M-11 -70L0 -76L11 -70',ink,1.5);end()}end()}
function base(x,y,c){
g(x,y);o(0,0,59,dark);o(0,0,50,'none',c,2);fan(0,0,44,16,c);p('M-26 26V-29L-15 -16L0 -46L15 -16L26 -29V26Z',c);p('M-9 26V0L0 -16L9 0V26Z',dark);box(-27,50,54,24,dark);txt(0,68,'120',17,white,'middle');end()}
base(144,374,white);base(1068,374,hot)
for(let [x,y] of [[408,374],[474,260],[606,260],[672,374],[474,488],[606,488]]){
g(x,y,'',y>400?.38:.93);p(hex,'none',ink,1.7);end()}
let top='M408 374L474 260H606L672 374',alt='M408 374L474 488H606L672 374'
if(lower)[alt,top]=[top,alt];line(alt,ink,4,'stroke-dasharray="9 10"')
line(top,B?white:dark,12);line(top,B?dark:mana,6)
for(let x of [474,606]){o(x,lower?488:260,11,dark);o(x,lower?488:260,6,white)}
p(lower?'M533 475L553 488L533 501Z':'M533 247L553 260L533 273Z',ink)
function num(x,y,n){o(x,y,18,ink);txt(x,y+7,n,20,B?white:dark,'middle')}
num(606,lower?488:260,1);num(719,lower?418:330,2)
g(672,374)
if(!B)o(0,0,115,'url(#glow)')
else fan(0,0,62,38,mana,.23)
o(0,0,42,'none',mana,3)
p('M0 -56L28 -12L0 38L-28 -12Z',mana,dark,3);p('M0 -56V38L-28 -12Z',white);p('M0 -56L12 -12L0 38Z',B?dark:'#139ab5');p('M-20 -13L0 -26L19 -13L0 0Z',dark);o(0,-13,6,white);end()

function warrior(x,y,sc){
g(x,y,'scale('+sc+')')
if(B){
p('M-6 -22L-80 28L-20 21L-48 59L20 12Z',hot,dark,3)
for(let i=0;i<7;i++)line('M-8 -15L'+(-65+6*i)+' '+(22-i),dark,2)
p('M-21 -12L4 -30L26 -4L7 36L-10 38Z',white)
p('M-12 -17L-8 -41L19 -46L25 -19L6 -5Z',hot)
p('M-12 -34L14 -29L26 -37L7 -15Z',dark)
p('M-12 -36L-42 -61L9 -46Z',white)
line('M-26 42L64 -48',dark,8);line('M-26 42L64 -48',white,3)
p('M37 -32L70 -56L51 -22Z',dark);end();return}
p('M-16 0Q-30 4 -65 45L-43 38L-55 61L-8 39L-14 66L19 32L6 -6Z',dark)
p('M-16 0L-63 45L-35 33L-51 56L-17 35L8 -3Z',hot)
p('M-15 4L-43 30L-25 23Z',white)
p('M-12 5L-20 38L-6 34L2 17L15 34L27 32L15 -1Z',dark)
p('M-23 -4L-10 -18L14 -19L33 1L12 0L6 18L-3 15L-11 0Z',white,dark,2)
p('M-19 -6L-8 -15L-4 5L-9 -2Z',B?hot:'#409daa')
p('M-12 -14L-11 -33L6 -45L21 -32L17 -10L8 -1Z',dark,white,2)
p('M-10 -32L5 -42L17 -33L7 -27L11 -5L-4 -14Z',white)
p('M-10 -28L8 -24L18 -28L8 -17Z',dark)
p('M-7 -32Q-40 -37 -46 -12Q-44 -52 -13 -50L4 -39Z',hot)
line('M-10 42L53 -53',dark,7);line('M-10 42L53 -53',white,3)
p('M41 -41L64 -70L55 -37L44 -31Z',white,dark,2);o(21,-4,6,dark)
end()}
o(408,374,47,dark);o(408,374,45,'none',white,3);warrior(408,370,.89)
box(379,436,58,5,ink)
box(0,0,356,62,dark);txt(26,39,'03    /    СКРЫТЫЙ ПЛАН',17,white,'start','Arial',700,2)
g(1161,86);add('<g clip-path="url(#card)">')
box(0,0,242,344,B?white:'#11263c')
if(B){o(121,132,110,hot);fan(121,132,107,48,dark,.24);o(121,132,74,hot)}
else{ o(107,128,165,'url(#glow)');o(121,120,93,'none',mana,2);for(let i=0;i<80;i++)o(rand()*240,rand()*250,rand()*1.7,white)}
p('M-35 317L12 214L84 161L160 155L258 241V360Z',dark)
p('M-30 247L91 151L119 186L56 330H0Z',hot)
if(B){for(let i=0;i<14;i++)line('M104 170L'+(-180+i*19)+' 311',dark,3)}
else{for(let i=0;i<7;i++)p('M96 165Q'+(i*14)+' 181 -25 '+(201+i*15)+'L-25 '+(214+i*15)+'Z',i%2?dark:'#ff8943')}
p('M72 138L73 85L118 46L163 66L188 119L167 116L159 166L135 193Z',dark)
p('M73 87L118 46L155 65L171 101L130 95L137 178L99 151Z',B?white:'#91e4df')
p('M118 46L170 79L188 119L157 95Z',white)
p('M79 102L138 117L176 110L137 135L111 124Z',dark)
p('M143 119L162 116L145 124Z',hot)
p('M93 99L117 53L113 95Z',white)
p('M113 53Q25 -11 -25 144Q20 78 71 93Z',dark)
p('M119 49Q32 -24 -20 127Q20 61 74 75Z',hot)
p('M135 190L175 166L230 257L168 227Z',white)
p('M160 180L177 210L218 241Z',B?hot:'#43a1a7')
line('M123 293L223 80',dark,14);line('M123 293L223 80',white,5)
p('M197 111L241 23L228 105L202 124Z',dark);p('M200 107L241 23L211 102Z',white)
box(0,265,242,80,B?dark:white);txt(16,299,'Копейщик',29,B?white:dark);txt(16,326,'60 HP     /     Урон 30',17,B?white:dark)
o(27,28,21,dark);txt(27,36,'1',23,white,'middle');end();end()
if(B){
box(1161,437,242,202,white)
txt(1180,477,'К кристаллу',26)
line('M1181 514h49',dark,4);line('M1181 552h49',dark,4,'stroke-dasharray="7 6"')
txt(1248,520,'В плане',18);txt(1248,559,'Обход',18)
txt(1180,614,'02    /    ПОЛДЕНЬ',16,dark,'start','Arial',700,2)
box(0,739,1440,141,dark)
txt(34,783,'ТВОИ ПРИКАЗЫ',16,white,'start','Arial',700,2)
txt(34,834,'Копейщик',30,white)
for(let i=0;i<2;i++){let x=309+i*300;o(x,808,25,white);txt(x,816,i+1,23,dark,'middle');txt(x+45,816,i?'Ход · 1 шаг':'Ход · 2 шага',22,white);txt(x+206,816,'−1',22,'#ffaf5d')}
line('M873 770V850','#656577');txt(920,792,'Осталось маны',18,white);txt(920,838,'2 / 4',36,white);box(1161,777,242,66,white);txt(1282,819,'Готов',24,dark,'middle')
}else{
box(1142,448,298,291,dark)
txt(1162,482,'ТВОИ ПРИКАЗЫ',14,white,'start','Arial',700,2)
for(let i=0;i<2;i++){let y=527+51*i;o(1180,y-6,16,B?white:mana);txt(1180,y,i+1,18,dark,'middle');txt(1210,y,'Ход · '+(i?'1 шаг':'2 шага'),19,white);txt(1398,y,'−1',19,white,'end')}
line('M1162 602H1405','#626373')
txt(1162,637,'Осталось маны',18,white);txt(1400,640,'2 / 4',28,B?white:mana,'end')
box(1162,666,240,54,B?hot:mana);txt(1282,701,'Готов',23,dark,'middle')
box(0,739,1440,141,B?white:dark)
txt(30,781,B?'02   /   ПОЛДЕНЬ':'01   /   ПРИЛИВ',20,ink,'start','Arial',700,3)
txt(30,838,'К кристаллу',36,ink)
line('M395 778h60',ink,4);txt(474,784,'В плане',18)
line('M395 824h60',ink,4,'stroke-dasharray="8 7"');txt(474,830,'Обход',18)
txt(738,785,'Добыча — отдельный приказ',22);txt(738,830,'После двух ходов доступна в следующем раунде',19,ink,'start','Arial',400)
}
s+='</svg>'
let name=B?'noon':'tide';if(lower)name+='-south';else fs.writeFileSync(name+'.svg',s)
for(let width of [2160])fs.writeFileSync(name+(width==960?'-small':'')+'.png',new Resvg(s,{fitTo:{mode:'width',value:width}}).render().asPng())
}

