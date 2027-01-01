'use strict';
const Trail=(()=>{
 const F=Fractions,day=86400000;
 const data=()=>db.frac46??={stats:{},open:null,checked:false};
 const record=id=>data().stats[id]||{recent:[],last:[],alone:0,total:0,solved:0,missed:0};
 const streak=s=>{const i=s.recent.indexOf(false);return i===-1?s.recent.length:i};
 function status(id){
  const s=record(id);
  return !s.total?'עוד לא ניסינו':streak(s)>=4?'פתרת ברצף':s.due<=Date.now()?'זמן לחזרה':'בתרגול';
 }
 function due(exclude){
  return F.ids.filter(id=>id!==exclude&&record(id).due<=Date.now()).sort((a,b)=>record(a).due-record(b).due);
 }
 function suggest(){
  const focus=['whole','expand','reduce','compare','same','common','add','sub','quantity','story','line','mixed','mixops','multiply','divide'];
  const weak=focus.find(id=>record(id).recent[0]===false);
  return weak||due()[0]||focus.find(id=>!record(id).total)||focus.find(id=>streak(record(id))<4)||F.ids.slice().sort((a,b)=>record(a).due-record(b).due)[0];
 }
 function ring(n,d){
  const cuts=Array.from({length:d},(_,i)=>'<path d="M50 50V0" transform="rotate('+(360*i/d)+' 50 50)"/>').join('');
  return '<span class="pie46" style="--fill:'+n*360/d+'deg" role="img" aria-label="עוגה ובה '+n+' מתוך '+d+' חלקים מסומנים"><svg viewBox="0 0 100 100" aria-hidden="true" stroke="#693a1b" stroke-width="1.9">'+cuts+'</svg></span>';
 }
 function strip(a,b,c=0){
  return '<div class="strip46" role="img" aria-label="פס ובו '+a+' מתוך '+b+' חלקים מסומנים'+(c?' ועוד '+c:'')+'">'+Array.from({length:b},(_,i)=>'<i class="'+(i<a?'on':i<a+c?'mint':'')+'"></i>').join('')+'</div>';
 }
 function art(arr){
  if(!arr)return '';
  let [kind,a,b,c,d]=arr,html='';
  if(kind==='formula')html='<div class="formula46" dir="ltr">'+format(a)+'</div>';
  if(kind==='bars')html=strip(a,b)+(d?strip(c,d):'');
  if(kind==='join')html=strip(a,b,c);
  if(kind==='cake'||kind==='cakes')html='<div class="food46">'+ring(a,b)+(d?' = '+ring(c,d):'')+'</div>';
  if(kind==='line'){
   const at=i=>10+340*i/b;
   html='<svg class="numberLine46" viewBox="0 0 360 61" role="img" aria-label="ציר מאפס עד אחת, '+b+' קפיצות שוות, נקודה אחרי '+a+' קפיצות"><path stroke="#fff7dd" stroke-width="2.5" d="M10 20 H350"/><path stroke="#fcba70" stroke-width="5" d="M10 20 H'+at(a)+'"/>'+Array.from({length:b+1},(_,i)=>'<path stroke="#fffaed" stroke-width="2.3" d="M'+at(i)+' 11v18"/>').join('')+'<circle cx="'+at(a)+'" cy="20" r="7" stroke="#fff" stroke-width="2" fill="#ea8d47"/><g fill="#fffaed" text-anchor="middle" font-size="19"><text x="10" y="51">0</text><text x="350" y="51">1</text></g></svg>';
  }
  if(kind==='multiples')html=[a,b].map(v=>'<div class="sequence46">'+Array.from({length:4},(_,i)=>'<span class="'+(v*(i+1)===12?'found':'')+'">'+v*(i+1)+'</span>').join('')+'</div>').join('');
  if(kind==='mixed')html='<div class="food46">'+ring(c,c).repeat(a)+ring(b,c)+'</div>';
  if(kind==='pets')html='<div class="bunnies46">'+Array.from({length:a},(_,i)=>'<div class="'+(i<c?'chosen':'')+'">'+Array.from({length:b},(_,j)=>pet(j%2?'15-03':'15-01',Math.min(3.7,32/(a*b)))).join('')+'</div>').join('')+'</div>';
  return '<div class="model46" dir="ltr">'+html+'</div>';
 }
 function model(t){
  if(!['add','sub','compare'].includes(t.topic)||t.den===t.other)return art(t.art);
  const den=F.lcm(t.den,t.other);
  const detail=run.sameParts;
  const bars=detail?['bars',t.num*(den/t.den),den,t.otherNum*(den/t.other),den]:['bars',t.num,t.den,t.otherNum,t.other];
  return '<div class="split46">'+art(bars)+button(detail?'מכנה '+den+' · חזרה':'מכנה משותף','frSplit','ghost mini','aria-pressed="'+!!detail+'"')+'</div>';
 }
 function split(){
  if(!run?.path||run.phase!=='ask')return;
  run.sameParts=!run.sameParts;
  run.assisted=true;persist();display();
 }
 function banner(){
  const open=data().open;
  return button(ring(3,4)+'<span>אלופת השברים</span><small>'+(open?'נמשיך מאותה נקודה':'היכרות ו־15 נושאים')+'</small>‹','frMap','path46');
 }
 function map(){
  closePanel();sub='math';run=null;
  const state=data(),open=state.open,id=suggest();
  const first=!state.checked&&!Object.keys(state.stats).length;
  const line=open?'המקום שלך שמור · '+E(open.title):first?'נתחיל בשש שאלות קצרות, בלי ציון. תמיד אפשר לבקש הסבר.':due().includes(id)?'יש לי תרגיל חדש בשבילך בנושא '+F.name(id)+'.':'הפעם ננסה יחד את הנושא ״'+F.name(id)+'״.';
  const main=open?button('להמשיך מאותה נקודה','frResume','gold'):first?button('בואי נכיר · כ־5 דקות','frRun:check','gold'):button('נתחיל · '+F.name(id),'frPick:'+id,'gold');
  layout('fractions46','<div class="pathHeading46">'+ring(3,4)+'<h2>אלופת השברים</h2></div><p>'+line+'</p>'+main+'<div class="row small">'+button('בחירת נושא','frList','light')+button('ההתקדמות בשברים','frReport','ghost')+'</div><div class="quick46">'+['reduce','compare','add'].map(k=>button(k==='add'?'חיבור שברים':F.name(k),'frPick:'+k,'ghost')).join('')+'</div>',
   button('›  למתמטיקה','subject:math')+button('הבית של איילה','house','push')+button('ההתקדמות שלי','report')+button('נעילה','lock'));
 }
 function list(){
  const groups=[[0,4,'היכרות ושברים שווים'],[4,9,'השוואה, חיבור וחיסור'],[9,11,'כמויות וסיפורים'],[11,15,'שלמים ושברים, כפל וחילוק']];
  panel('איזה נושא נתרגל?', '<p class="muted">אפשר להתחיל בכל מקום, גם בלי שאלות ההיכרות.</p>'+
   groups.map(([a,b,title])=>'<h3>'+title+'</h3><div class="tiles46">'+F.ids.slice(a,b).map((id,i)=>button('<i>'+(a+i+1)+'</i><span>'+F.name(id)+'<small>'+status(id)+'</small></span>','frPick:'+id,'line')).join('')+'</div>').join('')+
   '<div class="row actions">'+button('שש שאלות היכרות','frPick:check','pale')+button('חזרה','close','line')+'</div>');
 }
 function pick(id){
  const u=F.unit(id),old=data().open,check=id==='check';
  const desc=check?'נגלה יחד מה כבר מוכר ומה נרצה ללמוד. אפשר לומר ״עוד לא למדתי״.':u[2];
  panel(F.name(id),'<div class="card"><p>'+format(desc)+'</p>'+(check?'':art(u[4]))+'</div>'+
   (old?'<p class="msg">התחלה חדשה תחליף את ״'+E(old.title)+'״ שבאמצע. ההישגים שכבר צברת יישמרו.</p>':'')+
   (check?'':'<p>נלמד עם דוגמה וננסה יחד. משך השיעור משוער.</p><p class="muted">'+(due(id).length?'נשלב גם חזרה קצרה על '+F.name(due(id)[0])+'.':'אפשר לעצור ולחזור גם באמצע שאלה.')+'</p>')+
   '<div class="row actions">'+(check?button('נתחיל להכיר','frRun:check','pine'):button('10 דקות','frRun:'+id+'-10','pine')+button('15 דקות','frRun:'+id+'-15','pale'))+button('לכל הנושאים','frList','line')+'</div>');
 }
 function open(key){
  const [id,duration]=key.split('-'),check=id==='check',minutes=check?5:Number(duration);
  closePanel();sub='math';
  const review=due(id)[0],size=minutes===15?4:3;
  const blocks=check?[{title:'נכיר בקצב שלך',teach:'נתחיל בדברים מוכרים. אם יש משהו שעוד לא למדת, סמני לי ואדע מאיפה נתחיל.',qs:['whole','expand','reduce','compare','same','add'].map((topic,i)=>({topic,i,level:0}))}]:
   [0,1].map(p=>{
    const unit=F.unit(id),start=p?5:2;
    return {title:F.name(id),teach:unit[start],caption:unit[start+1],art:unit[start+2],qs:Array.from({length:size},(_,j)=>{
     const reviewItem=!!(review&&p===1&&j===size-2);
     return {topic:reviewItem?review:id,i:j+p*size,reviewItem};
    })};
   });
  run={path:id,id:'trail-'+id,minutes,title:F.name(id),grade:grade(),blocks,exam:false,part:0,pos:0,seconds:0,log:[]};
  resetQuestion();run.phase='teach';data().open=run;hydrate();persist();display();
 }
 function hydrate(){
  const b=here(),slot=task();if(slot.a!=null)return;
  const id=slot.topic,s=record(id),chain=streak(s);
  const level=slot.level??(slot.reviewItem?0:s.recent[0]===false?0:run.part===1&&run.pos===b.qs.length-1&&chain>=2?2:chain>=2?1:0);
  const used=new Set(run.log.filter(l=>l.topic===id).map(l=>l.sig));
  let t=F.fresh(id,level,slot.i,new Set([...used,...s.last]));
  if(s.last.includes(F.signature(t))||used.has(F.signature(t))){
   const all=new Set([...used,...s.last]);
   for(const candidate of [level,1,2,0]){
    const idea=F.fresh(id,candidate,slot.i,all);
    if(!all.has(F.signature(idea))){t=idea;break}
   }
   if(used.has(F.signature(t)))t=F.fresh(id,Math.min(2,level+1),slot.i,used);
  }
  if(s.recent[0]===false&&run.path!=='check')t.returning=true;
  b.qs[run.pos]={...slot,...t};
 }
 function resumePath(){
  closePanel();sub='math';run=data().open;if(!run)return map();
  hydrate();display();
 }
 function badge(){
  const t=task(),at=run.log.length+(run.phase==='feedback'?0:1),n=run.blocks.reduce((v,b)=>v+b.qs.length,0);
  if(run.phase==='teach')return '<div class="kicker">אלופת השברים · '+(run.path==='check'?'שש שאלות בלי ציון':run.part?'חלק שני ואחרון':'חלק ראשון מתוך שניים')+'</div>';
  return '<div class="badge"><span>'+(t.reviewItem?'חזרה · ':t.returning?'ננסה שוב · ':'')+E(t.skill)+'</span><span class="progress">'+Array.from({length:n},(_,i)=>'<i class="'+(i<at?'done':'')+'"></i>').join('')+'</span><span>'+at+' מתוך '+n+'</span></div>';
 }
 function lesson(head,nav){
  const b=here();
  layout('lesson teach46',head+'<h2>'+E(b.title)+'</h2><p>'+format(b.teach)+'</p>'+art(b.art)+(b.caption?'<p class="caption46">'+format(b.caption)+'</p>':'')+button('בואי ננסה','ready','gold'),nav);
 }
 function received(t,r){
  const s=record(t.topic),alone=r.ok&&!r.help;
  s.total++;s.alone+=+alone;s.solved+=+r.ok;s.missed+=+r.revealed;
  s.last=[r.sig,...s.last].slice(0,14);
  s.recent=[alone,...s.recent].slice(0,8);
  s.when=r.at;s.due=r.at+(alone?(streak(s)>=4?5:1)*day:0);
  if(!alone)s.focus=r.reason||r.guidedErrors?.[0]||(r.skipped?'עוד לא למדתי':r.revealed?'פתרון יחד':'שימוש ברמז');
  data().stats[t.topic]=s;
 }
 function feedback(head,nav){
  const l=run.log.at(-1),t=task(),remaining=run.blocks.reduce((n,b)=>n+b.qs.length,0)-run.log.length;
  const streak3=run.log.length>=3&&run.log.slice(-3).every(q=>q.ok&&!q.help);
  const word=l.skipped?'טוב שסימנת לי. נלמד יחד.':l.revealed?'נפתור יחד':l.help?'מצאת את הדרך!':streak3?'עוד הצלחה בכוחות עצמך!':'בדיוק, איילה!';
  const answer=t.topic==='expand'?t.expr.replace('?',t.a):t.form==='sign'?t.expr.replace('?',t.a):t.expr&&!t.expr.includes('?')&&!['common','whole','line','story','quantity'].includes(t.topic)?t.expr+' = '+t.a:t.a;
  const tail=remaining===0?'סיימתי להיום':remaining===1?'עוד שאלה אחת וסיימנו':remaining===2?'עוד שתי שאלות וסיימנו':'ממשיכות';
  layout('lesson feedback46',head+'<h2>'+word+'</h2><div class="formula46" dir="ltr">'+format(answer)+'</div>'+art(t.after)+'<p>'+format(t.why)+'</p>'+button(tail,'next','gold'),nav);
 }
 function reportPath(){
  const state=data(),ids=F.ids.filter(id=>record(id).total);
  let html='<div class="summary45"><h3>מה כדאי לתרגל עכשיו?</h3><p>'+(ids.length?'לילי מציעה לחזור לנושא ״'+F.name(suggest())+'״.':'אחרי השאלה הראשונה תראי כאן את ההתקדמות בכל נושא.')+'</p></div>';
  html+='<p class="muted">פתרון עצמאי הוא תשובה נכונה בניסיון הראשון, בלי רמז או פתרון. הרצף נמדד לפי שמונה השאלות האחרונות בכל נושא, בשתי שכבות הגיל יחד.</p>';
  for(const id of ids){
   const s=record(id);
   html+='<div class="card"><b>'+F.name(id)+'</b> · '+status(id)+'<p>'+s.alone+' מתוך '+s.total+' באופן עצמאי · '+(s.solved-s.alone)+' בעזרה · '+s.missed+' עם פתרון</p><div class="track46" aria-label="רצף של '+streak(s)+' תשובות עצמאיות">'+s.recent.slice().reverse().map(a=>'<span class="'+(a?'alone':'with')+'">'+(a?'✓':'יחד')+'</span>').join('')+'</div>'+
   (s.focus&&streak(s)<4?'<p>בחזרה האחרונה עם עזרה · '+E(s.focus)+'</p>':'')+'<p class="muted">'+(s.due<=Date.now()?'חזרה בשאלה חדשה בשיעור הבא':'חזרה מתוכננת מ־'+new Date(s.due).toLocaleDateString('he-IL'))+'</p></div>';
  }
  panel('התקדמות בשברים',html+'<div class="row actions">'+button('למסלול השברים','frMap','pine')+button('סגירה','close','line')+'</div>');
 }
 function finishPath(done){
  const checked=run.path==='check';
  if(checked)data().checked=true;
  data().open=null;run=null;persist();
  const count=done.log.filter(l=>l.ok).length,id=suggest();
  const msg=checked?'עכשיו אני יודעת מאיפה כדאי להתחיל.':count===done.log.length?'פתרת את כל השאלות! '+(done.log.some(q=>q.help)?'השתמשת בעזרה והמשכת לנסות.':'עבדת באופן עצמאי לאורך השיעור.'):'התמדת עד סוף השיעור. בפעם הבאה נעשה עוד צעד קטן.';
  layout('summary', '<div class="kicker">אלופת השברים</div><h2>'+(checked?'תודה, איילה!':'סיימנו להיום, איילה!')+'</h2><p>'+msg+'</p><p>הצעד הבא שלנו הוא '+F.name(id)+'.</p><div class="row">'+button(checked?'נתחיל ללמוד':'עוד שיעור','frPick:'+id,'gold')+button('לבית שלי','house','light')+'</div>',
  button('›  למסלול','frMap')+button('לכל המקצועות','home','push')+button('פירוט התשובות','details:0')+button('התקדמות בשברים','frReport'));
 }
 function match(text){
  if(!/שבר|מכנ|צמצום|צמצמ|מצמצמ/.test(text)||text.length>150)return;
  const topics=[[/מכנ(ה|ים) (זהה|שווים|זהים)/,'same'],[/צמצ|לצמצ/,'reduce'],[/השוו|להשוו|השוא/,'compare'],[/מעורב.*(חיבור|חיסור)|(חיבור|חיסור).*מעורב/,'mixops'],[/מדומ|מעורב/,'mixed'],[/חיבור|לחבר/,'add'],[/חיסור|לחסר/,'sub'],[/כפל/,'multiply'],[/חילוק/,'divide'],[/הרחב/,'expand'],[/מכנה משותף/,'common'],[/ציר/,'line']];
  return topics.find(([re])=>re.test(text))?.[1];
 }
 const routes={frSplit:split,frMap:map,frList:list,frReport:reportPath,frPick:pick,frRun:open,frResume:resumePath,frSkip:()=>{if(run?.path==='check'&&run.phase==='ask'){run.skipped=true;submit('',true)}}};
 return {data,art,model,banner,badge,lesson,hydrate,received,feedback,finishPath,map,routes,match,suggest};
})();
