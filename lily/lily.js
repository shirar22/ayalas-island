'use strict';
const $=id=>document.getElementById(id),board=$('board'),rail=$('rail'),sheet=$('sheet');
const native=window.webkit?.messageHandlers?.lily;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format=s=>E(s).replace(/(\d+|\?)\/(\d+)/g,'<span class="fr"><b>$1</b><b>$2</b></span>').replace(/\n/g,'<br>');
const button=(text,act,cls='ghost',extra='')=>'<button type="button" data-go="'+act+'" class="'+cls+'" '+extra+'>'+text+'</button>';
const titles=School.subjects;
const marks={eng:'Aa',math:'<span class="fr"><b>1</b><b>2</b></span>',science:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6H31M20 6V20L8 38Q7 42 12 42H36Q41 42 40 38L28 20V6M15 28Q21 24 26 28T34 28"/><circle cx="23" cy="34" r="1.5"/><path d="M37 10H43M40 7V13"/></svg>',gift:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round"><rect x="6" y="6" width="15" height="15" rx="3"/><circle cx="34" cy="13" r="8"/><path d="M13 26L22 42H4Z"/><path d="M34 25L43 34L34 43L25 34Z" fill="currentColor"/></svg>'};
const initial=()=>({grades:{eng:5,math:5,science:5,gift:6},sessions:{},history:[],stats:{},courses:[],practice:{},drafts:{}});
let db=null,sub='',run=null,houseData='',view='pin',noticeTimer,tick=Date.now(),screenToken=0,breakSince=0,pending=0;

// Write through the island's existing save hook when embedded on the same origin.
function gameStore(){
 try{if(parent!==window&&parent.location.origin===location.origin)return parent.localStorage}catch{}
 return localStorage;
}
const WALLET_KEY='ayala.birch.wallet.1';
function getLilyWallet(){
 try{
  const w=JSON.parse(localStorage.getItem(WALLET_KEY)||'{"coins":40,"owned":[]}');
  return {coins:Math.max(0,Number(w.coins)||0),owned:Array.isArray(w.owned)?w.owned:[]};
 }catch(e){return {coins:40,owned:[]};}
}
function addLilyCoins(n, reason=''){
 const w=getLilyWallet();
 w.coins=Math.max(0,w.coins+n);
 try{gameStore().setItem(WALLET_KEY,JSON.stringify(w));}catch(e){note('הארנק לא נשמר. בדקי את האחסון בדפדפן.');return}
 note('+'+n+' מטבעות! '+(reason?reason+' · ':'')+'סה״כ: '+w.coins+' 🪙', 3800);
 const b=document.querySelector('.lilyCoinBadge'); if(b) b.textContent='🪙 '+w.coins;
 return w.coins;
}
function backToIslandGame(){
 if(window.parent && window.parent!==window){
  window.parent.postMessage({lilyClose:true},location.origin);
 }
}

function note(text,duration=3500){clearTimeout(noticeTimer);$('status').textContent=text;noticeTimer=setTimeout(()=>$('status').textContent='',duration)}
async function bridge(op,text='',count){
 if(native)return native.postMessage({op,text});
 if(op==='open'){
   if(text!=='1512')throw Error('הקוד לא התאים. נסי שוב.');
   return {state:localStorage.getItem('LilyV1'),house:localStorage.getItem('ayala.birch.rooms.1')};
 }
 if(op==='save'||op==='house'){gameStore().setItem(op==='save'?'LilyV1':'ayala.birch.rooms.1',text);return true}
 if(op==='lock')return;
 if(op==='search'){
   const url='https://he.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=4&srsearch='+encodeURIComponent(text);
   const res=await fetch(url);
   if(!res.ok) throw Error('החיפוש בוויקיפדיה לא הצליח כרגע.');
   const data=await res.json();
   return ((data.query&&data.query.search)||[]).map(r=>({
     title:r.title,
     text:(r.snippet||'').replace(/<[^>]+>/g,''),
     url:'https://he.wikipedia.org/wiki/'+encodeURIComponent(r.title.replace(/ /g,'_'))
   }));
 }
 if(op==='choose')return Local.documents();
 if(op==='lesson'||op==='tutor')return Local.model(op,text,count);
 throw Error('הפעולה אינה זמינה.');
}
function persist(){
 if(!db)return;
 const {drafts,...rest}=db;
 try{localStorage.setItem('Lily45.drafts',JSON.stringify(drafts))}catch{note('לא נשאר מקום לטיוטה בדפדפן.')}
 bridge('save',JSON.stringify(rest)).catch(()=>note('שמירה נכשלה. השאירי את החלון פתוח ונסי שוב.',12000));
}
function layout(name,body,actions=''){
 board.style.gap='';board.style.paddingBlock='';view=name;board.className=name;board.innerHTML=body;board.scrollTop=0;rail.hidden=!actions;rail.innerHTML=actions;tick=Date.now();screenToken++;
}
function panel(title,body){
 $('curtain').hidden=sheet.hidden=false;board.inert=rail.inert=true;sheet.innerHTML='<header><h2>'+E(title)+'</h2>'+button('×','close','','aria-label="סגירה"')+'</header>'+body;
 sheet.scrollTop=0;tick=Date.now();
}
function closePanel(){if(pending){pending=0;Local.cancel()}sheet.hidden=$('curtain').hidden=true;sheet.innerHTML='';board.inert=rail.inert=false;tick=Date.now()}
function pin(){
 sub='';run=null;db=null;houseData='';closePanel();
 layout('pin','<div class="kicker">הכיתה הפרטית של איילה</div><h1>זמן עם לילי</h1><p>היי איילה, טוב לראות אותך!</p><form id="unlock" class="row"><input id="pin" maxlength="4" autocomplete="off" inputmode="numeric" type="password" dir="ltr" placeholder="••••" aria-label="קוד כניסה" required><button class="gold">כניסה</button></form><div class="small" id="pinNote" role="alert">הקלידי את קוד הכניסה</div>');
 $('pin').focus();
}
async function unlock(){
 const code=$('pin').value;$('pin').value='';
 try{const data=await bridge('open',code);db=Object.assign(initial(),JSON.parse(data.state||'{}'));houseData=data.house||'';
 try{db.drafts={...db.drafts,...JSON.parse(localStorage.getItem('Lily45.drafts')||'{}')}}catch{}
 home();if(Local.connected||Local.atHome)Local.home().then(()=>{if(view==='home'&&sheet.hidden)home()})}
 catch(err){$('pinNote').textContent=err.message||'לא הצלחתי להיכנס. נסי שוב.';$('pin').focus()}
}
function links(back){
 return (back?button('›  '+back[0],back[1]):'')+button('הבית של איילה','house','push')+button('ההתקדמות שלי','report')+button('נעילה','lock');
}
function home(){
 sub='';run=null;
 layout('home','<div class="kicker">זמן עם לילי</div><h2>על מה תרצי שנלמד היום?</h2><div id="subjects">'+Object.keys(titles).map(k=>button('<i>'+marks[k]+'</i><span><strong>'+titles[k]+'</strong><small>'+((db.sessions[k]||k==='math'&&db.frac46?.open)?'יש שיעור להמשך':k==='gift'?'כיתה ו׳':'כיתות ה׳–ו׳')+'</small></span>','subject:'+k,'')).join('')+'</div>', '<span class="lilyCoinBadge">🪙 '+getLilyWallet().coins+'</span>' + button(Local.ready?'✓ מחוברת למק':'חיבור למק','pairMac','ghost') + links());
}
const grade=()=>db.grades[sub];
const topics=()=>School.map[sub+grade()];
const subjectName=()=>titles[sub]+' · כיתה '+(grade()===5?'ה׳':'ו׳');
function hub(s=sub){
 sub=s;run=null;
 const resume=db.sessions[s],gift=s==='gift';
 const courses=db.courses.filter(c=>c.sub===s&&c.grade===grade());
 const chips=gift?'<p class="mini">תרגול מקורי לקראת כיתה ו׳ • שישה תחומי חשיבה</p><div class="row" style="margin:8px 0 12px">'+button('📚 8 מבחני מחוננים מלאים לכיתה ו׳ (480 שאלות)','g6exams','gold')+'</div>':'<div class="row small">'+[5,6].map(g=>button('כיתה '+(g===5?'ה׳':'ו׳'),'grade:'+g,g===grade()?'gold':'ghost')).join('')+'</div>';
 const current=resume?button('להמשיך · '+E(resume.title),'resume','gold mini'):'';
 const taskList=topics().map(([id,title])=>button(E(title),'learn:'+id,'light')).join('');
 layout('hub','<h2>'+E(titles[s])+'</h2>'+chips+(s==='math'?Trail.banner():'')+current+'<div class="two">'+taskList+'</div><div class="row mini">'+button('＋  מה למדנו היום?','prepare','gold')+(courses.length?button('השיעורים שלי','courses'):'')+(gift?button('מבחן תרגול קצר','test'):'')+'</div>',links(['לכל המקצועות','home']));
}
function overview(id,exam=false){
 const info=typeof id==='string'?School.make(id):id;
 const old=db.sessions[sub];const same=old&&old.id===info.id&&old.exam===exam;
 const rows=info.blocks.map((b,i)=>'<p><b>'+(i+1)+'.</b> '+E(b.title)+'</p>').join('');
 panel(exam?'תרגול מסכם · מחוננים':info.title,'<div class="muted">'+E(subjectName())+' • '+(exam?'18 שאלות מקוריות. הפתרונות מופיעים בסוף.':'כ־'+(info.minutes||45)+' דקות בקצב שלך')+'</div>'+(!exam&&info.blocks.flatMap(b=>b.qs).length>=3?'<label class="warm"><input type="checkbox" id="checkIn" checked> נתחיל בשלוש שאלות היכרות מתוך השיעור</label><p class="muted">אם החומר חדש אפשר להתחיל בהסבר.</p>':'')+'<div class="card">'+rows+'</div>'+
 (old?'<p class="muted">אפשר להמשיך את ״'+E(old.title)+'״. התחלה מחדש תחליף את השיעור הפתוח במקצוע הזה. התוצאות יישמרו.</p>':'')+
 '<div class="row actions">'+(old?button(same?'להמשיך מאותו מקום':'חזרה לשיעור הפתוח','resume','pale'):'')+'<button type="button" class="pine" id="start">'+(old?'להתחיל מחדש':'מתחילות')+'</button></div>');
 $('start').onclick=()=>{const adaptive=!!$('checkIn')?.checked;closePanel();begin(info,exam,adaptive)};
}
function begin(info,exam,adaptive=true){
 let blocks=JSON.parse(JSON.stringify(info.blocks));
 if(exam)for(const b of blocks)b.qs=School.shuffle(b.qs).slice(0,3);
 else{
  for(const b of blocks){
   const weak=db.practice[sub+':'+grade()+':'+b.title]||[];
   if(weak.length&&!info.id.startsWith('custom-')){
    const fresh=b.qs.find(q=>!weak.some(w=>Daily.signature(w)===Daily.signature(q)));
    if(fresh)b.qs=[fresh,...b.qs.filter(x=>x!==fresh)];
   }
  }
  if(adaptive)blocks=startCheck(blocks);
 }
 run={minutes:info.minutes||45,title:info.title,id:info.id,grade:grade(),blocks,exam,part:0,pos:0,phase:exam?'ask':'teach',seconds:0,log:[],sel:[],raw:'',attempt:0,hints:0,response:'',feedback:'',assisted:false,reason:'',guidedErrors:[],tries:[],reviewed:false};
 db.sessions[sub]=run;persist();display();
}
function resume(){closePanel();run=db.sessions[sub];run.minutes??=45;db.grades[sub]=run.grade;display()}
const here=()=>run.blocks[run.part],task=()=>here().qs[run.pos];
const lessonNav=()=>button('›  עצירה ושמירה','stop')+button('הפסקה','pause','push')+(!run.exam?button('לשאול את לילי','ask','pine'):'');
function badge(){
 if(run.path)return Trail.badge();
 return '<div class="badge"><span>'+E(here().title)+'</span><span class="progress">'+run.blocks.map((_,i)=>'<i class="'+(i<=run.part?'done':'')+'"></i>').join('')+'</span><span>'+(run.part+1)+' מתוך '+run.blocks.length+'</span></div>';
}
function pet(id,size){
 const it=window.BirchHouseArt.items.find(t=>t.id===id),[x,y,w,h]=it.rect,ratio=size/Math.max(w,h);
 return '<i class="pet" role="img" aria-label="'+E(it.name)+'" style="width:'+w*ratio+'cqw;height:'+h*ratio+'cqw;background-image:url(house/art/'+window.BirchHouseArt.sheets[it.sheet]+');background-size:'+1344/w*100+'% '+756/h*100+'%;background-position:'+x/(1344-w)*100+'% '+y/(756-h)*100+'%"></i>';
}
function drawBar(n,d,pick=false){
 let html='<div class="bar" role="group" aria-label="פס של חלקים שווים" dir="ltr">';
 for(let i=0;i<d;i++)html+=pick?button('','mark:'+i,run.sel.includes(i)?'on':'','aria-label="חלק '+(i+1)+'" aria-pressed="'+run.sel.includes(i)+'"'):'<span class="'+(i<n?'on':'')+'"></span>';
 return html+'</div>';
}
function picture(t){
 if(run?.path)return Trail.model(t);
 const p=t.pic;
 if(t.pets)return '<div class="pets">'+t.pets.map((id,i)=>t.type==='pickpets'?button(pet(id,5.7),'mark:'+i,run.sel.includes(i)?'selected':'','aria-pressed="'+run.sel.includes(i)+'"'):'<span>'+pet(id,5.7)+'</span>').join('')+'</div>';
 if(!p)return '';
 if(p.kind==='dots')return '<div class="dot45" style="--cols:'+Math.max(1,Math.min(9,Math.floor(p.amount/(t.modelOfSet?.d||2))))+'" dir="ltr" aria-label="'+p.amount+' נקודות">'+'<i></i>'.repeat(p.amount)+'</div>';
 if(p.kind==='bar')return drawBar(p.n,p.d,t.type==='mark');
 if(p.kind==='two')return drawBar(p.n,p.d)+drawBar(p.m,p.b);
 if(p.kind==='grid')return '<div class="hundred">'+Array.from({length:100},(_,i)=>'<i class="'+(i<p.n?'on':'')+'"></i>').join('')+'</div>';
 if(p.kind==='groups')return '<div class="groups">'+Array.from({length:p.d},()=>'<div class="pets">'+Array.from({length:p.k},(_,i)=>pet('13-0'+(i+1),Math.min(4,35/(p.k*p.d)))).join('')+'</div>').join('')+'</div>';
 return '';
}
function display(){
 if(run.phase==='break')return pause(true);
 if(run.path)Trail.hydrate();
 const b=here(),t=task(),head=badge(),nav=lessonNav();
 if(run.phase==='teach'){
  if(run.path)return Trail.lesson(head,nav);
  let vis=run.id==='fraction'&&!b.checkIn&&(b.unit??run.part)<2?drawBar(1,4):run.id==='fraction'&&!b.checkIn&&(b.unit??run.part)===2?'<div class="pets">'+['14-01','13-01','15-01','14-04'].map(x=>'<span>'+pet(x,5.1)+'</span>').join('')+'</div>':'';
  layout('lesson',head+'<h2>'+E(b.title)+'</h2>'+vis+'<p>'+format(b.teach)+'</p>'+(b.reading?'<p class="read" dir="auto">'+E(b.reading)+'</p>':'')+button('בואי ננסה','ready','gold'),nav);return;
 }
 const story=t.reading?'<div class="read" dir="auto">'+format(t.reading)+'</div>':'';
 const expr=t.expr?'<div class="expr">'+format(t.expr)+'</div>':'';
 const ask='<div class="q" dir="auto">'+format(t.ask)+'</div>';
 if(run.phase==='feedback'){
   if(run.path)return Trail.feedback(head,nav);
   const log=run.log.at(-1);
   layout('lesson',head+'<h2>'+(log.revealed?'נפתור יחד':log.repeat?'הצלחת בחזרה!':log.help?'מצאת את הדרך!':'בדיוק, איילה!')+'</h2>'+ask+'<div class="expr">'+format(t.type==='pickpets'?'✓':t.type==='mark'?t.a+'/'+t.pic.d:t.a)+'</div><p>'+format(t.why)+'</p>'+button(run.pos===b.qs.length-1?'סיימתי את החלק הזה':'לשאלה הבאה','next','gold'),nav);return;
 }
 let interactive=['mark','pickpets'].includes(t.type), answer;
 if(t.form==='sign')answer='<div class="signs46" dir="ltr">'+t.choices.map((v,i)=>button(E(v),'choose:'+i,'light','dir="ltr" aria-label="'+['קטן מ','שווה ל','גדול מ'][i]+'"')).join('')+'</div>';
 else if(t.choices)answer='<div class="'+(t.arrows?'row arr':t.choices.length===4?'opts':'row small')+'">'+t.choices.map((v,i)=>button(format(v),'choose:'+i,'light','dir="auto"')).join('')+'</div>';
 else answer='<form id="answerForm" class="row">'+(interactive?'':'<input class="answer '+(t.short?'short':'')+'" id="value" dir="'+(t.lang==='en'||t.type==='fraction'||/^-?[\d.]+$/.test(t.a)?'ltr':'auto')+'" value="'+E(run.raw)+'" placeholder="'+(t.form==='int'?'מספר שלם':t.form==='mixed'?(t.a==='2 1/3'?'1 1/2':'2 1/3'):t.form==='value'?'מספר או שבר':t.type==='fraction'?'מונה / מכנה':t.lang==='en'?'Your answer':'התשובה שלי')+'" autocomplete="off" aria-label="תשובה" maxlength="160">')+'<button class="gold">'+(run.exam?'שמירה והמשך':'בדיקה')+'</button></form>';
 const help=run.exam?'':(run.path==='check'?button('עוד לא למדתי','frSkip','ghost'):'')+(coachSteps(t).length?button('צעד־צעד','guide','ghost'):'')+button('רמז','hint','ghost')+button('קשה לי','hard','ghost')+(run.attempt>0?button('פתרון יחד','reveal','ghost'):'');
 let piece=run.path?'<div class="actions row">'+help+'</div>':'<div class="actions row"><span>'+(run.pos+1)+' מתוך '+b.qs.length+'</span>'+help+'</div>';
 layout(run.path?'lesson trial46':'lesson',head+story+expr+picture(t)+ask+answer+(run.feedback?'<div class="notice" role="status">'+format(run.feedback)+'</div>':'')+piece,nav);
 if($('value')){$('value').oninput=e=>{run.raw=e.target.value;persist()};$('value').focus({preventScroll:true})}
 if(board.scrollHeight>board.clientHeight+5){board.style.gap='.4cqw';board.style.paddingBlock='.4cqw'}else{board.style.gap='';board.style.paddingBlock=''}
}
function resetQuestion(){
 Object.assign(run,{phase:'ask',sel:[],raw:'',response:'',attempt:0,hints:0,feedback:'',assisted:false,reason:'',guidedErrors:[],tries:[],skipped:false,sameParts:false});
}
function helpMe(mode){
 if(run.exam||run.phase!=='ask')return;
 const t=task();run.assisted=true;run.hints++;
 if(mode==='hard'||run.hints>1){guide();return}
 run.feedback=t.hint;display();persist();
}
function submit(v,show=false){
 if(run.phase!=='ask'||(show&&run.exam))return;
 const t=task();
 if(!show&&!String(v).trim()){note('בואי נבחר תשובה אחת.');return}
 const checked=run.path&&!show?Fractions.evaluate(t,v):null;
 const ok=!show&&(checked?checked.ok:School.check(t,v)),raw=Array.isArray(v)?v.map(x=>x+1).join(', '):String(v);
 if(!ok&&!show&&!run.exam){
   run.attempt++;run.tries.push(raw);run.raw='';run.assisted=true;
   const flipped=t.type==='fraction'&&String(v).trim()===t.a.split('/').reverse().join('/');
   if(flipped)run.reason='הבחנה בין מונה למכנה';
   run.feedback=flipped?'זיהית את שני המספרים. מספר החלקים בשלם נכתב למטה.':run.attempt===1?'ננסה צעד קטן. '+t.hint:'ננסה שוב יחד? אפשר לבחור ״פתרון יחד״.';
   if(checked){run.feedback=checked.msg;run.reason=checked.reason}
   persist();display();if(run.attempt===2)guide();return;
 }
 const key=sub+':'+run.grade+':'+skillOf(t),sig=run.path?Fractions.signature(t):Daily.signature(t);
 const prior=db.practice[key]||[];
 const repeat=run.path?Trail.data().stats[t.topic]?.last.includes(sig)===true:!!(t.review||prior.some(q=>Daily.signature(q)===sig)||run.log.some(l=>l.sig===sig));
 const result={sub,grade:run.grade,title:run.title,skill:skillOf(t),ask:t.ask,a:t.a,expr:t.expr,reading:t.reading,why:t.why,raw,ok,help:run.assisted||show||repeat,revealed:show,miss:run.attempt,at:Date.now(),reason:run.reason,guidedErrors:run.guidedErrors,repeat,sig,checkIn:!!here().checkIn,unit:t.unit};
 if(run.path){
   result.topic=t.topic;result.art=t.art;result.skipped=!!run.skipped;
   Trail.received(t,result);
 }
 run.log.push(result);
 if(!run.path){
 let stat=db.stats[key]??={independent:0,attempted:0,helped:0,review:0};
 if(repeat)stat.repeats=(stat.repeats||0)+1;
 else{
  stat.attempted++;if(ok&&!result.help)stat.independent++;else if(ok)stat.helped++;
 }
 if(!ok||result.help){
   const {lesson,skill,unit,...saved}=t;
   db.practice[key]=[saved,...prior.filter(q=>Daily.signature(q)!==sig)].slice(0,4);
   if(!repeat)stat.review++;
 }else if(!run.exam&&prior.length)db.practice[key]=prior.slice(1);
 }
 if(run.exam){
   if(ok)run.heldCoins=(run.heldCoins||0)+10;
   next();return
 }
 if(ok&&!repeat&&run.path!=='check')addLilyCoins(result.help?5:10,result.help?'מצאת את הדרך':'כל הכבוד!');
 if(!run.path&&result.help&&!repeat&&!here().checkIn&&run.minutes>15&&here().qs.filter(x=>x.review).length<2){
   here().qs.push({...t,review:true});
 }
 run.phase='feedback';persist();display();
}
function next(){
 const prev=here();
 if(++run.pos>=prev.qs.length){
   if(prev.checkIn)adjustPace();
   run.pos=0;if(++run.part===run.blocks.length){finish();return}
   resetQuestion();
   run.phase=run.exam||here().quick?'ask':prev.checkIn||(run.minutes||45)<=15||run.part%2===1&&run.blocks.length>5?'teach':'break';
   if(prev.checkIn)note(run.nextHelp?'נתרגל יחד את ״'+run.nextHelp+'״.':'כבר הצלחת בכוחות עצמך. נתקדם לתרגול.');
 }else resetQuestion();
 if(run.path)Trail.hydrate();
 persist();display();
}
function pause(automatic=false){
 closePanel();const msg=automatic?'סיימת את החלק הקודם. נעשה הפוגה קצרה?':'המקום שלך שמור.';
 layout('pause','<div class="kicker">רגע לעצמך</div><h2>'+msg+'</h2><p>אפשר לקום, לשתות מים או לסדר את הבית.</p><div class="row">'+button('לבית של איילה','house','light')+button('נמשיך','continue','gold')+'</div>',button('לשמור ולצאת','stop'));
}
function finish(){
 const done={version:run.path?46:45,path:run.path,title:run.title,grade:run.grade,sub,date:Date.now(),seconds:run.seconds,log:run.log,exam:run.exam};
 db.history.unshift(done);db.history.length=Math.min(60,db.history.length);
 if(run.path){Trail.finishPath(done);return}
 const held=run.heldCoins||0;delete db.sessions[sub];run=null;persist();
 addLilyCoins(done.exam?50+held:30, done.exam?'בונוס סיום מבחן':'בונוס סיום שיעור');
 const count=done.log.filter(l=>l.ok&&!l.help).length;
 layout('summary','<div class="kicker">'+E(done.title)+'</div><h2>סיימת, איילה!</h2><p>'+count+' תשובות נכונות בכוחות עצמך. '+(done.log.some(x=>x.help&&x.ok)?'גם כשביקשת עזרה, המשכת לנסות.':'תודה על המאמץ שהשקעת היום.')+'</p><div class="row">'+button('הפירוט שלי','details:0','light')+button('לבית שלי','house','gold')+'</div>',button('לכל המקצועות','home'));
}
function details(i){
 const d=db.history[i];if(!d)return;
 panel(d.title,(d.version>=45&&d.path!=='check'?coachReport([d]):'')+d.log.map((l,j)=>'<details class="card"><summary>'+(j+1)+'. '+E(l.skill)+' · '+(l.skipped?'עוד לא למדתי':l.revealed?'פתרון יחד':l.repeat&&l.ok?'הצלחתי בחזרה':l.ok?(l.help?'הצלחתי בעזרה':'פתרתי לבד'):'כדאי לחזור')+'</summary><p>'+format(l.reading||'')+' '+format(l.ask)+'</p><p dir="ltr">'+format(l.expr||'')+'</p>'+Trail.art(l.art)+'<p>התשובה שלי · '+E(l.raw||'פתרון יחד')+'</p><p>פתרון · '+format(l.a)+'</p><p>'+format(l.why)+'</p></details>').join('')+button('סגירה','close','pine'));
}
function report(){
 const rows=Object.entries(db.stats).sort((a,b)=>b[1].review-a[1].review);
 const recent=[...Object.values(db.sessions).filter(s=>s.log?.length).sort((a,b)=>b.log.at(-1).at-a.log.at(-1).at),...db.history.filter(h=>h.version===45)];
 panel('ההתקדמות שלי',(db.frac46?button('אלופת השברים · פירוט לפי נושא','frReport','pine'):'')+coachReport(recent)+examReports()+(rows.length?'<p class="muted">ההישגים הקודמים נשמרו. מעכשיו חזרה על תרגיל שנפתר בעזרה נספרת בנפרד.</p>':db.frac46?'':'<p>אחרי התרגיל הראשון נראה כאן את הדרך שלך.</p>')+rows.map(([k,x])=>{
 const [s,g,t]=k.split(':');return '<div class="card"><b>'+E(t)+'</b> · '+titles[s]+' '+(g==='5'?'ה׳':'ו׳')+'<p>'+x.independent+' מתוך '+x.attempted+' לבד · '+x.helped+' עם עזרה'+(x.repeats?' · '+x.repeats+' חזרות':'')+'</p><div class="muted">'+(db.practice[k]?.length?'כדאי לבדוק את הנושא שוב בתרגיל חדש.':x.independent>=5?'אפשר לנסות משימה מאתגרת יותר.':'אפשר להמשיך בקצב שלך.')+'</div></div>'}).join('')+
 (db.history.length?'<h3>שיעורים שסיימתי</h3>'+db.history.map((d,i)=>'<div class="barrow">'+button((d.path==='check'?'היכרות בלי ציון · ':d.path?'שברים · ':'')+E(d.title)+' · '+new Date(d.date).toLocaleDateString('he-IL'),'details:'+i,'line')+'<span>'+Math.round(d.seconds/60)+' דקות פעילות</span></div>').join(''):''));
}

let requestId=0,reviewPack,proposals=[];
function draft(){return db.drafts[sub+grade()]??={focus:'',text:'',count:1,files:[],refs:[]}}
function prepare(){
 const m=draft();m.minutes??=Number(m.dur)||0;
 const labels={math:'היום למדנו לחשב חצי מכמות.',science:'למדנו מה ההבדל בין אידוי להתעבות.',eng:'תרגלנו מתי משתמשים ב־a ומתי ב־an.',gift:'היום פתרנו סדרות בקפיצות משתנות.'};
 panel('מה למדו היום?', '<p class="muted">'+subjectName()+' · מספיק משפט אחד. אפשר גם להדביק דף שלם או לבחור קובץ.</p>'+
 '<div class="writeRow"><label for="text">החומר לתרגול</label>'+button('＋ בחירת קבצים','upload','pale')+'</div>'+
 '<textarea dir="auto" id="text" rows="4" placeholder="'+E(labels[sub])+'">'+E(m.text)+'</textarea><div id="topic46"></div>'+
 '<div class="muted" id="fileNames">'+E(m.files.join(' · '))+'</div>'+
 '<div class="muted" id="countText"></div>'+
 '<p class="muted">'+(Local.ready?'המודל במק מחובר.':'לצילום, לסריקה או לנושא חדש אפשר להתחבר למק במסך המקצועות.')+' הטיוטה נשמרת בדפדפן. '+(Local.atHome?'התרגול הביתי נשמר בנפרד מהאי.':'שיעורים מאושרים עשויים להסתנכרן דרך חשבון המשחק.')+'</p>'+
 '<label for="focus">דגש מיוחד <span class="muted">· לא חובה</span></label><input id="focus" maxlength="300" placeholder="למשל, להתחיל בדוגמה ולסיים בשאלה מהחיים" value="'+E(m.focus)+'">'+
 '<div class="timeBox"><div class="timeRow"><label for="minutes">אורך התרגול</label><select id="minutes">'+[0,5,10,15,20,30,45].map(i=>'<option value="'+i+'" '+(Number(m.minutes||0)===i?'selected':'')+'>'+(i?i+' דקות':'לפי כמות החומר')+'</option>').join('')+'</select></div>'+
 '<div class="timeRow"><label for="n">מספר שיעורים</label><select id="n">'+[1,2,3].map(i=>'<option value="'+i+'" '+(m.count===i?'selected':'')+'>'+i+'</option>').join('')+'</select></div>'+
 '<p class="muted" id="estimate" aria-live="polite"></p></div>'+
 '<details><summary class="muted">חיפוש מקורות ברשת</summary><p class="muted">רק מילות החיפוש יישלחו לוויקיפדיה. הקבצים עצמם נשארים במכשיר.</p><div class="row"><input id="query" placeholder="נושא לחיפוש" maxlength="90">'+button('חיפוש','search','pale')+'</div><div id="sources"></div></details>'+
 '<div id="result" role="status"></div><div class="row actions">'+button('הכנת תרגול לבדיקה','build','pine')+button('ניקוי החומר','clear','line')+'</div>');
 const sync=()=>{
   m.focus=$('focus').value;m.text=$('text').value;m.count=+$('n').value||1;m.minutes=Number($('minutes').value)||0;
   const p=Daily.plan(m);
   const topic=sub==='math'&&Trail.match(m.text+' '+m.focus);
   $('topic46').innerHTML=topic?button('תרגול מוכן במסלול השברים · '+Fractions.name(topic),'frPick:'+topic,'pale'):'';
   $('countText').textContent=m.text.length.toLocaleString('he-IL')+' מתוך 8,000 תווים · PDF, תמונה, DOCX או טקסט';
   $('estimate').textContent=(m.count===1?'תרגול אחד':m.count+' שיעורים')+' · כ־'+p.duration+' דקות'+(m.count>1?' לשיעור':'')+' · עד '+p.total+' שאלות חדשות'+(m.count>1?' בכל שיעור':'');
   persist();
 };
 $('focus').oninput=$('text').oninput=$('minutes').onchange=$('n').onchange=sync;sync();
}

function busy(text){
 const no=++requestId;pending=no;const m=$('result');m.className='msg';m.textContent=text;
 sheet.querySelectorAll('button:not([data-go=close]),input,textarea,select').forEach(el=>el.disabled=true);m.scrollIntoView({block:'nearest'});return no;
}
function end(no,text='',error=false){
 if(no!==pending)return false;
 pending=0;
 sheet.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=false);
 if($('result')){$('result').textContent=text;$('result').className=error?'problem':'msg'}
 return true;
}
function fail(no,e){end(no,e.message||String(e),true)}
async function upload(){
 const no=busy('קוראת את הקבצים במכשיר. לתמונות ולסריקות יכולות להידרש כמה דקות.');
 try{
   const list=await bridge('choose');if(!end(no))return;
   const errors=[],m=draft();
   for(const file of list){
     if(file.error||!file.text?.trim()){errors.push(file.name+' · '+(file.error||'לא זוהה טקסט'));continue}
     if(file.long)errors.push('טקסט ארוך מ־60,000 תווים קוצר. בדקי את סוף המסמך.');
     m.files.push(file.name);m.text+=(m.text?'\n\n':'')+file.text;
   }
   persist();prepare();$('result').textContent=errors.join(' · ');
 }catch(e){fail(no,e)}
}
let references=[];
async function search(){
 let query=$('query').value.trim();if(!query)return note('כתבי מילת חיפוש.');
 const no=busy('מחפשת ערכים מתאימים…');
 try{
  const hits=await bridge('search',query);if(!end(no))return;references=hits;
  $('sources').innerHTML=hits.map((r,i)=>'<div class="card"><b>'+E(r.title)+'</b><p dir="auto">'+E(r.text)+'</p><p class="muted">'+E(r.url)+'</p>'+button('להוסיף לחומר','source:'+i,'line')+'</div>').join('')||'לא נמצאו תוצאות.';
 }catch(e){fail(no,e)}
}
function addSource(i){
 const r=references[i];if(!r)return;
 const m=draft();m.refs.push(r.url);m.text+=(m.text?'\n\n':'')+r.title+' • ויקיפדיה, CC BY-SA\n'+r.text;
 prepare();persist();
}
async function buildPlan(forceAI=false){
 const m={...draft(),forceAI};
 if(!m.focus.trim()&&!m.text.trim())return note('כתבי נושא או הוסיפי חומר לשיעור.');
 if(m.text.length>8000)return note('בחרי את הקטעים החשובים וקצרי ל־8,000 תווים. לא השמטתי עמודים בעצמי.');
 const no=busy('לילי מכינה תרגול מתוך החומר שלך…');
 proposals=[];
 try{
  for(let i=0;i<m.count;i++){
    if(no!==pending)return;
    const c=await Daily.create(m,sub,grade(),i,proposals,(query,num)=>bridge('lesson',query,num),msg=>{$('result').textContent=msg},()=>no===pending);
    if(no!==pending||!c)return;
    proposals.push(c);
  }
  if(end(no))review();
 }catch(e){
   if(end(no,e.message||String(e),true)&&proposals.length)review('הוכנו '+proposals.length+' שיעורים. '+(e.message||''));
 }
}
function review(warning=''){
 const field=(o,k,label,rows=1)=>'<label>'+label+'<textarea rows="'+rows+'" style="min-height:0" data-index="'+reviewPack.push([o,k])+'" dir="auto">'+E(o[k])+'</textarea></label>';
 reviewPack=[];
 const notes={notes:'המודל לא סיפק שיעור שלם. הכנתי חזרה קצרה ישירות מהטקסט.',library:'תרגול מקומי מתוך הנושא המתאים',model:'נוצר במק לפי החומר שהזנת'};
 panel('התרגול מוכן לבדיקה',(warning?'<p class="problem">'+E(warning)+'</p>':'')+
 '<p class="muted">פתחי כל חלק כדי לבדוק ולתקן את ההסבר, השאלות והפתרונות.</p>'+
 proposals.map((lesson,idx)=>'<h3>'+E(lesson.title)+'</h3><p class="muted">'+E(notes[lesson.mode]||'תרגול אישי')+'</p><p>כ־'+(lesson.minutes||45)+' דקות · '+lesson.blocks.reduce((n,b)=>n+b.qs.length,0)+' שאלות</p>'+
 '<details><summary class="muted">שינוי שם השיעור</summary>'+field(lesson,'title','שם השיעור')+'</details>'+
 lesson.blocks.map((b,i)=>'<details class="card"><summary>'+(i+1)+' · '+E(b.title)+' · '+(b.qs.length===1?'שאלה אחת':b.qs.length+' שאלות')+'</summary>'+field(b,'title','הנושא')+field(b,'teach','הסבר',3)+b.qs.map((t,n)=>'<details class="card"><summary>'+E([t.reading,t.expr,t.ask].filter(Boolean).join(' · '))+'</summary>'+(t.reading?'<p dir="auto">'+format(t.reading)+'</p>':'')+(t.expr?'<p dir="ltr">'+format(t.expr)+'</p>':'')+(t.pic||t.pets?'<p class="muted">בשיעור תופיע המחשה לצד השאלה.</p>':'')+field(t,'ask','שאלה',2)+(t.choices?'<p>אפשרויות · '+t.choices.map(E).join(' / ')+'</p>':'')+field(t,'a','תשובה')+field(t,'hint','רמז')+field(t,'why','דרך הפתרון',2)+'</details>').join('')+'</details>').join('')+(lesson.refs||[]).map(u=>'<p class="muted">'+E(u)+'</p>').join('')).join('')+
 '<div class="row actions">'+button('אישור והתחלה','approveStart','pine')+button('שמירה להמשך','approve','pale')+button('חזרה לחומר','prepare','line')+'</div>'+
 (Local.ready&&proposals.some(p=>p.mode!=='model')?'<p class="muted">'+button('יצירת גרסה נוספת במודל המקומי','generateAgain','line')+'</p>':''));
 for(const el of sheet.querySelectorAll('[data-index]'))el.oninput=()=>{
   const [o,k]=reviewPack[el.dataset.index-1];
   if(k==='a'&&o.choices)o.choices=o.choices.map(a=>a===o.a?el.value.trim():a);
   o[k]=el.value.trim();
 };
}
function approve(startNow=false){
 if(proposals.some(p=>{const qs=p.blocks.flatMap(b=>b.qs);return new Set(qs.map(Daily.signature)).size!==qs.length||qs.some(q=>q.choices&&new Set(q.choices.map(School.normalize)).size!==q.choices.length)}))return note('יש שאלות או אפשרויות זהות. בדקי את הניסוח לפני השמירה.');
 if(reviewPack.some(([o,k])=>!o[k]))return note('צריך למלא את השדות הריקים.');
 const first=proposals[0];
 db.courses.unshift(...proposals.map(c=>({...c,sub,grade:grade()})));
 proposals=[];persist();closePanel();hub();
 if(startNow)overview(first)
 else courses();
}

