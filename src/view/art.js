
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
const facades={
 home:`<path fill="#334b46" d="M14 55h88v10H14z"/><path fill="#bf9672" d="M25 32h58v27H25zM79 42h19v17H79z"/>
 <path fill="#324d4d" d="M9 33 41 13 68 29 83 23 103 42H76V37H9z"/>
 <path fill="#739086" d="m13 32 28-17 29 17zm58 1 12-7 16 14H76z"/>
 <path fill="#4a6964" d="M18 31h46v3H18zM27 25h28v2H27z"/>
 <path fill="#694738" d="M35 41h16v17H35zm31 0h11v18H66z"/>
 <path class="window-glow" fill="#efd39a" d="M38 44h10v9H38z"/>
 <path stroke="#5e5745" d="M43 44v9m-5-5h10"/>
 <path fill="#e0b588" d="M64 58h16v3H64zm-3 3h22v2H61z"/>
 <path fill="#496747" d="M17 52h10v8H17zm66-1h11v8H83z"/><path fill="#dc9076" d="M18 51h3v3h-3zm68 0h4v3h-4z"/>`,
 bread:`<path fill="#4b3633" d="M12 34h92v28H12z"/><path fill="#e2b784" d="M17 34h82v25H17z"/>
 <path fill="#704938" d="M76 26V10h13v16z"/><path fill="#bf8c6b" d="M74 8h17v4H74z"/>
 <path fill="#935340" d="M11 34v-8h9v-7h15v-5h28v5h16v7h21v8z"/>
 <path fill="#bb7552" d="M21 24h59v3H21zm-9 6h86v3H12z"/>
 <path fill="#55362b" d="M20 36h78v5H20zM22 46h34v13H22zm49-5h16v19H71z"/>
 <path class="window-glow" fill="#f5d38a" d="M25 48h28v8H25z"/>
 <path fill="#d39354" d="M29 52h7v4h-7zm13-2h7v6h-7z"/>
 <path fill="#fff0bf" d="M36 27v-4h5v-3h17v3h5v4l-3 3H39z"/>
 <path stroke="#b17947" stroke-width="2" d="m43 21 3 6m3-7 3 6m3-5 3 5"/>
 <g fill="#f6e9c8" pointer-events="none"><path class="facade-smoke" d="M79 7V4h2V2h6v2h3v3h-3v2h-6V7z"/><path class="facade-smoke late" d="M79 7V4h2V2h6v2h3v3h-3v2h-6V7z"/></g>`,
 shop:`<path fill="#454746" d="M4 47h108v17H4z"/><path fill="#85877d" d="M11 44h93v13H11z"/>
 <path fill="#684640" d="M8 15h68v8h34v30H8z"/><path fill="#b2785e" d="M10 20h94v7H10zm0 10h8v23h-8zm72 0h22v23H82z"/>
 <path fill="#303f3e" d="M18 30h64v25H18z"/><path fill="#6a7c73" d="M20 32h60v17H20z"/>
 <path fill="#4a5d58" d="M20 35h60v2H20zm0 6h60v2H20zm0 6h60v2H20z"/>
 <path fill="#b4d0b6" d="M89 34h10v8H89z"/>
 <path stroke="#ffde97" stroke-width="2" d="M7 57h3m5 0h9m50 0h9m5 0h9"/>
 <path fill="#f1cc8b" d="m47 20 5-3 2 3-4 2 1 2 4-1v3l-5 2-2-1-9 5-2-4 10-5z"/>
 <path class="facade-garage-lamp" fill="#ffe194" d="M31 29h35v3H31z"/><path fill="#413b37" d="M96 45h7v9h-7z"/>`,
 market:`<path fill="#6e6951" d="M8 29h100v34H8z"/><path fill="#c9ad7d" d="M12 34h92v25H12z"/>
 <path fill="#77614d" d="M14 31h3v25h-3zm24 0h3v25h-3zm13 4h3v21h-3zm22-1h3v22h-3zm14-3h3v24h-3zm14 0h3v24h-3z"/>
 <path fill="#914e48" d="M7 33V26l10-11h17l10 11v7z"/><path fill="#ebc08d" d="M14 33v-7l8-11h6l-1 11v7zm16 0v-7l2-11h3l7 11v7z"/>
 <path fill="#40645d" d="M43 39v-8l10-11h19l10 11v8z"/><path fill="#c7d6a0" d="M51 39v-8l7-11h5l-1 11v8zm16 0v-8l1-11h4l8 11v8z"/>
 <path fill="#9a6947" d="M79 33v-7l10-11h12l10 11v7z"/><path fill="#e9cf8f" d="M86 33v-7l6-11h5l-1 11v7z"/>
 <path fill="#795042" d="M13 45h29v9H13zm36 3h30v9H49zm35-3h23v9H84z"/>
 <path fill="#e0a16b" d="M16 43h6v4h-6zm8-2h6v5h-6zm64 1h6v6h-6z"/><path fill="#779c60" d="M53 44h6v7h-6zm9 1h6v5h-6zm34-2h8v5h-8z"/>
 <path fill="none" stroke="#604d3b" d="M13 19Q56 1 98 14"/>
 <g class="facade-market-flags"><path fill="#f5c568" d="m29 13 9-2-3 10z"/><path fill="#ec8c78" d="m49 9 9-1-4 10z"/><path fill="#9ad2a7" d="m69 9 9 1-6 9z"/></g>`,
 lodge:'<path fill="#334941" d="M11 35 32 12h54l20 23h8v28H4V35z"/><path fill="#e9c098" d="M12 35h92v24H12z"/><path fill="#38574d" d="M10 34 30 9h57l22 25z"/><path fill="#628272" d="M29 13h60v4H29zm-7 8h75v3H22zm-6 7h89v3H16z"/><path fill="#83624a" d="M35 35h4v25h-4zm42 0h4v25h-4z"/><path fill="#e7b971" d="M17 41h14v13H17zm68 0h14v13H85z"/><path fill="#775540" d="M48 39h20v22H48z"/><path fill="#d9ad7f" d="M21 58h75v4H21z"/><path fill="#8f6e4d" d="M19 57h5v9h-5zm71 0h5v9h-5z"/>',
 grocery:'<path fill="#644f4c" d="M4 27h108v36H4z"/><path fill="#d9ad96" d="M8 28h100v30H8z"/><path fill="#93716d" d="M10 10h96v24H10z"/><path fill="#d9b194" d="M23 15h70v12H23z"/><path fill="#684c43" d="M48 17h20v7H48z"/><path fill="#844e47" d="M8 30h100v12H8z"/><path fill="#edcead" d="M9 31h11v11H9zm22 0h11v11H31zm22 0h11v11H53zm22 0h11v11H75zm22 0h11v11H97z"/><path fill="#eae1aa" d="M13 45h28v10H13zm61 0h27v10H74z"/><path fill="#4b5e50" d="M48 42h20v18H48z"/><path fill="#83623f" d="M4 53h12v11H4zm94 0h13v11H98z"/>',
 dealer:`<path fill="#657670" d="M4 42h108v20H4z"/><path fill="#3d5149" d="M8 48h100v11H8z"/>
 <path fill="#355664" d="M7 21 29 10h57l23 11v9H7z"/><path fill="#75a4a4" d="m12 21 19-8h55l19 8z"/><path fill="#c1d4be" d="M11 26h95v4H11z"/>
 <path fill="#294452" d="M10 29h4v19h-4zm45 0h5v19h-5zm47 0h4v19h-4z"/>
 <path fill="#8da691" d="M20 45h28v1H20zm48 0h28v1H68zM12 56h91v2H12z"/>
 <path fill="#394344" d="M19 46v-5h3l4-7h16l4 7h3v7h-5v3h-5v-3H29v3h-5v-3h-5zm46 0v-5h3l4-7h16l4 7h3v7h-5v3h-5v-3H75v3h-5v-3h-5z"/>
 <path fill="#e4a670" d="M21 42h26v4H21zm5-2 2-4h12l3 4z"/><path fill="#a4c2a9" d="M67 42h26v4H67zm5-2 2-4h12l3 4z"/>
 <path fill="#e8e8af" d="M22 43h4v2h-4zm20 0h4v2h-4zm26 0h4v2h-4zm20 0h4v2h-4z"/>`,
 office:`<path fill="#67725a" d="M17 36h82v24H17z"/><path fill="#ddc9a2" d="M22 33h72v24H22z"/>
 <path fill="#426052" d="M14 33 37 19h10V9h22v10h10l23 14z"/><path fill="#829480" d="M26 30 43 21h31l17 9z"/>
 <path fill="#e1c799" d="M50 13h16v13H50z"/><path stroke="#546558" stroke-width="2" d="M58 15v6h4"/>
 <path fill="#708479" d="M33 37h10v13H33zm40 0h10v13H73zm-22 0h14v20H51z"/>
 <path fill="#a08667" d="M24 36h5v22h-5zm20 0h4v22h-4zm24 0h4v22h-4zm19 0h5v22h-5z"/>
 <path fill="#ebd8ae" d="M20 58h75v3H20zm-5 3h85v3H15z"/>`,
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
 if(id==='park')return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges"><path fill="#527652" d="M4 10h108v55H4z"/><path fill="#b2bb83" d="M10 15h96v46H10z"/><path fill="#5f8a61" d="M16 20h84v37H16z"/><path fill="#425449" d="M40 26h38v6h9v15h-9v6H40v-6h-9V32h9z"/><path fill="#7ab0ad" d="M40 30h38v6h7v8h-7v5H40v-5h-6v-8h6z"/><path fill="#d4ce9c" d="M55 17h6v18h8v7H47v-7h8z"/><path fill="#e9d3a4" d="M20 30h10v3H20zm66 0h10v3H86z"/></svg>';
 return '<svg viewBox="0 0 116 69" aria-hidden="true"></svg>';
}
return {cast,sprite,portrait,building,vehicle};
})();

export default mod;
