(() => {
'use strict';
let loaded=false,cache='';
const inside=!!window.parent&&window.parent!==window;
if(inside){
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||!e.data)return;
  if(typeof e.data.savedWallet==='string'){window.__lilyWalletCache=e.data.savedWallet;try{if(typeof renderCoins==='function')renderCoins();}catch(err){}}
  if(typeof e.data.savedRoom==='string'&&!loaded){cache=e.data.savedRoom;loaded=true;startHouse();}
 });
 window.parent.postMessage('house-ready','*');
}else startHouse();
function startHouse(){
const memory=inside?{getItem:()=>cache,setItem:(_,v)=>{cache=v;window.parent.postMessage({roomUpdate:v},'*')}}:localStorage;
const art=window.BirchHouseArt, items=new Map(art.items.map(it=>[it.id,it]));
const $=id=>document.getElementById(id), all=(selector)=>[...document.querySelectorAll(selector)];
const stage=$('stage'), places=$('places'), shelf=$('shelf');
const W=1344,H=756, storageKey='ayala.birch.rooms.1';

const walletKey='ayala.birch.wallet.1';
function readWallet(){
 try{
  const raw = inside ? (window.__lilyWalletCache || localStorage.getItem(walletKey)) : localStorage.getItem(walletKey);
  const w = raw ? JSON.parse(raw) : {coins:40,owned:[]};
  const coins = Math.max(0, Number(w.coins) || 0);
  const owned = Array.isArray(w.owned) ? [...new Set(w.owned)] : [];
  return {coins, owned};
 }catch(e){ return {coins:40, owned:[]}; }
}
function writeWallet(w){
 const s = JSON.stringify({coins:Math.max(0,Math.floor(Number(w.coins)||0)), owned:[...new Set(w.owned||[])]});
 if(inside){ window.__lilyWalletCache = s; try{window.parent.postMessage({walletUpdate:s},'*');}catch(e){} }
 try{ localStorage.setItem(walletKey, s); }catch(e){}
 renderCoins();
}
function itemPrice(it){
 const g = it.group;
 const h = Number(it.height)||100;
 if(g==='supplies') return h>95?25:15;
 if(g==='toys') return h>115?30:20;
 if(g==='little') return 30;
 if(g==='cats') return 35;
 if(g==='dogs') return 40;
 if(g==='kids') return 45;
 if(g==='staff') return 50;
 if(g==='garden'||g==='care') return h>155?80:h>120?65:50;
 return 30;
}
function ensurePlacedOwned(wallet){
 let changed=false;
 for(const rm of rooms){
  for(const pl of rm){
   if(!wallet.owned.includes(pl.id)){wallet.owned.push(pl.id);changed=true;}
  }
 }
 if(changed) writeWallet(wallet);
 return wallet;
}
let toastTimer;
function buyMsg(text, cls=''){
 const el=$('buyToast'); if(!el) return;
 el.textContent=text; el.className=cls; el.hidden=false;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{el.hidden=true;}, 2600);
}
function renderCoins(){
 const w=readWallet();
 for(const el of all('.coinVal')) el.textContent=w.coins;
}
function tryBuyOrAllow(id){
 const it=items.get(id); if(!it) return false;
 const w=ensurePlacedOwned(readWallet());
 if(w.owned.includes(id)) return true;
 const cost=itemPrice(it);
 if(w.coins < cost){
  const diff=cost-w.coins;
  buyMsg('חסרים לך '+diff+' מטבעות — עני נכון אצל לילי כדי לצבור! 🪙', 'err');
  return false;
 }
 w.coins -= cost;
 w.owned.push(id);
 writeWallet(w);
 buyMsg('🎉 קנית '+it.name+' ב־'+cost+' מטבעות!', 'ok');
 if(current>=0) showGroup(lastCategory[current]);
 return true;
}