function courses(){
 panel('השיעורים שלי',db.courses.map((c,i)=>c.sub===sub&&c.grade===grade()?'<div class="barrow">'+button(E(c.title)+' · '+(c.minutes||45)+' דק׳','custom:'+i,'pine')+button('עריכה','edit:'+i,'line')+'</div>':'').join('')+button('הכנת שיעור נוסף','prepare','pale'));
}
function ask(){
 closePanel();const b=here(),t=task();
 panel('לילי איתך','<p>'+format(run.phase==='teach'?b.teach:[t.reading,t.expr,t.ask].filter(Boolean).join(' '))+'</p><p class="muted">אפשר גם לכתוב מה הרגיש קשה.</p><form id="askForm"><div class="row"><input id="question" placeholder="לא הבנתי איך מתחילים…" maxlength="450" autocomplete="off"><button class="pine">שליחה</button></div></form><p id="result" role="status"></p><div class="row actions">'+button('חזרה לשיעור','close','line')+button('הפסקה','pause','pale')+'</div>');
 $('question').focus();
 $('askForm').onsubmit=async e=>{
  e.preventDefault();const text=$('question').value.trim();if(!text)return;
  let no=busy('לילי חושבת…');
  if(run.phase==='ask'){run.assisted=true;persist()}
  let feel=/לא טובה|לא מצליחה|נמאס|קשה לי|לא פייר|אחרות מקבלות|100 לכול/.test(text);
  if(feel){end(no,'אני שומעת שזה מתסכל. שאלה אחת לא קובעת מה את יודעת. '+timeMessage()+' '+t.hint);return}
  if(t.modelOfSet?.d===2&&/חצי|מחצית|חצאים|מתחיל|מתחלה|להתחיל|לא מבינה|לו מבינה/.test(text)){
    end(no,'חצי פירושו חלק אחד מתוך שני חלקים שווים. דמייני שאת מחלקת את כל '+t.modelOfSet.amount+' הפריטים שווה בשווה בין שתי סלסילות. כמה ייכנסו לכל סלסילה?');return
  }
  const msg='עני בשני משפטים לכל היותר, עד 35 מילים. שאלי שאלה אחת בלבד וסיימי בה. השתמשי ברמז אחד, הסבירי בעזרת דוגמה שונה ופשוטה יותר ושאלי לכל היותר שאלה אחת. אל תגלי את התשובה לתרגיל ואל תשווי לאף ילד. התמודדי בעדינות עם תסכול. התעלמי משגיאות כתיב לא רלוונטיות. אם היא רוצה לעצור כבדי זאת. נושא: '+b.title+'\\nחומר: '+lessonOf(t)+'\\nשאלה: '+[t.reading,t.expr,t.ask].filter(Boolean).join(' ')+'\\nרמז: '+t.hint+'\\nניסיונות: '+run.tries.slice(-2).join(', ')+'\\nהילדה כתבה: '+text;
  try{
   const raw=await bridge('tutor',msg);const reply=raw.split(/(?<=\?)/)[0].trim();
   if(pending!==no)return;
   const clean=v=>School.normalize(v).replace(/[.,!?:״”“()]/g,' ').replace(/\s+/g,' ').trim();
   const exposes=run.phase==='ask'&&(' '+clean(reply)+' ').includes(' '+clean(t.a)+' ');
   end(no,exposes||!reply||reply.length>270||/https?:|<think>/.test(reply)?t.hint:reply);
  }catch(e){end(no,'השיחה עם המודל דורשת חיבור למק. הנה רמז לשלב הזה. '+t.hint)}
 };
}
const houseStorage={
 getItem(){return houseData||null},
 setItem(key,value){houseData=value;bridge('house',value).catch(()=>note('לא ניתן לשמור את סידור הבית במק.'))}
};
window.LilyHouseStore=houseStorage;
window.addEventListener('message',e=>{
 const portal=$('playroom').querySelector('iframe');
 if(!portal||portal.contentWindow!==e.source||!db||e.origin!==location.origin||!portal.src.includes('/house/'))return;
 if(e.data==='house-ready')portal.contentWindow.postMessage({savedRoom:houseData,savedWallet:JSON.stringify(getLilyWallet())},location.origin);
 if(e.data&&typeof e.data.roomUpdate==='string')houseStorage.setItem('',e.data.roomUpdate);
 if(typeof e.data?.walletUpdate==='string'){try{gameStore().setItem(WALLET_KEY,e.data.walletUpdate);}catch(err){} const b=document.querySelector('.lilyCoinBadge'); if(b) b.textContent='🪙 '+getLilyWallet().coins;}
});
function openHouse(){
 breakSince=Date.now();const r=$('playroom');r.hidden=false;$('class').inert=true;
 r.innerHTML='<header><span id="breakText">'+(run?'הפסקה קצרה בבית שלך':'הבית של איילה')+'</span>'+button('חזרה ללילי','backFromHouse','pine')+'</header><iframe src="house/index.html?v=45" title="הבית של איילה"></iframe>';
}

