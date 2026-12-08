
'use strict';
const mod = (function(){
const cast={
 player:{name:'阿岑',initial:'岑',role:'剛搬來的打工族',skin:'#eabe93',shade:'#bc835f',hair:'#283637',coat:'#4d8d79',trim:'#ecd8a0',bg:'#345849',shape:'cap'},
 home:{name:'林姨',initial:'林',role:'房東・照顧街坊的人',skin:'#e3b28b',shade:'#af785e',hair:'#849292',coat:'#95677e',trim:'#e6bc93',bg:'#613f52',shape:'bun'},
 shop:{name:'阿哲',initial:'哲',role:'修車師傅・嘴硬心軟',skin:'#dcab83',shade:'#a67455',hair:'#232b31',coat:'#b4644f',trim:'#efab70',bg:'#71493d',shape:'beanie'},
 bread:{name:'宜君',initial:'君',role:'麵包店店長・夜班負責人',skin:'#efbc98',shade:'#c68b6d',hair:'#492f28',coat:'#637eaa',trim:'#f2d4a5',bg:'#3e536f',shape:'braid'},
 market:{name:'小岑',initial:'小',role:'早市攤主・知道巷子的捷徑',skin:'#d09575',shade:'#9b654b',hair:'#282d27',coat:'#d0a34d',trim:'#fbdf94',bg:'#735525',shape:'band'},
 grocery:{name:'阿秀',role:'雜貨舖店主・收著各種備品',skin:'#deb08a',shade:'#aa725e',hair:'#373b43',coat:'#8c627d',trim:'#eac383',bg:'#694954',shape:'bun'},
 dealer:{name:'大維',role:'小鎮車行老闆・愛找舊車的第二次機會',skin:'#c99673',shade:'#9d684e',hair:'#23363a',coat:'#3b83a3',trim:'#e8da9c',bg:'#3a606e',shape:'beanie'},
 office:{name:'美伶',role:'地政員・記得每一戶的門牌',skin:'#eaba96',shade:'#b27f67',hair:'#76583e',coat:'#6d8862',trim:'#ecd598',bg:'#495841',shape:'braid'},
 park:{name:'孟叔',initial:'孟',role:'河堤志工・點燈節召集人',skin:'#d8a982',shade:'#a4775b',hair:'#6e7168',coat:'#5f7e5a',trim:'#e8bb73',bg:'#3a553a',shape:'hat'}
};
const patterns={
 front:['....HHHH....','...HTTTHH...','..HHHHHHHH..','..HSSSSSSH..','..HSESESSH..','..HSSASSSH..','...SSSSSS...','...TTTTTT...','..OOTTTOOO..','..OOTTTOOO..','..SOCCCOOS..','...CCCCC....','...DDDDD....','...DD.DD....','..HHH.HHH...'],
 side:['....HHHH....','...HTTTTH...','..HHHHHHHH..','..HSSSSSHH..','..HSESSSHH..','...SSASSHH..','...SSSSSH...','...TTTTTT...','...OTTOOO...','...OTTOOO...','...OSOCCO...','...CCCCCO...','...DDDDD....','...DD.DD....','..HHH.HHH...'],
 back:['....HHHH....','...HTTTHH...','..HHHHHHHH..','..HHHHHHHH..','..HHHHHHHH..','..HHAHHHHH..','...HHHHHH...','...TTTTTT...','..OOOOOOOO..','..OOCCCOOO..','..SOCCCOOS..','...CCCCC....','...DDDDD....','...DD.DD....','..HHH.HHH...']};
const palette=c=>({H:c.hair,T:c.trim,S:c.skin,A:c.shade,O:c.coat,C:'#304747',D:'#273941',E:'#263332'});
const blocks=(rows,colors)=>rows.map((r,y)=>[...r].map((p,x)=>colors[p]?'<path fill="'+colors[p]+'" d="M'+x+' '+y+'h1v1h-1z"/>':'').join('')).join('');
function sprite(id,dir='down'){
 const c=cast[id],k=dir==='up'?'back':dir==='left'||dir==='right'?'side':'front';
 return '<svg viewBox="0 0 12 16" class="sprite '+(dir==='right'?'flip':'')+'" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 14h8v2H2z" fill="#20322b" opacity=".30"/>'+blocks(patterns[k],palette(c))+'</svg>';
}
function portrait(id){
 const c=cast[id];
 const hat=c.shape==='hat'?'<path fill="#4f6145" d="M19 20h48v14h10v9H12v-9h7z"/>':c.shape==='cap'?'<path fill="#386455" d="M21 22h43v17h10v7H15v-7h6z"/>':c.shape==='beanie'?'<path fill="#5b777a" d="M18 37v-9h5v-8h40v7h8v12z"/><path fill="#9cc1b4" d="M18 36h53v8H18z"/>':c.shape==='band'?'<path fill="#ba7155" d="M18 35h54v8H18z"/>':c.shape==='bun'?'<path fill="#a6aaa0" d="M30 17h22V7H33z"/><path fill="#a6aaa0" d="M16 37h23v-9h15v9h17V21H22v8h-6z"/>':'<path fill="#6e4d36" d="M61 46h12v32H61z"/><path fill="#e6ba72" d="M64 65h9v9h-9z"/>';
 return '<svg viewBox="0 0 88 88" class="portraitArt" role="img" aria-label="'+c.name+'的立繪" shape-rendering="crispEdges"><rect width="88" height="88" fill="'+c.bg+'"/><path fill="#e0d6a9" opacity=".19" d="M63 5h20v23H63zM5 61h10v13H5zM75 53h8v7h-8z"/><path fill="'+c.coat+'" d="M9 88V75h9v-8h17v-8h19v8h16v7h10v14z"/><path fill="'+c.shade+'" d="M36 58h17v10l-8 6-9-6z"/><path fill="'+c.hair+'" d="M17 56V27h7V18h40v7h8v27h-8V37H30v18z"/><path fill="'+c.skin+'" d="M26 36h36v22l-8 9H38l-12-9z"/>'+hat+'<path fill="#2f312e" d="M33 47h6v4h-6zM51 47h6v4h-6z"/><path fill="'+c.shade+'" d="M41 55h9v3h-9z"/><path fill="'+c.trim+'" d="M23 73h12v7h-5v8h-7zM54 73h11v15h-7v-8h-4z"/></svg>';
}
const styles={
 home:['#567e73','#99b1a3','#c19971','#795b45','#eee1b1'],
 shop:['#9a5649','#bd7660','#b18860','#664b36','#f2d396'],
 bread:['#b77b4d','#dfab67','#e0b687','#8e6441','#f5deb0'],
 market:['#a25750','#eab57e','#be9467','#73583b','#eed3a1'],
 park:['#50735b','#7ca07a','#94a77a','#47634c','#c8ddae']
};
const facades={
 lodge:'<path fill="#334941" d="M11 35 32 12h54l20 23h8v28H4V35z"/><path fill="#e9c098" d="M12 35h92v24H12z"/><path fill="#38574d" d="M10 34 30 9h57l22 25z"/><path fill="#628272" d="M29 13h60v4H29zm-7 8h75v3H22zm-6 7h89v3H16z"/><path fill="#83624a" d="M35 35h4v25h-4zm42 0h4v25h-4z"/><path fill="#e7b971" d="M17 41h14v13H17zm68 0h14v13H85z"/><path fill="#775540" d="M48 39h20v22H48z"/><path fill="#d9ad7f" d="M21 58h75v4H21z"/><path fill="#8f6e4d" d="M19 57h5v9h-5zm71 0h5v9h-5z"/>',
 grocery:'<path fill="#644f4c" d="M4 27h108v36H4z"/><path fill="#d9ad96" d="M8 28h100v30H8z"/><path fill="#93716d" d="M10 10h96v24H10z"/><path fill="#d9b194" d="M23 15h70v12H23z"/><path fill="#684c43" d="M48 17h20v7H48z"/><path fill="#844e47" d="M8 30h100v12H8z"/><path fill="#edcead" d="M9 31h11v11H9zm22 0h11v11H31zm22 0h11v11H53zm22 0h11v11H75zm22 0h11v11H97z"/><path fill="#eae1aa" d="M13 45h28v10H13zm61 0h27v10H74z"/><path fill="#4b5e50" d="M48 42h20v18H48z"/><path fill="#83623f" d="M4 53h12v11H4zm94 0h13v11H98z"/>',
 dealer:'<path fill="#28434c" d="M3 21h110v41H3z"/><path fill="#a6b9a7" d="M7 26h103v31H7z"/><path fill="#4c7883" d="M3 14h110v15H3z"/><path fill="#e6cf9a" d="M24 17h68v9H24z"/><path fill="#497370" d="M11 32h29v20H11zm65 0h29v20H76z"/><path fill="#b9d0bf" d="M13 34h25v3H13zm65 0h25v3H78z"/><path fill="#416470" d="M46 30h26v31H46z"/><path fill="#e4a670" d="M79 46h20v5H79z"/><path fill="#77867a" d="M7 58h104v5H7z"/>',
 office:'<path fill="#5e6645" d="M10 26h96v38H10z"/><path fill="#d9c6a2" d="M15 27h87v33H15z"/><path fill="#465f50" d="M20 17h17V8h43v9h17v14H20z"/><path fill="#afc197" d="M24 22h68v4H24z"/><path fill="#778e78" d="M19 36h17v15H19zm61 0h17v15H80z"/><path fill="#f8d89b" d="M23 38h9v9h-9zm61 0h9v9h-9z"/><path fill="#55665a" d="M46 36h24v25H46z"/><path fill="#e3ad6e" d="M54 41h8v8h-8z"/>',
 timber:'<path fill="#685640" d="M13 36h90v26H13z"/><path fill="#d1a36d" d="M18 38h79v21H18z"/><path fill="#516f58" d="M14 27h12V20h12V13h40v7h12v7h12v11H14z"/><path fill="#82936d" d="M26 29h64v4H26z"/><path class="window-glow" fill="#f6d59c" d="M24 44h17v8H24zm51 0h17v8H75z"/><path fill="#776044" d="M50 42h16v20H50z"/><path fill="#293d36" d="M53 45h10v13H53z"/>',
 tile:'<path fill="#775c53" d="M9 35h98v28H9z"/><path fill="#bd8c6f" d="M13 37h90v22H13z"/><path fill="#754758" d="M15 27h11v-7h11v-7h41v7h12v7h11v11H15z"/><path fill="#ad6973" d="M27 29h62v4H27z"/><path fill="#c99c79" d="M13 43h89v2H13zm0 8h89v2H13z"/><path class="window-glow" fill="#f5d99b" d="M22 44h16v9H22zm56 0h16v9H78z"/><path fill="#5c514b" d="M48 40h20v22H48z"/><path fill="#415447" d="M52 43h12v16H52z"/>'
};
function vehicle(dir='down'){
 const body='<path d="M3 1h12v2h2v15h-2v2H3v-2H1V3h2z" fill="#294248"/><path d="M4 2h10v17H4z" fill="#7da99d"/><path d="M5 4h8v5H5z" fill="#d0e0b9"/><path d="M5 10h8v6H5z" fill="#517f77"/><path d="M3 16h12v2H3z" fill="#e3cf93"/><path d="M1 6h3v4H1zm13 0h3v4h-3zm-13 6h3v4H1zm13 0h3v4h-3z" fill="#283d43"/><path d="M3 17h3v2H3zm9 0h3v2h-3z" fill="#ffeead"/>';
 const angle={up:180,right:-90,left:90,down:0}[dir];
 return '<svg viewBox="-2 -2 22 24" class="truckSprite" aria-hidden="true" shape-rendering="crispEdges"><g transform="rotate('+angle+' 9 10)">'+body+'</g></svg>';
}
function building(id){
 if(facades[id])return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges">'+facades[id]+'</svg>';
 const [roof,edge,wall,beam,light]=styles[id];
 const roofStripes=Array.from({length:5},(_,i)=>'<path fill="'+edge+'" opacity=".26" d="M'+(12+i*2)+' '+(9+i*4)+'h'+(92-i*4)+'v2H'+(12+i*2)+'z"/>').join('');
 const window=x=>'<path fill="'+beam+'" d="M'+x+' 40h21v16h-21z"/><path class="window-glow" fill="'+light+'" d="M'+(x+3)+' 42h15v11h-15z"/><path stroke="'+beam+'" d="M'+(x+10)+' 41v13m-8-6h17"/>';
 if(id==='park')return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges"><path fill="#527652" d="M4 10h108v55H4z"/><path fill="#b2bb83" d="M10 15h96v46H10z"/><path fill="#5f8a61" d="M16 20h84v37H16z"/><path fill="#425449" d="M40 26h38v6h9v15h-9v6H40v-6h-9V32h9z"/><path fill="#7ab0ad" d="M40 30h38v6h7v8h-7v5H40v-5h-6v-8h6z"/><path fill="#d4ce9c" d="M55 17h6v18h8v7H47v-7h8z"/><path fill="#e9d3a4" d="M20 30h10v3H20zm66 0h10v3H86z"/></svg>';
 return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges"><path fill="#38534b" opacity=".35" d="M8 26h103v40H8z"/><path fill="'+beam+'" d="M12 26h92v36H12z"/><path fill="'+wall+'" d="M16 29h84v29H16z"/><path fill="'+edge+'" d="M37 3h44v5h17v6h7v10h6v10H6V24h6V14h8V8h17z"/><path fill="'+roof+'" d="M38 5h42v5h16v6h7v10h7v6H7v-6h7V16h8v-6h16z"/>'+roofStripes+'<path fill="'+beam+'" d="M6 29h105v7H6z"/><path fill="'+edge+'" d="M6 30h105v2H6z"/>'+window(21)+window(75)+'<path fill="'+beam+'" d="M49 39h18v22H49z"/><path fill="#455a50" d="M52 42h12v17H52z"/><path fill="'+light+'" d="M58 51h2v3h-2z"/><path fill="#d3af81" d="M46 61h24v4H46z"/>'+(id==='bread'?'<path fill="#6b5040" d="M43 14h31v13H43z"/><path fill="#f3c885" d="M47 22v-3h3v-2h16v2h3v5H47z"/><path stroke="#be834e" d="m53 18 1 4m5-4 1 4m5-4 1 4"/>':id==='shop'?'<path fill="#334348" d="M16 54h11v8H16zm67-2h14v10H83z"/><path fill="#7fa3a0" d="M47 18h22v10H47z"/><path fill="#304b46" d="m51 20 4 2 7-4 3 3-7 4-1 2-3-1z"/>':id==='home'?'<path fill="#774d3e" d="M80 5h12v16H80z"/><path fill="#dcd1a2" d="M81 7h10v3H81z"/><path fill="#668659" d="M13 53h9v9h-9zm82 0h9v9h-9z"/>':'')+(id==='market'?'<path fill="#f0ddaa" d="M15 32h9v10h-9zm19 0h9v10h-9zm20 0h9v10h-9zm20 0h9v10h-9zm19 0h9v10h-9z"/>':'')+'</svg>';
}
return {cast,sprite,portrait,building,vehicle};
})();

export default mod;
