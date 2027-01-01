'use strict';
const School=(()=>{
const subjects={eng:'אנגלית',math:'מתמטיקה',science:'מדעים',gift:'הכנה למבחן מחוננים'};
const map={
 math5:[['fraction','שברים מההתחלה'],['dec','מספרים עשרוניים'],['rectangle','שטח והיקף'],['stories','שאלות מילוליות']],
 math6:[['fraction2','פעולות בשברים'],['percent','אחוזים מההתחלה'],['ratio','יחס וחלוקה'],['box','נפח ותיבות']],
 eng5:[['read5','קוראות ומבינות'],['words5','מילים ומשפטים'],['grammar5','הווה פשוט ורבים']],
 eng6:[['read6','רמזים בתוך סיפור'],['words6','מילים מתוך הקשר'],['grammar6','עבר, הווה ושאלות']],
 science5:[['nature','בעלי חיים וסביבתם'],['matter','חומרים ותכונות'],['water','מים ושינויי מצב צבירה']],
 science6:[['energy','אנרגיה והמרות'],['systems','מערכות אקולוגיות'],['inquiry','חשיבה מדעית וניסוי הוגן']],
 gift6:[['mixed','תרגול משולב'],['series','סדרות'],['shapes','צורות'],['analogy','אנלוגיות'],['completion','השלמת משפטים'],['logic','היגיון'],['quant','בעיות חשבון']]
};
function shuffle(l){const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const pick=a=>a[Math.floor(Math.random()*a.length)], R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const q=(ask,a,hint,why,extra={})=>({ask,a:String(a),hint,why,...extra});
const block=(title,teach,qs)=>({title,teach,qs});
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const multi=(ask,a,others,hint,why,extra={})=>q(ask,a,hint,why,{choices:shuffle([...new Set([a,...others].map(String))]),...extra});
function pair(s){
 const m=String(s).trim().replace(/⁄/g,'/').replace(/\s+/g,'').replace(',','.').match(/^([+-]?(?:\d{1,8}(?:\.\d{1,6})?|\.\d{1,6}))(?:\/([1-9]\d{0,7}))?$/);
 if(!m)return null;
 const mult=10**((m[1].split('.')[1]||'').length);
 const num=Math.round(Number(m[1])*mult),den=mult*Number(m[2]||1);
 return Number.isSafeInteger(num)&&Number.isSafeInteger(den)?[BigInt(num),BigInt(den)]:null;
}
const normalize=x=>String(x).normalize('NFKC').replace(/[\u0591-\u05c7]/g,'').trim().toLowerCase().replace(/[.!,?]+$/,'').replace(/\s+/g,' ');
function check(t,value){
 if(!String(value).trim())return false;
 if(t.type==='mark')return Number(value)===+t.a;
 if(t.type==='pickpets')return JSON.stringify(value.slice().sort())===JSON.stringify(t.correct.slice().sort());
 const v=pair(value),answer=pair(t.a);
 if(answer&&v)return v[0]*answer[1]===answer[0]*v[1];
 if([t.a,...(t.also||[])].some(a=>normalize(a)===normalize(value)))return true;
 if(t.choices||!t.reading||t.lang!=='en')return false;
 const ans=normalize(t.a),v1=normalize(value),question=normalize(t.ask);
 const accepted={
   'who finds the cat':['maya finds the cat','maya finds a small cat','maya finds a small cat near the gate','maya does'],
   'where is the cat':['the cat is near the gate','it is near the gate'],
   'what does maya bring':['she brings a blanket','maya brings a blanket','she brings it a blanket'],
   'who does she call':['she calls dad','she calls her dad','her dad'],
   'when do they visit the park':['on friday','they visit the park on friday'],
   'who rides a bike':['ben rides a bike','ben does'],
   'where does lia read':['lia reads under a tree','she reads under a tree'],
   'when do they go home':['they go home at noon'],
   'who has the box':['dan has the box','dan does','dan has a red box'],
   'what color is it':['it is red',"it's red",'the box is red'],
   'what is inside':['a toy train is inside','there is a toy train inside','a toy train is inside the box'],
   'who gets the gift':['ella gets the gift','his sister','his sister ella'],
   'what is missing':['a key is missing','the key'],
   'where does tom look first':['in his bag','tom looks in his bag','he looks in his bag first'],
   'who sits on a mat':["tom's dog",'his dog sits on a mat','the dog'],
   'where is the key':['the key is under the mat','it is under the mat'],
   'what did the class plan':['the class planned a picnic','they planned a picnic'],
   'why did they move':['because it was raining','it was raining','because of the rain','because it began to rain','they moved because it was raining'],
   'where did they eat':['in the library','they ate in the library','between the shelves','they ate lunch between the shelves'],
   'what did they move':['they moved the blankets'],
   'who heard a noise':['nina heard a noise','nina heard a noise outside'],
   'what was in the bowl':['there was water in the bowl','water was in the bowl'],
   'where was the bowl':['the bowl was by the door','it was by the door'],
   'what did she see in the morning':['tiny wet paw prints','she saw tiny wet paw prints','she saw paw prints'],
   'who wanted to arrive early':['leo wanted to arrive early'],
   'what was closed':['the bridge was closed'],
   'which road did he take':['he took the long road','leo took the long road'],
   'when did he arrive':['he arrived after the bell','after the bell rang'],
   'how many plants were there':['two plants','there were two plants','2 plants'],
   'what did both get equally':['the same amount of water','both got the same amount of water'],
   'where was the greener plant':['it was near the window','by the window'],
   'how long did the test last':['one week','7 days','seven days','it lasted a week']
 };
 return Object.hasOwn(accepted,question)&&accepted[question].includes(v1)&&normalize(t.reading).includes(ans.split(' ').at(-1));
}
const bar=(n,d)=>({kind:'bar',n,d});
const total=(n,d)=>q('לכמה חלקים שווים חילקנו את הפס?',d,'ספרי את כל החלקים, גם את הלבנים.','יש '+d+' חלקים שווים. המספר הזה נקרא מכנה.',{pic:bar(n,d),tag:'מכנה'});
const colored=(n,d)=>q('כמה חלקים צבענו?',n,'הפעם ספרי רק את החלקים בצבע הדבש.','צבענו '+n+' חלקים. המספר הזה הוא המונה.',{pic:bar(n,d),tag:'מונה'});
const frac=(n,d)=>q('איזה שבר מהפס צבוע?',n+'/'+d,'רשמי למעלה כמה צבועים, ולמטה כמה חלקים שווים יש בסך הכול.','צבועים '+n+' מתוך '+d+' חלקים שווים.',{pic:bar(n,d),tag:'כתיבת שבר',type:'fraction'});
const shade=(n,d)=>q('צבעי בלחיצה '+n+'/'+d+' מהפס.',n,'המספר שמעל הקו אומר כמה חלקים לצבוע.','בפס יש '+d+' חלקים שווים. צבעת '+n+' מהם.',{pic:bar(0,d),tag:'צביעת שבר',type:'mark'});
const eq=(n,d,k)=>q('איזה מונה חסר בשבר השני?',n*k,'כל חלק מתחלק שוב לאותו מספר חלקים. פי כמה גדל המכנה?','גם המונה וגם המכנה גדלו פי '+k+'. השטח הצבוע נשאר זהה.',{expr:n+'/'+d+' = ?/'+(d*k),pic:{kind:'two',n,d,m:n*k,b:d*k},tag:'שברים שקולים'});
function countSet(n,d,k,story=false){
 const all=d*k,answer=n*k,txt=all+' גורים הגיעו לבית החיות. '+n+'/'+d+' מהם רעבים.';
 return q(story?'כמה גורים צריכים אוכל?':'כמה הם '+n+'/'+d+' מתוך '+all+'?',answer,'חלקי את '+all+' הגורים ל־'+d+' קבוצות שוות. כמה גורים בכל קבוצה?','בכל קבוצה יש '+k+' גורים. ב־'+n+' קבוצות יש '+answer+' גורים.',{reading:story?txt:'',tag:'שבר מכמות',pic:{kind:'groups',d,k},expr:story?'':n+'/'+d+' × '+all});
}
function fractions(){
 const d=pick([5,6,8]),n=R(2,d-1);
 return [
 block('השלם והחלקים','זהו פס אחד שלם. כשמחלקים אותו לארבעה חלקים שווים, כל חלק נקרא רבע. בספירה חשוב לכלול גם את החלקים שלא צבענו.',[total(1,4),colored(1,4),total(2,3),colored(2,3),total(n,d)]),
 block('מונה ומכנה','ב־1/4 המספר התחתון הוא המכנה. הוא אומר שיש ארבעה חלקים שווים. המספר העליון הוא המונה. הוא אומר שבחרנו חלק אחד.',[shade(1,4),shade(3,4),frac(2,3),frac(n,d),shade(3,5)]),
 block('שברים בבית החיות','גם קבוצה שלמה יכולה להיות השלם שלנו. אם יש ארבע חיות ושתיים מהן חתולות, החתולות הן שתיים מתוך ארבע, כלומר חצי.',[
  q('סמני את כל החתולים.',2,'הסתכלי באוזניים ובזנב.','שני החתולים הם חצי מארבע החיות.',{type:'pickpets',correct:[0,3],pets:['14-01','13-01','15-01','14-04']}),
  q('איזה חלק מהחיות הן ארנבות?','1/4','ספרי את כל החיות ואחר כך רק את הארנבות.','יש ארנבת אחת מתוך ארבע חיות.',{type:'fraction',pets:['13-02','14-02','15-03','13-06']}),
  q('איזה חלק מהחיות הן כלבים?','3/5','כמה בעלי חיים יש בשורה כולה?','שלושה מהחמישה הם כלבים.',{type:'fraction',pets:['13-02','14-04','13-06','15-02','13-01']}),
  countSet(1,2,3), countSet(1,3,3,true)]),
 block('פתרון סיפור בצעדים','לפני שנחשב, נחפש את השלם. אחר כך נמצא כמה יש בחלק אחד, ורק אז נבחר כמה חלקים לקחת.',[
  q('מה מספר הגורים הכולל?',8,'חפשי את המספר שמתאר את כולם.','כל שמונת הגורים יחד הם השלם.',{reading:'בבית יש 8 גורים. 3/4 מהם קיבלו שמיכה.'}),
  countSet(1,4,2,true),countSet(3,4,2,true),
  q('לאיזה חלק מהמיטות חסרה שמיכה?','2/6','אפשר לספור קודם את המיטות הריקות.','בשתיים מתוך שש מיטות חסרה שמיכה. גם שליש נכון.',{reading:'בגן יש 6 מיטות. ב־4 מיטות כבר יש שמיכה.',type:'fraction'}),
  countSet(2,3,R(2,4),true)])]
}
function compare(a,b,c,d){
 const ans=a*d>c*b?'>':a*d<c*b?'<':'=';
 return multi('איזה סימן מתאים?',ans,['<','=','>'],'השווי את אורך שני הפס​ים הצבועים.','נחשב באותו מכנה. המונים הם '+a*d+' משמאל ו־'+c*b+' מימין.',{expr:a+'/'+b+'   ?   '+c+'/'+d,pic:{kind:'two',n:a,d:b,m:c,b:d},tag:'השוואה'});
}
function advanced(){
 return [
 block('הרחבה','כשמחלקים כל חצי לשלושה חלקים שווים, החצי הופך לשלוש שישיות. הכמות נשארת זהה.',[eq(1,2,2),eq(2,3,2),eq(3,4,2),eq(2,5,3),eq(3,5,2)]),
 block('השוואה','משווים חלקים של אותו שלם. נצייר שני פסים שווים באורכם ונבדוק עד היכן מגיע כל צבע.',[[1,2,1,3],[2,4,3,6],[2,3,3,4],[3,5,1,2],[4,6,5,8]].map(a=>compare(...a))),
 block('חיבור וחיסור','כדי לחבר חצי ורבע אפשר לכתוב את החצי כשני רבעים. עכשיו יש לנו יחד שלושה רבעים.',[[1,4,2,4,1],[1,2,1,3,1],[3,4,1,2,-1],[2,3,1,6,1],[5,6,1,4,-1]].map(([a,b,c,d,s])=>q('מה התוצאה?',(a*d+s*c*b)+'/'+(b*d),'אפשר להשתמש במכנה '+b*d+' לשני השברים.','במכנה '+b*d+' המונים הם '+a*d+' ו־'+c*b+'. מבצעים את הפעולה במונים.',{expr:a+'/'+b+(s===1?' + ':' − ')+c+'/'+d,type:'fraction'}))),
 block('חלק מכמות','כדי למצוא שני שלישים מ־12 נחלק ל־3 קבוצות שוות וניקח שתיים. בכל קבוצה 4, ובשתיים יש 8.',[[2,3,3],[3,4,3],[2,5,3],[3,5,4],[5,6,3]].map(t=>countSet(...t,true)))];
}
function mathTopic(key){
 if(key==='fraction')return fractions();
 if(key==='fraction2')return advanced();
 const data={
 dec:['עשיריות|מאיות|השוואה|מחירים','עשירית היא חלק אחד מתוך עשרה. כותבים אותה 0.1.|בספרה השנייה אחרי הנקודה רושמים מאיות. חמש מאיות הן 0.05.|אפשר להוסיף אפס מימין לחלק העשרוני. 0.4 שווה ל־0.40.|שקל אחד הוא מאה אגורות. ניישר את הנקודות לפני החיבור.'],
 rectangle:['היקף|שטח|צלע חסרה|שטח והיקף בסיפור','היקף הוא הדרך מסביב. במלבן יש שני אורכים ושני רוחבים.|שטח הוא מספר משבצות היחידה שמכסות את המלבן. כופלים אורך ברוחב.|כשיודעים את השטח ואת מספר השורות, מחלקים כדי למצוא את האורך.|גדר מקיפה את הגינה. דשא מכסה את השטח שבתוכה.'],
 stories:['זיהוי השלם|קבוצות שוות|כמה נשאר|שני שלבים','כשהקבוצות שוות אפשר לכפול במקום לחבר שוב ושוב.|חלוקה שווה פירושה שכל קבוצה מקבלת אותו מספר.|נחשב קודם את הכמות שחולקה, ורק אחר כך נחסיר אותה מהמלאי.|כדאי לסמן מה השתנה לפני שחילקנו לקבוצות.'],
 percent:['מתוך מאה|עשרה אחוזים|חמישה אחוזים|הנחה בחנות','אחוז אחד הוא חלק אחד מתוך מאה. למשל שלושה מתוך מאה הם 3%.|עשרה מתוך מאה הם עשירית. כדי למצוא 10% מחלקים את השלם לעשר קבוצות שוות.|5% הם חצי מ־10%. קודם נמצא עשירית ואחר כך נחלק אותה לשניים.|15% הם 10% ועוד 5%. כדי לחשב מחיר אחרי הנחה נחסיר את ההנחה מהמחיר המקורי.'],
 ratio:['יחס בין קבוצות|הגדלה|חלקים שווים|חלוקה ביחס','יחס של 1 ל־2 אומר שעל כל כדור אחד יש שתי קוביות.|כדי לשמור על היחס כופלים את שתי הכמויות באותו מספר.|ביחס של 2 ל־3 השלם מורכב מחמישה חלקי יחס שווים.|נמצא ערך של חלק בודד, ואז נכפול במספר החלקים המבוקש.'],
 box:['רצפת התיבה|מספר שכבות|נפח|גובה חסר','נכפול את מספר השורות במספר הקוביות בשורה.|כל שכבה זהה לשכבה שמתחתיה. נחלק את הכמות הכוללת בגודל השכבה.|נפח של תיבה הוא שטח הבסיס כפול הגובה. היחידות מעוקבות.|כדי למצוא גובה נחלק את הנפח בשטח הבסיס.']
 }[key];
 return data[0].split('|').map((name,j)=>block(name,data[1].split('|')[j],sequence(5,i=>{
 const a=R(4,9)+i,b=R(2,5),c=i+2,t=a*b,p=t+c,u=(i+2)*20;
 if(key==='stories')return q(['כמה בלונים יש בסך הכול?','כמה מדבקות תקבל כל ילדה?','כמה קערות נשארו במחסן?','כמה ספרים יהיו על כל מדף?'][j],[t,a,c,a][j],['יש כמה חבילות זהות.','חלקי את הכמות במספר הילדות.','כמה קערות הונחו בחדרים?','כמה ספרים נשארו אחרי ההשאלה?'][j],['כפלנו חבילות בבלונים.','חילקנו לקבוצות שוות.','הונחו '+t+' קערות מתוך '+p+'.','נשארו '+t+' ספרים לחלוקה.'][j],{scaffold:{j,a,b,c,t,p},reading:[a+' חבילות. בכל אחת '+b+' בלונים.',t+' מדבקות מחולקות שווה בשווה בין '+b+' ילדות.','במחסן היו '+p+' קערות. ב־'+b+' חדרים הונחו '+a+' קערות בכל חדר.','מתוך '+p+' ספרים הושאלו '+c+'. את השאר חילקו שווה בשווה בין '+b+' מדפים.'][j]});
 if(key==='percent')return q(['כמה אחוזים מהמשבצות צבועים? כתבי מספר.','כמה הם 10% מ־'+u+'?','כמה הם 5% מ־'+u+'?','מה המחיר אחרי הנחה של 15%?'][j],[a,u/10,u/20,u*85/100][j],data[1].split('|')[j],['המכנה הוא מאה, לכן מספר הצבועות הוא מספר האחוזים.','חילקנו את '+u+' בעשר.','עשירית היא '+u/10+'. לוקחים חצי ממנה.','ההנחה היא '+u/10+' ועוד '+u/20+' שקלים. מחסירים אותה מ־'+u+'.'][j],{reading:j===3?'צעצוע עולה '+u+' שקלים.':'',pic:j===0?{kind:'grid',n:a}:null});
 if(key==='rectangle')return q(['מה היקף המלבן בס״מ?','מה השטח בסמ״ר?','מה אורך הצלע השנייה בס״מ?',i%2?'כמה מטרים של גדר דרושים?':'כמה מ״ר של דשא דרושים?'][j],[2*(a+b),t,a,i%2?2*(a+b):t][j],data[1].split('|')[j],j===2?'חילקנו את השטח ב־'+b+'.':j===0||j===3&&i%2?'פעמיים סכום האורך והרוחב.':'מכפילים את שתי המידות.',{reading:j===2?'שטח המלבן '+t+' סמ״ר. רוחבו '+b+' ס״מ.':j===3?'גינה מלבנית באורך '+a+' מטר וברוחב '+b+' מטר.':'אורך המלבן '+a+' ס״מ ורוחבו '+b+' ס״מ.'});
 if(key==='box')return q(['כמה קוביות בשכבה?','כמה שכבות בתיבה?','מה הנפח בסמ״ק?','מה הגובה בס״מ?'][j],[t,c,t*c,c][j],data[1].split('|')[j],['כפלנו שורות בעמודות.','חילקנו '+t*c+' ב־'+t+'.','שטח הבסיס '+t+' סמ״ר ויש '+c+' שכבות.','שטח הבסיס '+t+' סמ״ר. מחלקים בו את הנפח.'][j],{reading:[a+' שורות של '+b+' קוביות.',t*c+' קוביות. בכל שכבה '+t+'.','אורך '+a+' ס״מ, רוחב '+b+' ס״מ וגובה '+c+' ס״מ.','נפח '+t*c+' סמ״ק. מידות הבסיס '+a+' על '+b+' ס״מ.'][j]});
 if(key==='ratio')return q(['כמה קוביות מתאימות ל־'+c+' כדורים?','כמה קוביות מתאימות ל־'+c*2+' כדורים?','כמה חלקי יחס יש בסך הכול?','כמה כדורים יש?'][j],[c*b,c*a,2+a,2*c][j],data[1].split('|')[j],['כפלנו את מספר הכדורים ב־'+b+'.','שתי הכמויות גדלו פי '+c+'.','חיברנו את שני חלקי היחס.','כל חלק שווה '+c+'. יש שני חלקים של כדורים.'][j],{reading:'היחס בין כדורים לקוביות הוא '+(j?2:1)+' ל־'+(j?a:b)+'.'+(j===3?' יש '+(2+a)*c+' צעצועים.':'')});
 let x=R(1,9),y=R(11,89);
 if(j===2)return compare(x,10,y,100);
 return q([x+' עשיריות בכתיב עשרוני?',y+' מאיות בכתיב עשרוני?','','מה המחיר הכולל בשקלים?'][j],[x/10,y/100,0,(t*100+y+10*x)/100][j],data[1].split('|')[j],['מחלקים בעשר.','מחלקים במאה.','','מחברים שקלים ואגורות בנפרד.'][j],{reading:j===3?'ספר עולה '+(t+y/100)+' שקלים ומדבקה עולה '+x*10+' אגורות.':''});
 })));
}

// Original brief passages. Word-level retrieval, open answers and transfer.
const stories={
 read5:[
 ['Our new pet','Maya finds a small cat near the gate. It is cold. She brings it a blanket and calls Dad.','Who finds the cat?|Maya|Where is the cat?|near the gate|What does Maya bring?|a blanket|Who does she call?|Dad'],
 ['At the park','Ben and Lia go to the park on Friday. Ben rides a bike. Lia reads under a tree. At noon they go home.','When do they visit the park?|Friday|Who rides a bike?|Ben|Where does Lia read?|under a tree|When do they go home?|at noon'],
 ['A little surprise','Dan has a red box. A toy train is inside. The train is for his sister, Ella. Today is her birthday.','Who has the box?|Dan|What color is it?|red|What is inside?|a toy train|Who gets the gift?|Ella'],
 ['The missing key','A key is missing. Tom looks in his bag and under his bed. His dog sits on a mat. The key is under the mat!','What is missing?|a key|Where does Tom look first?|in his bag|Who sits on a mat?|his dog|Where is the key?|under the mat']],
 read6:[
 ['A rainy plan','The class planned a picnic. It began to rain, so the children moved the blankets into the library. They ate lunch between the shelves.','What did the class plan?|a picnic|Why did they move?|rain|Where did they eat?|the library|What did they move?|the blankets'],
 ['The quiet visitor','Nina heard a noise outside. She put a bowl of water by the door. In the morning there were tiny wet paw prints. The bowl was empty.','Who heard a noise?|Nina|What was in the bowl?|water|Where was the bowl?|by the door|What did she see in the morning?|paw prints'],
 ['The shortcut','Leo wanted to arrive early, but the bridge was closed. He took the long road and reached school after the bell.','Who wanted to arrive early?|Leo|What was closed?|the bridge|Which road did he take?|the long road|When did he arrive?|after the bell'],
 ['A fair test','Two plants got the same amount of water. One was near the window. The other was in a dark box. After a week the first plant was greener.','How many plants were there?|two|What did both get equally?|water|Where was the greener plant?|near the window|How long did the test last?|a week']]
};
const lex={
 words5:['בבית|room|חדר|shelf|מדף|door|דלת|window|חלון|chair|כיסא','חיות|puppy|גור כלבים|kitten|גור חתולים|rabbit|ארנב|bird|ציפור|tail|זנב','פעולות|choose|לבחור|carry|לשאת|open|לפתוח|hide|להחביא|bring|להביא','רגשות|excited|נרגשת|worried|מודאגת|happy|שמחה|brave|אמיצה|angry|כועסת'],
 words6:['בונים סיפור|character|דמות|setting|זמן ומקום|plot|עלילה|ending|סיום|clue|רמז','רצף|first|ראשית|next|אחר כך|before|לפני|finally|לבסוף|during|במהלך','מילים שמחברות|because|כי|but|אבל|although|אף על פי ש|if|אם|or|או','חוקרות|discover|לגלות|compare|להשוות|explain|להסביר|solve|לפתור|decide|להחליט']
};
const grammar={
 grammar5:[
 ['a או an','מקשיבים לצליל הראשון. לפני צליל של תנועה אומרים an.','___ apple|an;___ cat|a;___ elephant|an;___ horse|a;___ orange|an'],
 ['יחיד ורבים','לרוב מוסיפים s. אחרי ch או x מוסיפים es.','one hat, two ___|hats;one box, two ___|boxes;one dog, two ___|dogs;one watch, two ___|watches;one book, two ___|books'],
 ['מי עושה את הפעולה','בהווה פשוט מוסיפים בדרך כלל s לפועל אחרי he, she או it.','She ___ (read) every day.|reads;I ___ (play) tennis.|play;Tom ___ (like) cats.|likes;We ___ (run) daily.|run;The dog ___ (sleep) here.|sleeps'],
 ['פועל הקישור','עם I משתמשים ב־am, עם יחיד בגוף שלישי ב־is ועם you, we, they ב־are.','I ___ happy.|am;It ___ blue.|is;We ___ ready.|are;They ___ here.|are;Maya ___ kind.|is']],
 grammar6:[
 ['עבר פשוט','בעבר הפועל לרוב מקבל ed. יש גם צורות מיוחדות, למשל went ו־saw.','We ___ (play) yesterday.|played;She ___ (go) home last night.|went;I ___ (see) a dog yesterday.|saw;Tom ___ (walk) to school yesterday.|walked;They ___ (visit) us last week.|visited'],
 ['שאלות בהווה','לפני פועל רגיל נפתח שאלת כן או לא ב־Do או Does, בהתאם לגוף.','___ she play?|Does;___ they run?|Do;___ you know?|Do;___ he read?|Does;___ Ella like fish?|Does'],
 ['מילות שאלה','מקום דורש Where, אדם דורש Who, סיבה דורשת Why וזמן דורש When.','___ is she? At home.|Where;___ called? Tom.|Who;___ is the game? At six.|When;___ did you stop? Because I was tired.|Why;___ is my book? On the shelf.|Where'],
 ['עכשיו או בדרך כלל','בהווה מתמשך משתמשים ב־am, is או are ובפועל עם ing. בהווה פשוט שימי לב לגוף.','She is ___ (read) now.|reading;He ___ (read) daily.|reads;They are ___ (play) now.|playing;We ___ (play) on Fridays.|play;It is ___ (rain) now.|raining']]
};
function english(key){
 if(stories[key])return stories[key].map(([title,reading,test])=>{
  const words=test.split('|');
  return block(title,'קראי פעם אחת בשביל הסיפור. אחר כך חזרי לשורה שמוכיחה את התשובה. עני במילים ספורות באנגלית.',sequence(4,i=>{
   let a=words[2*i+1],token=a.split(' ').at(-1);
   const line=reading.split('. ').find(s=>s.toLowerCase().includes(a.toLowerCase()))||reading;
   return q(words[i*2],a,'חפשי את המשפט שמדבר על '+(/who/i.test(words[i*2])?'דמות.':/where/i.test(words[i*2])?'מקום.':'הפרט הזה.'),'הרמז בטקסט נמצא במשפט ״'+line+'״.',{reading,lang:'en',short:true,also:[a.replace(/^(the |a |at |near |in |under |by |after |his )/i,''),...({'rain':['because it rained','it began to rain','it rained'],'two':['2'],'a week':['one week','7 days'],'Friday':['on Friday'],'paw prints':['tiny wet paw prints'],'his dog':['the dog'],'near the window':['the window'],'under the mat':['the mat']}[a]||[])]});
  }));
 });
 if(grammar[key])return grammar[key].map(([title,rule,s])=>block(title,rule,s.split(';').map(p=>{
   let [reading,a]=p.split('|');return q('איזו מילה חסרה?',a,rule,reading.replace('___',a),{reading,lang:'en'});
 })));
 return lex[key].map(row=>{
   let [title,...d]=row.split('|'),pairs=sequence(5,i=>[d[i*2],d[i*2+1]]);
   return block(title,'קראי את המילים בקול וחשבי על תמונה שמתאימה לכל אחת.',shuffle(pairs).map(([word,meaning],i)=>i<3?multi('מה פירוש המילה?',meaning,shuffle(pairs.filter(p=>p[0]!==word)).slice(0,3).map(p=>p[1]),'נסי לדמיין את המילה בתוך סיפור.',word+' — '+meaning,{reading:word}):q('איך כותבים באנגלית ״'+meaning+'״?',word,'האות הראשונה היא '+word[0]+'.',word+' — '+meaning,{lang:'en'})),);
 }).map((b,i)=>({...b,reading:lex[key][i].split('|').slice(1).join('  ·  ')}));
}
// Each pair links one concept to an application and a second retrieval task.
const science={
 nature:[
 'התאמה לתנועה|קרום שחייה|עוזר לדחוף מים בעזרת הרגליים|מה מסייע לברווז לשחות?|פרווה צפופה|מקור חד|הרגל הרחבה דוחפת יותר מים.',
 'שמירה על חום|פרווה צפופה|לוכדת שכבת אוויר מבודדת|מה מקטין איבוד חום אצל שועל באזור קר?|קרום שחייה|טפרים חדים|האוויר הכלוא מקשה על מעבר חום.',
 'הסוואה|דמיון לסביבה|מקשה על טורף להבחין בחיה|מדוע קשה לראות חרק ירוק על עלה ירוק?|שמיעה חדה|גוף חם|הצבע הדומה מטשטש את גבולות הגוף.',
 'מזון|מקור מעוקל וחזק|מסייע לקריעת מזון|איזו תכונה עוזרת לעוף דורס לקרוע את מזונו?|נוצות זנב|קרום שחייה|מבנה האיבר מתאים למה שהוא עושה.'],
 matter:[
 'מוליכות חשמלית|נחושת|מוליכה זרם חשמלי היטב|באיזה חומר נבחר לליבה של חוט חשמל?|גומי|עץ יבש|במתכות יש מטענים המסוגלים לנוע בחומר.',
 'בידוד חום|עץ יבש|מוליך חום לאט יחסית למתכת|מה מתאים לידית מבודדת של סיר?|נחושת|אלומיניום|נרצה לצמצם מעבר חום מהסיר אל היד.',
 'מגנטיות|ברזל|נמשך למגנט רגיל|איזה חומר אפשר להפריד מחול במגנט?|מלח|זכוכית|משיכה למגנט תלויה בחומר ולא רק בצבע.',
 'מסיסות|מלח בישול|מתמוסס במים בכמות מתאימה|מה ייצור תמיסה אחידה עם מים בערבוב בכמות קטנה?|חול|שמן|החומר המומס עדיין נמצא בתמיסה.'],
 water:[
 'התכה|התכה|מעבר ממוצק לנוזל|איזה שינוי מתרחש כשקרח הופך למים?|קיפאון|התעבות|הקרח מקבל חום מהסביבה.',
 'אידוי|אידוי|מעבר של מים נוזליים לאדים מפני הנוזל|למה שלולית קטנה גם בלי רתיחה?|קיפאון|התכה|מים עוברים אל האוויר במצב גז.',
 'התעבות|התעבות|מעבר מגז לנוזל|איך נוצרות טיפות על צדה החיצוני של כוס קרה?|התכה|אידוי|אדי מים באוויר מתקררים ליד הכוס.',
 'קיפאון|קיפאון|מעבר מנוזל למוצק|מה קורה למים בתבנית קרח במקפיא?|אידוי|התכה|המים מאבדים חום ונוצר קרח.'],
 energy:[
 'מקור אנרגיה|השמש|מקור לאנרגיית אור המגיעה לכדור הארץ|מה מקור האור שקולט לוח סולרי בשדה ביום?|הסוללה|הכבל|הלוח ממיר אנרגיית אור לאנרגיה חשמלית.',
 'המרת אנרגיה|אנרגיית תנועה|קשורה לגוף שנמצא בתנועה|איזו אנרגיה מתבטאת בסיבוב כנפי מאוורר?|אנרגיה כימית|אנרגיית אור|מנוע חשמלי גורם לכנפיים לנוע.',
 'אגירה|אנרגיה כימית|מוכרת לנו ממזון ומסוללות|איזו אנרגיה אגורה בסוללה של פנס כבוי?|אנרגיית אור|אנרגיית תנועה|בזמן הפעולה מתרחשת המרה לצורות אנרגיה נוספות.',
 'מעגל סגור|מעגל סגור|מאפשר זרם במסלול רצוף דרך רכיבי המעגל|מה דרוש כדי שנורה תקינה המחוברת לסוללה מתאימה תאיר?|חוט מנותק|מפסק פתוח|מסלול רצוף מחבר את שני קצות הסוללה דרך הנורה.'],
 systems:[
 'יצרנים|צמח ירוק|מייצר סוכר בעזרת אנרגיית אור|מי היצרן בשרשרת עשב, ארנב ושועל?|ארנב|שועל|פוטוסינתזה מאפשרת לצמחים לייצר סוכר.',
 'צרכנים|ארנב|ניזון מעשב ומשמש מזון לשועל|מי הצרכן הראשוני בשרשרת עשב, ארנב ושועל?|עשב|שועל|הצרכן הראשוני ניזון מהיצרן.',
 'פירוק|פטריות מסוימות|מפרקות שאריות אורגניות|מי יכול לסייע בפירוק עלים מתים בקרקע?|נץ|ארנב|הפירוק מחזיר לסביבה חומרי הזנה.',
 'יחסי גומלין|הדדיות|שני היצורים מפיקים תועלת|דבורה מקבלת צוף ומאביקה פרח. איזה קשר זה?|טריפה|תחרות|כדאי לשאול מה קיבל כל צד בקשר.'],
 inquiry:[
 'שאלת חקר|שאלה מדידה|שאלה שאפשר לבדוק באמצעות תצפיות או מדידות|איזו שאלה אפשר לבדוק בניסוי גידול?|איזה צמח הכי יפה?|מהו הפרח הכי נחמד?|גובה ניתן למדידה, בעוד שיופי הוא עניין של טעם.|כיצד כמות האור משפיעה על גובה הנבט?',
 'משתנה משפיע|כמות האור|הגורם שמשנים בכוונה בניסוי על השפעת האור|מה נשנה כדי לבדוק את השפעת האור על גובה נבטים?|סוג הזרעים|גודל העציץ|נשמור על שאר הגורמים קבועים ככל האפשר.',
 'משתנה מושפע|גובה הנבט|התוצאה שנמדדת בניסוי זה|מה נמדוד כדי לדעת אם האור שינה את גובה הנבטים?|מחיר העציץ|מספר החלונות|נשתמש באותן יחידות ובאותו זמן מדידה.',
 'חזרות|חזרות|עוזרות להקטין את ההשפעה של מקרה בודד|מה משפר את אמינות המסקנה מניסוי בנבטים?|בחירת הנבט הגבוה בלבד|שינוי כל התנאים|נשווה כמה נבטים בכל קבוצה.']
};
function sci(key){
 let rows=science[key].map(s=>s.split('|'));
 return rows.map(([title,term,def,question,b,c,why,custom],idx)=>{
 let other=rows.filter(r=>r[1]!==term),next=rows[(idx+1)%4];
 return block(title,term+' — '+def+'. '+why,[
  multi(question,custom||term,[b,c],why,why),
  multi('מה מתאים למושג ״'+term+'״?',def,shuffle(other).slice(0,2).map(r=>r[2]),why,term+' — '+def+'.'),
  multi('איזה מושג מתאים לתיאור?',term,shuffle(other).slice(0,2).map(r=>r[1]),why,why,{reading:def}),
  multi('האם ההתאמה נכונה?',idx%2?'כן':'לא',[idx%2?'לא':'כן'],'בדקי מה התפקיד המדויק של כל אחד.',term+' — '+def+'.',{reading:term+' — '+(idx%2?def:next[2])})
 ]);
 });
}

const analogies=[
 'דף|ספר|עלה|עץ|פרי|שורש|פרח|הראשון הוא חלק מן השני.',
 'סופר|ספר|מלחין|יצירה מוזיקלית|תזמורת|אוזן|פסנתר|הראשון יוצר את השני.',
 'שעון|זמן|מדחום|טמפרטורה|מחוג|שעה|גובה|הראשון מודד את השני.',
 'גוזל|ציפור|סייח|סוס|פרה|כלב|דג|הראשון הוא הצאצא הצעיר של השני.',
 'מנעול|מפתח|בורג|מברג|מסמר|פטיש|קיר|הפריט השני מסובב את הראשון.',
 'ספרייה|ספרים|כוורת דבורים|דבורים|עצים|חול|עננים|מה נמצא בדרך כלל במקום הזה?',
 'אף|ריח|לשון|טעם|צליל|מגע|ראייה|חשבי איזה חוש קשור לאיבר.',
 'אור|חושך|רעש|שקט|שיחה|נגינה|צעקה|חפשי מושגים מנוגדים.',
 'אריגה|בד|אפייה|לחם|תנור|קמח|מתכון|הראשון הוא תהליך והשני תוצר.',
 'משולש|שלוש|מחומש|חמש|ארבע|שש|שבע|ספרי את הצלעות.',
 'תפוח|פרי|מלפפון במטבח|ירק|סלט|קליפה|זרע|חפשי קבוצה כללית בשימוש במטבח.',
 'להקה של ציפורים|ציפור|עדר כבשים|כבשה|רועה|שדה|גדר|הראשון הוא אוסף של פרטים מן הסוג השני.'];
const gaps=[
 '___ הגשם, הטיול יצא כמתוכנן.|למרות|מפני ש|לכן|אילולא|הגשם היה יכול למנוע את הטיול.',
 'המפתח נשבר, ___ נאלצנו לקרוא למנעולן.|לכן|אבל|למרות|כדי ש|החלק השני הוא תוצאה.',
 'מיה לחשה ___ לא להעיר את הגור.|כדי|אך|משום|אפילו|חפשי מילה שמסמנת מטרה.',
 'היא טרחה רבות, ___ התוצאה אכזבה אותה.|ובכל זאת|לכן|מפני ש|על מנת|יש פער בין המאמץ לתוצאה.',
 'הגשר נסגר ___ עבודות תיקון.|בגלל|כדי ש|למרות ש|אילו|העבודות הן הסיבה לסגירה.',
 '___ ירד גשם מחר, נשחק בבית.|אם|כי|אמנם|אולם|החלק הראשון מתאר תנאי.',
 'אורי מיהר לתחנה, ___ האוטובוס כבר יצא.|אך|למען|בזכות|כדי|התוצאה מנוגדת למה שקיווה.',
 'החדר היה חשוך ___ הנורה נשרפה.|מפני ש|לכן|אף על פי ש|אבל|החלק השני מסביר מה גרם לחושך.',
 'לקחנו מים נוספים ___ הדרך הארוכה.|בשל|כדי ש|אף על פי ש|אילו|מילת סיבה לפני שם עצם.',
 'החתולה התמתחה ___ התעוררה משנתה.|אחרי ש|לכן|למרות|בגלל|חפשי קשר של זמן לפני פועל.',
 '___ עזרתה של יעל הצלחנו לסיים בזמן.|בזכות|אף על פי ש|לכן|כדי ש|העזרה תרמה להצלחה.',
 'הספר מעניין ___ ארוך מאוד.|אך|בשל|כיוון|אילו|יש כאן הסתייגות מן המחמאה.'];
function aptitude(key,i){
 if(key==='analogy'){const [a,b,c,d,e,f,g,h]=analogies[i%analogies.length].split('|');return multi('איזו מילה משלימה את הקשר?',d,[e,f,g],h,h,{reading:a+' קשור ל־'+b+' כמו ש־'+c+' קשור ל־___'});}
 if(key==='completion'){const [ask,a,b,c,d,h]=gaps[i%gaps.length].split('|');return multi('מה מתאים במקום החסר?',a,[b,c,d],h,h,{reading:ask})}
 if(key==='series'){
 const n=R(2,11),a=R(2,6),b=R(1,a-1),mode=i%5;
 const nums=[n];
 for(let j=0;j<5;j++){const v=nums[j];nums.push([v+a,v*2,v+j+a,v+(j%2?b:a),v*2-b][mode])}
 const ans=nums.pop();return q('מה המספר הבא משמאל לימין?',ans,'כתבי את המרווחים בין המספרים. אם הם משתנים, חפשי דפוס חוזר.', ['בכל צעד מוסיפים '+a+'.','בכל צעד כופלים בשתיים.','התוספת גדלה באחת בכל צעד.','מוסיפים לסירוגין '+a+' ואז '+b+'.','בכל צעד כופלים בשתיים ומחסירים '+b+'.'][mode],{expr:nums.join('   ·   ')+'   ·   ?'});
 }
 if(key==='shapes'){
  const arrows=['↑','↗','→','↘','↓','↙','←','↖'],n=R(0,7),jump=[2,-2,1,-1,3][i%5],seq=sequence(6,j=>arrows[(n+j*jump+48)%8]);
  const ans=seq.pop();return multi('איזה חץ ממשיך את הסדרה משמאל לימין?',ans,shuffle(arrows.filter(a=>a!==ans)).slice(0,3),'דמייני את החץ כמחוג של שעון. לאיזה כיוון הוא מסתובב?','בכל צעד החץ מסתובב '+Math.abs(jump*45)+' מעלות '+(jump>0?'עם':'נגד')+' כיוון השעון.',{expr:seq.join('   ')+'   ?',arrows:true});
 }
 if(key==='logic'){
  const [a,b,c,d]=shuffle(['נועה','דנה','מיכל','גילי','שירה','הדס','תמר']);
  if(i%3===2)return multi('מה אפשר לדעת בוודאות?',c+' לפני '+d,[d+' לפני '+c,b+' ראשונה',a+' אחרונה'],'נסי למקם את ארבעת השמות על קו.','אם '+c+' לפני '+a+' שנמצאת לפני '+d+', גם '+c+' לפני '+d+'.',{reading:c+' הגיעה לפני '+a+'. '+a+' לפני '+d+'. '+d+' לפני '+b+'.'});
  return multi(i%3===0?'מי באמצע?':'מי הגיעה אחרונה?',i%3===0?b:c,i%3===0?[a,c]:[a,b],'סדרי שלושה שמות לפי סדר ההגעה.','סדר ההגעה הוא '+a+', '+b+' ואז '+c+'.',{reading:b+' הגיעה לפני '+c+' ואחרי '+a+'.'})
 }
 const a=R(3,9),b=R(3,8),c=R(1,6);
 return i%2?q('כמה גולות יש בקופסה הקטנה?',a,'הסירי מהסכום את התוספת, ואז חלקי את השאר שווה בשווה.','אחרי הסרת התוספת נותרו '+(a*2)+' גולות בשתי קבוצות שוות.',{reading:'בשתי קופסאות יש יחד '+(2*a+c)+' גולות. בגדולה יש '+c+' יותר מבקטנה.'}):q('כמה עלתה מחברת אחת?',a,'החסירי תחילה את המחיר של העט.','המחברות יחד עלו '+a*b+' שקלים. חילקנו במספר המחברות.',{reading:b+' מחברות זהות ועט עלו '+(a*b+c)+' שקלים. העט עלה '+c+' שקלים.'});
}
function gifted(id){
 const intro={series:'קראי משמאל לימין. ננסה קודם חיבור קבוע, אחר כך כפל או שינוי שחוזר לסירוגין.',shapes:'דמייני שעון. נבדוק גם את כיוון הסיבוב וגם את גודל הצעד.',quant:'קראי קודם מה צריך לגלות. סמני מה שייך לקבוצה ומה נוסף לה בנפרד.',logic:'הפכי כל רמז לצעד אחד. אפשר לכתוב את סדר השמות על דף.',completion:'קראי את שני חלקי המשפט. האם החלק השני מסביר, מנוגד או מתאר תוצאה?',analogy:'נסחי במילים את הקשר בין שתי המילים הראשונות, ואז העבירי אותו לזוג הבא.'};
 const ids=id==='mixed'?map.gift6.slice(1).map(x=>x[0]):[id];
 return ids.map(k=>block(map.gift6.find(x=>x[0]===k)[1],intro[k],sequence(ids.length===1?12:4,i=>aptitude(k,i))));
}
function make(id){
 const full=Object.values(map).flat().find(t=>t[0]===id);
 if(!full)throw Error('Unknown topic');
 let blocks=stories[id]||grammar[id]||lex[id]?english(id):science[id]?sci(id):map.gift6.some(e=>e[0]===id)?gifted(id):mathTopic(id);
 if(blocks.length===1){
   const z=blocks[0]; blocks=['היכרות','תרגול','עוד צעד','אתגר'].map((n,i)=>block(z.title+' · '+n,z.teach,z.qs.slice(i*3,i*3+3)));
 }
 return {id,title:full[1],blocks};
}
function custom(raw){
 const clean=(x,n=380)=>['string','number'].includes(typeof x)?String(x).trim().slice(0,n):'';
 let pack=raw;
 if(typeof raw==='string'){
  const s=raw.replace(/^\s*(?:\x60{3}|~~~)(?:json)?\s*/i,'').replace(/(?:\x60{3}|~~~)\s*$/,'').trim();
  try{pack=JSON.parse(s)}
  catch{
    // Keep complete question objects when generation stopped mid-packet.
    const fragments=s.match(/\{(?:[^{}"\\]|\\.|"(?:[^"\\]|\\.)*")*\}/g)||[];
    pack={qs:fragments.flatMap(piece=>{try{return [JSON.parse(piece)]}catch{return []}})};
  }
 }
 const list=x=>Array.isArray(x)?x:x&&typeof x==='object'?[x]:[];
 const title=clean(pack?.title||pack?.topic,100);
 const rawBlocks=Array.isArray(pack)?(pack.some(x=>x?.qs||x?.questions)?pack:[{qs:pack}]):list(pack?.blocks??pack?.sections??pack?.steps??pack);
 const blocks=[],seen=new Set();
 for(const b of rawBlocks){
  if(!b)continue;
  const qs=[];
  for(const t of list(b.qs??b.questions??b.exercises??(b.ask?b:null))){
   if(!t)continue;
   let ask=clean(t.ask||t.question||t.prompt||t['שאלה'],500),a=clean(t.a??t.answer??t.correct_answer??t.correctAnswer??t['תשובה'],150);
   if(!ask||!a||/^(?:תשובה|פתרון|answer|undefined|null|\.{2,}|\?)$/i.test(a)||ask==='שאלה'||seen.has(normalize(ask)))continue;
   const why=clean(t.why||t.explanation||t.solution||t['הסבר']);
   const hint=clean(t.hint||t.clue||t['רמז']);
   seen.add(normalize(ask));
   qs.push(q(ask,a,hint&&normalize(hint)!==normalize(a)?hint:'חפשי את הנתון המרכזי בשאלה וחזרי להסבר שבתחילת החלק.',why||'נחזור להסבר ונבדוק איך הוא קשור לתשובה.',{short:true}));
  }
  if(qs.length){
   const name=clean(b.title||b.topic||title,100)||'תרגול קצר';
   blocks.push(block(name,clean(b.teach||b.explanation||b.intro||b.summary,800)||'ניזכר במה שלמדנו על '+name+' ונתקדם שאלה אחת בכל פעם.',qs));
  }
 }
 if(!blocks.length)throw Error('לא נמצאה תשובה ברורה שאפשר לבדוק. אפשר לצרף עוד משפט מהמחברת.');
 return {id:'custom-'+Date.now(),title:title||blocks[0].title,blocks};
}
return {subjects,map,make,check,custom,shuffle,normalize};
})();
if(typeof module!=='undefined')module.exports=School;