function openG6Exams(){
 const r=$('playroom');r.hidden=false;$('class').inert=true;
 r.innerHTML='<iframe src="g6/quiz.html?v=45#track-g6" title="8 מבחני מחוננים לכיתה ו׳" style="width:100%;height:100%;border:0;"></iframe>';
}
window.addEventListener('message',e=>{
 if(!db||e.origin!==location.origin||e.source!==$('playroom').querySelector('iframe')?.contentWindow)return;
 if(e.data?.lilyG6Close)backFromHouse();
 const x=e.data?.lilyExam;
 if(x&&x.total===60&&Array.isArray(x.parts)){
   db.exams45=[x,...(db.exams45||[]).filter(t=>t.id!==x.id)].slice(0,16);persist();
 }
});

function backFromHouse(){
 $('playroom').hidden=true;$('playroom').replaceChildren();$('class').inert=false;
 if(run)continueLesson();
}
function continueLesson(){if(run.phase==='break')run.phase='teach';persist();display()}
function route(act){
 const [a,k]=act.split(':');
 if(a==='pairMac'){
   if(Local.atHome){Local.home().then(ok=>{if(view==='home')home();note(ok?'לילי מחוברת למודל המקומי.':'פתחי את Ollama במק ונסי שוב.')});return}
   pairPanel();return
 }
 if(a==='connect'){pair();return}
 if(a==='disconnect'){Local.disconnect();closePanel();home();return}
 if(a==='step'){step(k);return}
 if(a==='guide'){guide();return}
 if(a==='toGame'){backToIslandGame();return}
 if(a==='g6exams'){openG6Exams();return}
 if(a==='close'){closePanel();return}
 if(pending)return;
 if(Object.prototype.hasOwnProperty.call(Trail.routes,a)){Trail.routes[a](k);return}
 if(a==='dayEnd'){closePanel();persist();if(run?.path)Trail.map();else hub();return}
 if(a==='moreTime'){closePanel();continueLesson();return}
 if(a==='subject')hub(k);
 else if(a==='home')home();
 else if(a==='lock'){Local.disconnect();persist();bridge('lock').catch(()=>{});pin()}
 else if(a==='grade'){db.grades[sub]=+k;persist();hub()}
 else if(a==='learn')overview(k);
 else if(a==='custom')overview(db.courses[k]);
 else if(a==='edit'){proposals=[JSON.parse(JSON.stringify(db.courses[k]))];proposals[0].id='custom-'+Date.now();review('בעריכה תישמר גרסה חדשה.')}
 else if(a==='test')overview('mixed',true);
 else if(a==='resume')resume();
 else if(a==='prepare')prepare();
 else if(a==='courses')courses();
 else if(a==='upload')upload();
 else if(a==='clear'){delete db.drafts[sub+grade()];persist();prepare()}
 else if(a==='search')search();
 else if(a==='source')addSource(+k);
 else if(a==='build')buildPlan();
 else if(a==='approve')approve();
 else if(a==='approveStart')approve(true);
 else if(a==='generateAgain')buildPlan(true);
 else if(a==='house')openHouse();
 else if(a==='backFromHouse')backFromHouse();
 else if(a==='report')report();
 else if(a==='details')details(+k);
 else if(a==='ready'){run.phase='ask';persist();display()}
 else if(a==='stop'){persist();if(run?.path)Trail.map();else hub()}
 else if(a==='continue')continueLesson();
 else if(a==='pause')pause();
 else if(a==='mark'){const i=+k;run.sel=run.sel.includes(i)?run.sel.filter(v=>v!==i):run.sel.concat(i);persist();display()}
 else if(a==='choose')submit(task().choices[+k]);
 else if(a==='next')next();
 else if(a==='reveal')submit('',true);
 else if(a==='hint'||a==='hard')helpMe(a);
 else if(a==='ask')ask();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b&&!b.disabled)route(b.dataset.go)});