const icons={
 home:'M3 10 12 3 21 10 M5 9V21H10V14H14V21H19V9',
 undo:'M20 11H9A6 6 0 0 0 3 17V19M14 5L20 11 14 17',
 redo:'M4 11H15A6 6 0 0 1 21 17V19M10 5L4 11 10 17',
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',
 flip:'M12 3V5M12 9V11M12 15V17M12 21V22M8 5L2 18H8ZM16 5L22 18H16Z',
 back:'M3 3H15V15H3ZM10 19V21H21V10H19M10 10H15V15H10Z',
 front:'M9 9H21V21H9ZM14 5V3H3V14H5M9 9H14V14H9Z',
 copy:'M8 8H20V21H8ZM4 16H3V3H15V4',
 trash:'M3 6H21M6 6L7 21H17L18 6M9 5V3H15V5M10 10V17M14 10V17'
};
for(const b of all('[data-icon]')){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[b.dataset.icon]);svg.append(path);b.prepend(svg);
}
const label={kids:'ילדים ותינוקות',staff:'מטפלים',garden:'רהיטים',toys:'משחקים',dogs:'כלבים',cats:'חתולים',little:'חיות קטנות',care:'ציוד וריהוט',supplies:'אביזרים'};
const tabs=[['garden','toys','kids','staff','dogs','cats','little','care','supplies'],['dogs','cats','little','staff','care','supplies','kids','toys','garden']];
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function shape(p){
 const it=items.get(p.id),h=p.size*it.height,w=h*it.rect[2]/it.rect[3];
 return {w,h};
}
function fit(p){
 const o={id:p.id,size:clamp(p.size,.45,2.15),mirror:!!p.mirror};
 const {w,h}=shape(o);
 o.x=clamp(p.x,78+w/2,W-78-w/2);o.y=clamp(p.y,104+h,687);
 return o;
}
function readSaved(fallback=[[],[]]){
 try{
  const data=JSON.parse(memory.getItem(storageKey)||'[[],[]]');
  if(!Array.isArray(data)||data.length!==2||!data.every(Array.isArray))throw Error();
  return data.map(room=>room.filter(p=>p&&items.has(p.id)&&[p.x,p.y,p.size].every(Number.isFinite)).map(fit));
 } catch(e){$('warning').hidden=false;return fallback}
}
let rooms=readSaved(), current=-1, selected=-1, drag=null;
const histories=[{past:[],future:[]},{past:[],future:[]}],lastCategory=tabs.map(t=>t[0]);
let savedTimer;
const pieces=()=>rooms[current];
function save(){
 if(current<0)return;
 try{
  const next=$('warning').hidden?readSaved(rooms.slice()):rooms.slice();next[current]=pieces();
  memory.setItem(storageKey,JSON.stringify(next));
  $('warning').hidden=true;
  $('saved').textContent='✓ נשמר';clearTimeout(savedTimer);
  savedTimer=setTimeout(()=>{$('saved').textContent=''},2200);
 }catch(e){$('warning').hidden=false}
}
function historyButtons(){
 const h=histories[current];$('undo').disabled=!h.past.length;$('redo').disabled=!h.future.length;
}
function commit(list,focus=-1){
 const h=histories[current];
 h.past.push(pieces());if(h.past.length>70)h.past.shift();h.future.length=0;
 rooms[current]=list;selected=focus;save();render();
}
function travel(from,to){
 if(current<0)return;
 const h=histories[current];if(!h[from].length)return;
 h[to].push(pieces());rooms[current]=h[from].pop();selected=-1;save();render();
}
// Every reference stays in its source sheet. No re-encoding, recoloring or redrawing.
function sprite(it,thumbnail){
 const [x,y,w,h]=it.rect,s=document.createElement('span');
 s.className='art';s.setAttribute('aria-hidden','true');
 s.style.backgroundImage='url("art/'+art.sheets[it.sheet]+'")';
 s.style.backgroundSize=W/w*100+'% '+H/h*100+'%';
 s.style.backgroundPosition=x/(W-w)*100+'% '+y/(H-h)*100+'%';
 if(thumbnail){const scale=Math.min(118/w, 72/h);s.style.width=Math.round(w*scale)+'px';s.style.height=Math.round(h*scale)+'px';}
 return s;
}
function locate(node,p){
 const {w,h}=shape(p);
 Object.assign(node.style,{width:w/W*100+'%',height:h/H*100+'%',left:(p.x-w/2)/W*100+'%',top:(p.y-h)/H*100+'%'});
 node.firstChild.style.transform=p.mirror?'scaleX(-1)':'';
}
function piece(p,i,mini=false){
 const it=items.get(p.id),el=document.createElement(mini?'span':'button');
 el.className='piece';el.append(sprite(it,false));locate(el,p);
 if(!mini){
   el.setAttribute('aria-label',it.name);el.dataset.index=i;
   el.addEventListener('pointerdown',e=>startDrag(e,i));
   el.addEventListener('click',e=>{if(!e.detail)select(i)});
 }
 return el;
}
function select(i){
 selected=i;
 for(let j=0;j<places.children.length;j++)places.children[j].classList.toggle('chosen',j===i);
 $('tools').hidden=i<0;$('tip').hidden=i>=0;
 if(i>=0)$('itemName').textContent=items.get(pieces()[i].id).name;
}
function render(){
 places.replaceChildren(...pieces().map((p,i)=>piece(p,i)));
 select(selected);historyButtons();
}
function overview(){
 stopDrag(true);
 if(current>=0)save();
 current=-1;selected=-1;$('editor').hidden=true;$('overview').hidden=false;
 if($('warning').hidden)rooms=readSaved(rooms);
 ensurePlacedOwned(readWallet());renderCoins();
 rooms.forEach((row,k)=>$('mini'+k).replaceChildren(...row.map((p,i)=>piece(p,i,true))));
}
function showGroup(group){
 lastCategory[current]=group;
 for(const b of $('categories').children)b.setAttribute('aria-pressed',String(b.dataset.category===group));
 shelf.replaceChildren();
 const wallet=ensurePlacedOwned(readWallet());
 renderCoins();
 for(const it of art.items.filter(item=>item.group===group)){
  const isOwned=wallet.owned.includes(it.id), cost=itemPrice(it);
  const b=document.createElement('button');
  b.className='option'+(isOwned?'':' locked');
  b.title=it.name+(isOwned?' (בבעלותך)':' — '+cost+' מטבעות');
  b.setAttribute('aria-label',b.title);
  b.append(sprite(it,true));
  const tag=document.createElement('span');
  tag.className='priceTag '+(isOwned?'owned':wallet.coins>=cost?'cost':'cant');
  tag.textContent=isOwned?'✓ שלך':'🪙 '+cost;
  b.append(tag);
  b.addEventListener('pointerdown',e=>startDrag(e,-1,it.id));
  b.addEventListener('click',e=>{if(!e.detail)add(it.id)});shelf.append(b);
 }
 shelf.scrollTop=0;
}
function enter(k){
 current=k;selected=-1;$('saved').textContent='';
 $('room').src='art/'+art.rooms[k];$('title').textContent=k?'בית החיות':'גן הילדים';
 $('overview').hidden=true;$('editor').hidden=false;$('categories').replaceChildren();
 for(const group of tabs[k]){
   const b=document.createElement('button');b.dataset.category=group;b.textContent=label[group];
   b.addEventListener('click',()=>showGroup(group));$('categories').append(b);
 }
 showGroup(lastCategory[k]);render();
}
function add(id){
 if(!tryBuyOrAllow(id)) return;
 const n=pieces().length;
 const p=fit({id,x:W/2+[0,-225,225,-435,435][n%5],y:630-56*(Math.floor(n/5)%3),size:1});
 commit([...pieces(),p],n);
}
function at(e){
 const rect=stage.getBoundingClientRect();return {x:(e.clientX-rect.left)/rect.width*W,y:(e.clientY-rect.top)/rect.height*H}
}
function startDrag(e,i,id){
 if(drag||e.button!==0||e.isPrimary===false)return;
 const start=at(e),fresh=i<0,p=fresh?{id,size:1,x:start.x,y:start.y+items.get(id).height/2}:pieces()[i];
 if(!fresh)select(i);
 const target=e.currentTarget;target.setPointerCapture(e.pointerId);
 drag={key:e.pointerId,node:fresh?null:target,p,i,fresh,sx:e.clientX,sy:e.clientY,dx:p.x-start.x,dy:p.y-start.y,active:false};
}
function moveDrag(e){
 const d=drag;
 if(!d||d.key!==e.pointerId)return;
 if(!d.active&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<5)return;
 d.active=true;
 if(!d.node){d.node=piece(d.p,-1,true);places.append(d.node)}
 d.node.classList.add('dragged');
 const pos=at(e);
 d.inside=pos.x>=0&&pos.x<=W&&pos.y>=0&&pos.y<=H;
 d.node.hidden=d.fresh&&!d.inside;
 d.next=fit({...d.p,x:pos.x+d.dx,y:pos.y+d.dy});locate(d.node,d.next);
}
function stopDrag(cancel,e){
 const d=drag;if(!d||(e&&e.pointerId!==d.key))return;
 if(e&&!cancel)moveDrag(e);
 drag=null;
 if(cancel){if(d.active)render();return}
 if(!d.active){if(d.fresh)add(d.p.id);return}
 if(d.fresh){
   if(d.inside){ if(tryBuyOrAllow(d.p.id)) commit([...pieces(),d.next],pieces().length); else render(); }else render();
 }else{
   const next=pieces().slice();next[d.i]=d.next;commit(next,d.i);
 }
}
function act(key,dx=0,dy=0){
 if(current<0||selected<0||drag)return;
 const list=pieces().slice(),i=selected,p={...list[i]};
 switch(key){
  case 'bigger':p.size*=1.15;break;
  case 'smaller':p.size/=1.15;break;
  case 'flip':p.mirror=!p.mirror;break;
  case 'move':p.x+=dx;p.y+=dy;break;
  case 'copy':p.x+=p.x>W/2?-65:65;p.y+=p.y>580?-20:20;list.push(fit(p));return commit(list,list.length-1);
  case 'front':list.splice(i,1);list.push(p);return commit(list,list.length-1);
  case 'back':list.splice(i,1);list.unshift(p);return commit(list,0);
  case 'remove':list.splice(i,1);return commit(list);
  default:return;
 }
 list[i]=fit(p);commit(list,i);
}
all('[data-room]').forEach(b=>b.addEventListener('click',()=>enter(+b.dataset.room)));
all('[data-act]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.act)));
$('home').onclick=overview;
$('undo').onclick=()=>travel('past','future');$('redo').onclick=()=>travel('future','past');
places.addEventListener('pointerdown',e=>{if(e.target===places)select(-1)});
window.addEventListener('pointermove',moveDrag);
window.addEventListener('pointerup',e=>stopDrag(false,e));
window.addEventListener('pointercancel',e=>stopDrag(true,e));
window.addEventListener('blur',()=>stopDrag(!drag?.active));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&drag?.active)stopDrag(false)});
window.addEventListener('pagehide',()=>{if(drag?.active)stopDrag(false)});
window.addEventListener('keydown',e=>{
 if(current<0)return;
 if(e.key==='Escape'){if(drag)stopDrag(true);else if(selected>=0)select(-1);else overview();return}
 if(drag)return;
 if((e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){
   e.preventDefault();if(e.shiftKey)travel('future','past');else travel('past','future');return;
 }
 if(selected<0)return;
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(dir){e.preventDefault();const step=e.shiftKey?20:5;act('move',dir[0]*step,dir[1]*step)}
 if(['Delete','Backspace'].includes(e.key)){e.preventDefault();act('remove')}
});
ensurePlacedOwned(readWallet());renderCoins();
overview();
}
})();
