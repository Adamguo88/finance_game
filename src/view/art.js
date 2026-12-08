
'use strict';
const mod = (function(){
const cast={
 player:{name:'阿岑',initial:'岑',role:'剛搬來的打工族',skin:'#eabe93',shade:'#bc835f',hair:'#283637',coat:'#4d8d79',trim:'#ecd8a0',bg:'#345849',shape:'cap'},
 home:{name:'林姨',initial:'林',role:'房東・照顧街坊的人',skin:'#e3b28b',shade:'#af785e',hair:'#849292',coat:'#95677e',trim:'#e6bc93',bg:'#613f52',shape:'bun'},
 shop:{name:'阿哲',initial:'哲',role:'修車師傅・嘴硬心軟',skin:'#dcab83',shade:'#a67455',hair:'#232b31',coat:'#b4644f',trim:'#efab70',bg:'#71493d',shape:'beanie'},
 bread:{name:'宜君',initial:'君',role:'麵包店店長・夜班負責人',skin:'#efbc98',shade:'#c68b6d',hair:'#492f28',coat:'#637eaa',trim:'#f2d4a5',bg:'#3e536f',shape:'braid'},
 market:{name:'小岑',initial:'小',role:'早市攤主・知道巷子的捷徑',skin:'#d09575',shade:'#9b654b',hair:'#282d27',coat:'#d0a34d',trim:'#fbdf94',bg:'#735525',shape:'band'},
 grocery:{name:'阿秀',role:'雜貨舖店主・收著各種備品',skin:'#deb08a',shade:'#aa725e',hair:'#373b43',coat:'#8c627d',trim:'#eac383',bg:'#694954',shape:'bun'},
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