document.addEventListener('submit',e=>{
 e.preventDefault();if(e.target.id==='unlock')unlock();
 if(e.target.id==='answerForm')submit(task().type==='pickpets'?run.sel:task().type==='mark'?(run.sel.length||''):run.raw);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!$('playroom').hidden)backFromHouse();
  else if(!sheet.hidden)closePanel();
  else if(view==='lesson')pause();
  else if(view==='fractions46')hub('math');
  else if(view==='hub')home();
 }
});
document.addEventListener('visibilitychange',()=>{tick=Date.now();if(document.hidden)persist()});
window.addEventListener('pagehide',persist);
setInterval(()=>{
 const now=Date.now(),gap=(now-tick)/1000;tick=now;
 if(!run||document.hidden)return;
 if(!$('playroom').hidden){if(now-breakSince>120000)$('breakText').textContent='אפשר לחזור ללילי. המקום שלך שמור.';return}
 if(view!=='lesson'||!sheet.hidden||gap>3)return;
 const last=run.seconds;run.seconds+=gap;
 if(Math.floor(last/10)!==Math.floor(run.seconds/10))persist();
 if(run.exam)return;
 const duration=run.minutes||45,limit=duration*60,near=limit-(duration<=15?60:300);
 if(Math.floor(last/600)<Math.floor(run.seconds/600)&&run.seconds<near)note('כבר עשית דרך יפה. אפשר לקחת הפסקה קטנה או להמשיך.',5500);
 if(last<near&&run.seconds>=near)note(duration<=15?'עוד דקה נסיים. אפשר לסיים את השאלה בקצב שלך.':'נשארו כחמש דקות. נספיק עוד צעד קטן יחד.',5000);
 if(last<limit&&run.seconds>=limit){pause();panel('השלמנו '+duration+' דקות יחד','<p>כל מה שעשית נשמר. אפשר לסיים להיום או להמשיך עוד קצת.</p><div class="row actions">'+button('לסיים להיום','dayEnd','pine')+button('להמשיך','moreTime','line')+'</div>')}
},1000);
pin();
