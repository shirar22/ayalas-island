'use strict';
// A short check uses items already in the plan, never extra test items.
function startCheck(blocks){
 const warm={title:'שלוש שאלות להתחלה',teach:'נתחיל בשלוש שאלות קצרות כדי שאדע במה לעזור לך. אם זה חומר חדש, אפשר לבקש הסבר בכל רגע.',checkIn:true,qs:[]};
 for(let i=0;i<blocks.length;i++)blocks[i].unit=i;
 const total=blocks.reduce((n,b)=>n+b.qs.length,0);
 if(total<3)return blocks;
 while(warm.qs.length<3)for(const b of blocks){
   if(b.qs.length&&warm.qs.length<3){
    const item=b.qs.shift();
    warm.qs.push({...item,unit:b.unit,skill:b.title,lesson:b.teach,reading:item.reading||b.reading||''});
   }
 }
 return [warm,...blocks.filter(b=>b.qs.length)];
}
function adjustPace(){
 const scores=run.log.filter(l=>l.checkIn);
 for(const block of run.blocks.slice(1)){
  const solved=scores.filter(l=>l.unit===block.unit);
  if(!solved.length)continue;
  block.quick=solved.every(l=>l.ok&&!l.help);
  if(block.quick&&!run.id.startsWith('custom-')&&block.qs.length>3){
    block.qs=block.qs.filter((q,i)=>q.review||i>0);
  }
 }
 run.nextHelp=scores.find(l=>l.help||!l.ok)?.skill||'';
}
function skillOf(t){return t.skill||here().title}
function lessonOf(t){return t.lesson||here().teach}
function timeMessage(){
 const mins=Math.max(1,Math.ceil((run.minutes||45)-run.seconds/60));
 const left=run.blocks.slice(run.part).reduce((n,b)=>n+b.qs.length,0)-run.pos;
 return mins<=5?(mins===1?'עוד דקה נעצור.':'עוד כ־'+mins+' דקות נעצור.'):(left<=3?(left===1?'זו השאלה האחרונה.':'נשארו רק '+left+' שאלות.'):'אפשר גם לקחת הפסקה קצרה.');
}
function coachSteps(t){
 if(t.steps)return t.steps;
 if(t.scaffold){
  const {j,a,b,c,t:n,p}=t.scaffold;
  const goals=['מספר הבלונים הכולל','מספר המדבקות לילדה אחת','מספר הקערות שנותרו','מספר הספרים בכל מדף'];
  const options=[['מספר החבילות','מספר הבלונים בחבילה אחת'],['מספר הילדות','מספר המדבקות הכולל'],['מספר החדרים','מספר הקערות בכל חדר'],['מספר המדפים','מספר הספרים שהושאלו']];
  const op=[['כפל','חילוק','חיסור'],['חילוק','חיבור','כפל'],['כפל ואחריו חיסור','חיבור ואחריו חילוק','כפל בלבד'],['חיסור ואחריו חילוק','חיבור ואחריו חילוק','כפל בלבד']];
  const examples=['למשל, 3 חבילות של 2 הן 2 ועוד 2 ועוד 2.','למשל, מחלקים 6 מדבקות ל־2 ילדות. כל אחת מקבלת 3.','קודם סופרים כמה יצאו מהמחסן. רק אז מוצאים כמה נשארו.','קודם מוציאים את הספרים שהושאלו. אחר כך מחלקים בין המדפים.'];
  return [
   ['הבנת הסיפור','מה רוצים לגלות?',goals[j],options[j],'קראי רק את השאלה בסוף הסיפור.'],
   ['בחירת פעולה','באיזו דרך נפתור?',op[j][0],op[j].slice(1),examples[j]],
   ['חישוב','עכשיו חשבי שלב אחד.',null,[],[a+' × '+b,n+' ÷ '+b,'כמה קערות יצאו? חשבי '+b+' × '+a+'. אחר כך החסירי את התוצאה מ־'+p+'.','כמה ספרים נשארו? חשבי '+p+' − '+c+'. אחר כך חלקי ב־'+b+'.'][j]]
  ];
 }
 if(t.modelOfSet){
  const {amount,d,n}=t.modelOfSet;
  return [['הבנת השלם','מה הכמות השלמה?',String(amount),[String(d),String(n)],'חפשי מה היה בהתחלה, לפני החלוקה.'],
  ['בחירת פעולה','לכמה קבוצות שוות נחלק?',String(d),[String(d+1),String(d+2)],'המספר התחתון בשבר קובע את מספר הקבוצות. למשל, חצי הוא חלק אחד מתוך שניים.'],
  ['חישוב','ננסה קודם חלוקה אחת.',null,[],'חלקי את '+amount+' ב־'+d+'. '+(n>1?'קחי '+n+' קבוצות כאלה.':'בדקי שכל הקבוצות יחד נותנות את השלם.')]];
 }
 return [];
}
function guide(index=0,wrong=false){
 if(run.exam||run.phase!=='ask')return;
 const t=task(),steps=coachSteps(t),s=steps[index];run.assisted=true;
 if(wrong){run.reason=s[0];run.guidedErrors=[...new Set([...(run.guidedErrors||[]),s[0]])]}
 else if(!run.path&&index===2&&!run.guidedErrors?.length&&run.attempt)run.reason='חישוב שכדאי לבדוק';
 persist();
 const top='<p class="muted">'+(run.attempt>=2?'זה רגע מתסכל. ננסה צעד אחד יחד. ':'')+timeMessage()+'</p>';
 const story='<div class="card">'+(run.path&&t.expr?'<div class="formula46" dir="ltr">'+format(t.expr)+'</div>':'')+(run.path&&t.art?Trail.art(t.art):'')+(t.reading?'<p dir="auto">'+format(t.reading)+'</p>':'')+'<b dir="auto">'+format(t.ask)+'</b></div>';
 let actions=button('חזרה לתרגיל','close','pine');
 if(s?.[2]!=null){
  const choices=School.shuffle([...new Set([s[2],...s[3]])]);
  actions='<div class="stack">'+choices.map((v,n)=>button(run.path&&/^[0-9]+ [×+−÷]/.test(v)?'<bdi dir="ltr">'+E(v)+'</bdi>':E(v),'step:'+index+'-'+[s[2],...s[3]].indexOf(v),'line')).join('')+'</div>';
 }
 const copy=s?'<h3>'+E(s[1])+'</h3>'+(wrong||s[2]==null?'<p dir="auto">'+format(s[4])+'</p>':''):'<p>'+format(lessonOf(t))+'</p><p><b>'+format(t.hint)+'</b></p>';
 panel(s?s[0]:'ננסה בדרך אחרת',top+story+(run.path&&run.feedback&&!index&&!wrong?'<p class="msg">'+format(run.feedback)+'</p>':'')+copy+actions+'<div class="row actions">'+button('לשאול את לילי','ask','line')+button('הפסקה קצרה','pause','pale')+'</div>');
}
function step(value){
 const [i,k]=value.split('-').map(Number);
 if(k===0)guide(i+1);else guide(i,true);
}
function coachReport(entries){
 const valid=entries.filter(x=>x&&x.log?.length&&!x.exam);
 if(!valid.length)return '';
 const last=valid[0],log=last.log.filter(x=>!x.repeat),skills=[...new Set(log.map(l=>l.skill))];
 const strong=skills.filter(s=>log.filter(l=>l.skill===s&&l.ok&&!l.help).length>=1&&!log.some(l=>l.skill===s&&(!l.ok||l.help)));
 const need=log.filter(l=>l.help||!l.ok);
 const counts={};for(const l of need)for(const r of (l.guidedErrors?.length?l.guidedErrors:[l.reason||l.skill]))counts[r]=(counts[r]||0)+1;
 const focus=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];
 const help=need.filter(l=>l.ok&&!l.revealed).length;
 const distinct=log.filter(l=>l.ok&&!l.help).length;
 const repeats=last.log.length-log.length;
 return '<div class="summary45"><div class="muted">ליווי להורים · '+E(last.title)+' · '+(last.date?new Date(last.date).toLocaleDateString('he-IL'):'שיעור פתוח')+'</div>'+
 '<h3>'+distinct+' מתוך '+log.length+' באופן עצמאי</h3><p>'+help+' עם עזרה · '+need.filter(l=>l.revealed).length+' בפתרון משותף'+(repeats?' · '+repeats+' חזרות בנפרד':'')+'</p>'+
 (strong.length?'<p><b>הצלחה עצמאית</b> · '+E(strong.slice(0,3).join(' ו'))+'</p>':'')+
 (focus?'<p><b>כדאי לחזק</b> · '+E(focus)+'</p><p>מחר כדאי להקדיש '+(need.length>2?10:5)+' דקות ל״'+E(need[0].skill)+'״. נתחיל בדוגמה אחת ואז נבדוק עם שאלה חדשה.</p>':'<p>בפעם הבאה ננסה שאלה חדשה באותו נושא.</p>')+'</div>';
}
function examReports(){
 return (db.exams45||[]).map(x=>'<details class="card"><summary>'+E(x.title)+' · '+(x.learn?'לימוד':'מבחן')+' · '+x.right+' מתוך '+x.total+'</summary><p>'+new Date(x.date).toLocaleDateString('he-IL')+'</p>'+x.parts.map(p=>'<p>'+E(p[0])+' · '+p[1]+' מתוך '+p[2]+'</p>').join('')+'</details>').join('');
}
function pairPanel(){
 panel('חיבור למק', '<p>לילי יכולה לענות על שאלות, לבנות שיעור מהמחברת ולקרוא צילום בעזרת המודל שבמק.</p><div class="card"><p>פתחי במק את <bdi>Start-Lily.command</bdi> והשאירי את החלון פתוח. אם הדפדפן מבקש גישה לרשת המקומית, אפשרי אותה לצורך החיבור.</p><label for="macPair">המספר בן שש הספרות שהופיע בחלון</label><input id="macPair" inputmode="numeric" dir="ltr" maxlength="6" autocomplete="off"></div><p id="result" role="status"></p><div class="row actions">'+button('חיבור','connect','pine')+(Local.connected?button('ניתוק','disconnect','line'):'')+button('חזרה','close','line')+'</div>');
 $('macPair').focus();
}
async function pair(){
 const code=$('macPair').value.trim();if(!/^\d{6}$/.test(code)){note('הקלידי את שש הספרות שמופיעות במק.');return}
 const id=busy('בודקת את החיבור במק…');
 try{await Local.connect(code);if(end(id)){closePanel();home();note('לילי מחוברת למודל במק.')}}catch(e){fail(id,e)}
}
