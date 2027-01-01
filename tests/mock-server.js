/* Server uji: menjalankan sheets/Code.gs dengan layanan Google tiruan (dalam memori).
 * Pakai: node tests/mock-server.js [port]   -> http://localhost:8787/exec
 * GET /outbox = email terkirim, POST /reset = kosongkan data. Hanya untuk pengujian. */
const http=require('http'),fs=require('fs'),vm=require('vm'),crypto=require('crypto'),path=require('path');
const PORT=+process.argv[2]||8787;
const SRC=fs.readFileSync(path.join(__dirname,'../sheets/Code.gs'),'utf8')
  .replace("const APP_URL = '';","const APP_URL = 'http://localhost:9999/index.html';")
  .replace("const FOLDER_LAGU = '';","const FOLDER_LAGU = 'ROOT';")
  .replace("const EMAIL_ADMIN = '';","const EMAIL_ADMIN = 'admin@contoh.id';").replace("const SANDI_ADMIN = '';","const SANDI_ADMIN = 'rahasia123';");
const sb=a=>Array.from(a).map(x=>x>127?x-256:x);
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64'),PDF=Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
function drive(){
  const reg={},F=(id,name,mime,b)=>(reg[id]={getId:()=>id,getName:()=>name,getMimeType:()=>mime,getSize:()=>b.length,getBlob:()=>({getBytes:()=>Array.from(b).map(x=>x>127?x-256:x),getContentType:()=>mime})}),
    it=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}},
    Fo=(id,name,files,subs)=>({getId:()=>id,getName:()=>name,getFiles:()=>it(files),getFolders:()=>it(subs)});
  const root=Fo('ROOT','Lagu',[F('f_bebas','Lagu Bebas.jpg','image/jpeg',PNG),F('f_txt','catatan.txt','text/plain',Buffer.from('x')),F('f_besar','Terlalu Besar.pdf','application/pdf',Buffer.alloc(7*1048576))],
    [Fo('m1','Lagu Maria',[F('f_ave','Ave Maria.pdf','application/pdf',PDF)],[]),
     Fo('m2','Lagu Misa',[F('f_salam','Salam Umat.pdf','application/pdf',PDF)],[
       Fo('d1','02 Tuhan Kasihanilah',[F('f_kyrie','Kyrie Jawa.pdf','application/pdf',PDF)],[]),
       Fo('d2','01 Pembukaan',[F('f_hari','10 Hari Ini Kita Bernyanyi.pdf','application/pdf',PDF),F('f_mari','2 Mari Bersukacita.png','image/png',PNG)],[]),
       Fo('d3','03 Komuni',[F('f_roti','Roti Hidup.pdf','application/pdf',PDF)],[
         Fo('d5','Anak-anak',[F('f_yesus','Yesus Sahabat.png','image/png',PNG)],[]),
         Fo('d4','Arsip',[],[Fo('d6','Lama',[F('f_lama','Lagu Lama.pdf','application/pdf',PDF)],[])])])])]);
  F('f_luar','Rahasia Pribadi.pdf','application/pdf',PDF);
  return {getFolderById:id=>{if(id!=='ROOT')throw new Error('tidak ada');return root},getFileById:id=>{if(!reg[id])throw new Error('tidak ada');return reg[id]}};
}
function mk(){
  const sheets={},cache=new Map(),outbox=[];
  const Sheet=name=>{const rows=[];let maxR=1000;const s={name,rows,
    getLastRow:()=>{for(let i=rows.length-1;i>=0;i--)if(rows[i]&&rows[i].some(v=>v!==''&&v!=null))return i+1;return 0},
    getMaxRows:()=>maxR,insertRowsAfter:(a,n)=>{maxR+=n},setFrozenRows(){},
    getRange(r,c,nr=1,nc=1){const R={getValues:()=>{const o=[];for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++){const v=(rows[r-1+i]||[])[c-1+j];row.push(v==null?'':v)}o.push(row)}return o},
      setValues(v){for(let i=0;i<v.length;i++){rows[r-1+i]=rows[r-1+i]||[];for(let j=0;j<v[i].length;j++)rows[r-1+i][c-1+j]=v[i][j]}return R},
      setValue(v){return R.setValues([[v]])},setNumberFormat:()=>R,setFontWeight:()=>R,setBackground:()=>R};return R},
    appendRow(v){rows[s.getLastRow()]=v.slice()},deleteRow(i){rows.splice(i-1,1)}};return s};
  const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>(sheets[n]=Sheet(n)),getSheets:()=>Object.values(sheets)};
  const sha=b=>sb(crypto.createHash('sha256').update(b).digest());
  const ctx={SpreadsheetApp:{getActiveSpreadsheet:()=>ss},
    Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:'s'},computeDigest:(a,i)=>sha(typeof i==='string'?Buffer.from(i):Buffer.from(i.map(x=>x&255))),
      base64Encode:a=>Buffer.from(a.map(x=>x&255)).toString('base64'),newBlob:s=>({getBytes:()=>sb(Buffer.from(s))}),formatDate:d=>new Date(d).toISOString().slice(0,10)},
    CacheService:{getScriptCache:()=>({get:k=>{const v=cache.get(k);return v&&v.e>Date.now()?v.v:null},put:(k,v,t)=>cache.set(k,{v,e:Date.now()+(t||600)*1000}),remove:k=>cache.delete(k)})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({content:s,setMimeType(){return this}})},
    DriveApp:drive(),MailApp:{sendEmail:m=>outbox.push(m)},Session:{getScriptTimeZone:()=>'Asia/Jakarta'},Logger:{log:()=>{}},Date,JSON,Math,Number,String,Object,Array,Error,RegExp};
  vm.createContext(ctx);vm.runInContext(SRC+'\n;this.__api={doPost,doGet,siapkan,aturAdmin};',ctx);
  ctx.__api.siapkan();ctx.__api.aturAdmin();
  return {api:ctx.__api,outbox,sheets};
}
let G=mk();
http.createServer((req,res)=>{
  const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  if(req.method==='OPTIONS'){res.writeHead(204,h);return res.end()}
  let body='';req.on('data',c=>body+=c).on('end',()=>{
    if(req.url.startsWith('/outbox')){res.writeHead(200,{...h,'Content-Type':'application/json'});return res.end(JSON.stringify(G.outbox))}
    if(req.url.startsWith('/seed-user')){const u=JSON.parse(body),s=G.sheets.Pengguna;s.appendRow([u.email,u.role,u.status,u.idKel||'','','','']);res.writeHead(200,h);return res.end('ok')}
    if(req.url.startsWith('/reset')){G=mk();res.writeHead(200,h);return res.end('ok')}
    const o=req.method==='POST'?G.api.doPost({postData:{contents:body}}):G.api.doGet();
    res.writeHead(200,{...h,'Content-Type':'application/json'});res.end(o.content)});
}).listen(PORT,()=>console.log('mock Apps Script di http://localhost:'+PORT+'/exec'));
