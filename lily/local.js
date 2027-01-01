'use strict';
const Local=(()=>{
const atHome=location.origin==='http://127.0.0.1:18747';
const sk='lily-v45-session',off='לשיחה, לקריאת תמונה או ליצירת שיעור חדש במודל, בחרי ״חיבור למק״ במסך המקצועות.';
let token='',ready=false,controller=null;
try{token=sessionStorage.getItem(sk)||''}catch{}
function disconnect(){controller?.abort();ready=false;token='';try{sessionStorage.removeItem(sk)}catch{}}
async function call(path,payload,ms=6000){
 if(path!=='connect'&&!token)throw Error(off);
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);
 if(path==='study')controller=ctrl;
 try{
   let response;
   try{response=await fetch('http://127.0.0.1:18745/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Lily':token},body:JSON.stringify(payload),signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})}
   catch{ready=false;throw Error('אין מענה מהמק. בדקי שחלון החיבור פתוח ושיש לדפדפן גישה לרשת המקומית.')}
   if(response.status===401){disconnect();throw Error('קוד החיבור לא מתאים. השתמשי במספר שמופיע כעת בחלון במק.')}
   if(response.status===429)throw Error('נסי שוב בעוד דקה.');
   if(!response.ok){ready=false;throw Error('בדקי ש־Ollama והמודל gemma3:12b זמינים במק.')}
   return await response.json();
 }finally{clearTimeout(timer);if(controller===ctrl)controller=null}
}
async function status(){if(!token)return false;try{ready=!!(await call('status',{})).ready}catch{ready=false}return ready}
async function home(){
 if(!atHome)return status();
 if(token&&await status())return true;
 try{await connect('home');return ready}catch{return false}
}
async function connect(code){
 token=(await call('connect',{code})).token;
 try{sessionStorage.setItem(sk,token)}catch{}
 if(!await status())throw Error('החיבור נפתח. פתחי את Ollama עם gemma3:12b במק ונסי שוב.');
}
async function model(op,text,count,photo){
 const r=await call('study',{op,text,count,photo},245000);ready=true;return r.answer;
}
async function scan(canvas){
 if(!token)throw Error('קריאת צילום או סריקה דורשת חיבור למק. אפשר גם להדביק טקסט.');
 const raw=canvas.toDataURL('image/jpeg',0.86).split(',')[1];
 return model('scan','תמללי את החומר הלימודי לפי הסדר, בלי לפתור ובלי להשלים מידע. שמרי על כיוון הכתיבה ועל הספרות. סמני [לא ברור] במקום לא קריא.',0,raw);
}
async function read(file){
 if(file.size>32*1024*1024)throw Error('גודל מרבי לקובץ הוא 32 מ״ב.');
 const ext=file.name.toLowerCase().split('.').pop();
 if(['txt','csv','md'].includes(ext))return file.text();
 if(ext==='docx'){
   const {unzipSync,strFromU8}=fflate;
   const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name==='word/document.xml'&&f.originalSize<=12000000});
   if(!data['word/document.xml'])throw Error('אין טקסט קריא במסמך Word. נסי להעתיק את הפסקה לכאן.');
   const xml=new DOMParser().parseFromString(strFromU8(data['word/document.xml']),'application/xml');
   return Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).join('\n');
 }
 if(ext==='pdf'){
   const pdf=await import('./vendor/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.min.mjs',location.href).href;
   const doc=await pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
   try{
    if(doc.numPages>12)throw Error('בחרי קטע של עד 12 עמודי PDF.');
    const parts=[];
    for(let i=1;i<=doc.numPages;i++){
     const page=await doc.getPage(i);
     let str=(await page.getTextContent()).items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim();
     if(str.length<5){
       const v=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2,1600/Math.max(v.width,v.height))});
       const c=document.createElement('canvas');c.width=viewport.width;c.height=viewport.height;
       await page.render({canvasContext:c.getContext('2d'),viewport}).promise;str=await scan(c);
     }
     parts.push(str);page.cleanup();
    }
    return parts.join('\n\n');
   }finally{await doc.destroy()}
 }
 if(!/^(png|jpeg|jpg|webp)$/i.test(ext))throw Error('בחרי מסמך DOCX, טקסט, PDF או צילום JPG, PNG או WebP.');
 const image=await createImageBitmap(file),c=document.createElement('canvas'),f=Math.min(1,1600/Math.max(image.width,image.height));
 c.width=image.width*f;c.height=image.height*f;
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);image.close();return scan(c);
}
async function documents(){
 const picker=document.createElement('input');picker.type='file';picker.hidden=true;document.body.appendChild(picker);picker.multiple=true;picker.accept='.txt,.md,.csv,.docx,.pdf,.png,.jpeg,.jpg,.webp';
 const files=await new Promise(resolve=>{picker.oncancel=()=>resolve([]);picker.onchange=()=>resolve(Array.from(picker.files));picker.click()});
 picker.remove();const results=[];
 for(const file of files){
  try{const text=await read(file);results.push({text:text.slice(0,60000),name:file.name,long:text.length>60000})}
  catch(e){results.push({error:e.message||'לא ניתן לקרוא את הקובץ.',name:file.name})}
 }
 return results;
}
return {atHome,home,status,connect,disconnect,model,documents,read,cancel(){controller?.abort()},get ready(){return ready},get connected(){return !!token},off};
})();
