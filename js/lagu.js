/* Lagu Misa: pustaka lagu (PDF/gambar) dari folder Google Drive + daftar lagu (setlist) pada jadwal Koor.
 * Hanya aktif pada mode Google Sheets. File dibaca oleh skrip Apps Script, folder tidak perlu dibuka untuk umum. */
if(SHEETS){
  let LG=null,LGERR='',LB='',LQ='',LF=[],RDL=[],RDI=0,RDZ=1,JSET=[];
  const FILES={},ORDER=[];
  const ICM='<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
  const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  $('t7').insertAdjacentHTML('afterend','<button class="tab" id="t10" onclick="tab(10)"><svg viewBox="0 0 24 24">'+ICM+'</svg><span>Lagu Misa</span></button>');
  $('imp').insertAdjacentHTML('beforebegin','<section id="lagu" style="display:none;max-width:1400px;margin:auto"></section>');
  document.body.insertAdjacentHTML('beforeend',`<div id="rd" class="rd" hidden><div class="rd-bar"><div class="rd-tt"><b id="rd_t"></b><span id="rd_k"></span></div>
    <div class="rd-ct"><button id="rd_p" onclick="rdNav(-1)" aria-label="Sebelumnya">‹</button><button id="rd_n" onclick="rdNav(1)" aria-label="Berikutnya">›</button>
    <button onclick="rdZoom(-.25)" aria-label="Perkecil">A−</button><button onclick="rdZoom(.25)" aria-label="Perbesar">A+</button><button onclick="rdFull()" aria-label="Layar penuh">⛶</button><button onclick="tutupRd()" aria-label="Tutup">✕</button></div></div><div class="rd-b" id="rd_b"></div></div>`);
  $('j_cat').insertAdjacentHTML('afterend',`<div id="j_laguw" style="display:none"><label>Daftar lagu (setlist)</label><input id="j_lq" placeholder="Ketik judul lagu untuk menambah" oninput="setCari()" autocomplete="off"><div id="j_lhasil" class="sres"></div><ol id="j_lset" class="slist"></ol></div>`);

  /* ----- daftar lagu ----- */
  muatLagu=function(){return API.laguList().then(r=>{LG=r;LGERR=''}).catch(e=>{LG=null;LGERR=e.message})};
  renderLagu=function(){
    if(!LG&&!LGERR){$('lagu').innerHTML='<div class="empty">Memuat daftar lagu…</div>';muatLagu().then(renderLagu);return}
    if(LGERR){$('lagu').innerHTML=`<div class="jempty"><div><svg viewBox="0 0 24 24">${ICM}</svg></div><b>Daftar lagu belum bisa dimuat</b><p>${esc(LGERR)}</p></div>`;return}
    const had=document.activeElement&&document.activeElement.id==='lq',q=LQ.toLowerCase();
    LF=LG.lagu.filter(x=>(!LB||x.bagian===LB)&&(!q||x.judul.toLowerCase().includes(q)));
    $('lagu').innerHTML=`<div class="jh"><div><h2>Lagu Misa</h2><p>${LG.lagu.length} lagu di ${LG.bagian.length} bagian</p></div><div class="row"><input class="search" id="lq" style="width:240px;margin:0" placeholder="Cari judul lagu" value="${esc(LQ)}" oninput="laguCari(this.value)">${ME.role==='admin'?'<button class="alt" onclick="laguSegar()">Segarkan daftar</button>':''}</div></div>
    <div class="chips"><button class="chipb${LB?'':' on'}" onclick="laguBagian(null)">Semua <b>${LG.lagu.length}</b></button>${LG.bagian.map(b=>`<button class="chipb${LB===b?' on':''}" data-b="${esc(b)}" onclick="laguBagian(this)">${esc(b)} <b>${LG.lagu.filter(x=>x.bagian===b).length}</b></button>`).join('')}</div>`+
    (LF.length?LG.bagian.filter(b=>LF.some(x=>x.bagian===b)).map(b=>`<h4 class="jm-h">${esc(b)}</h4><div class="lgg">${LF.filter(x=>x.bagian===b).map(x=>`<button class="lc ${x.tipe}" onclick="bukaLaguId('${x.id}')"><i>${x.tipe==='pdf'?'PDF':'Gambar'}</i><b>${esc(x.judul)}</b></button>`).join('')}</div>`).join(''):
      `<div class="jempty"><div><svg viewBox="0 0 24 24">${ICM}</svg></div><b>Tidak ada lagu yang cocok</b><p>Ubah kata kunci atau pilih bagian lain.</p></div>`);
    if(had){const e=$('lq');e.focus();e.setSelectionRange(e.value.length,e.value.length)}};
  laguBagian=function(el){LB=el?el.dataset.b:'';renderLagu()};
  laguCari=function(v){LQ=v;renderLagu()};
  laguSegar=function(){call('laguSegarkan',[],r=>{msg(r.jumlah+' lagu di '+r.bagian+' bagian');LG=null;LGERR='';renderLagu()})};
  bukaLaguId=function(id){bukaLagu(LF.map(x=>({id:x.id,j:x.judul,k:x.bagian})),LF.findIndex(x=>x.id===id))};

  /* ----- pembaca ----- */
  bukaLagu=function(list,i){if(!list.length)return;RDL=list;RDI=Math.max(0,i);RDZ=1;$('rd').hidden=false;document.body.classList.add('rd-open');tampilRd()};
  tutupRd=function(){if(document.fullscreenElement)document.exitFullscreen();$('rd').hidden=true;document.body.classList.remove('rd-open')};
  rdNav=function(d){const n=RDI+d;if(n<0||n>=RDL.length)return;RDI=n;RDZ=1;tampilRd()};
  rdZoom=function(d){RDZ=Math.min(4,Math.max(.5,RDZ+d));ambilFile(RDL[RDI].id).then(f=>gambarRd(f,RDI)).catch(()=>{})};
  rdFull=function(){const e=$('rd');if(document.fullscreenElement)document.exitFullscreen();else if(e.requestFullscreen)e.requestFullscreen()};
  async function tampilRd(){const s=RDL[RDI],my=RDI;$('rd_t').textContent=s.j;$('rd_k').textContent=s.k+' · '+(RDI+1)+' / '+RDL.length;$('rd_p').disabled=RDI<=0;$('rd_n').disabled=RDI>=RDL.length-1;
    $('rd_b').innerHTML='<div class="rd-w">Memuat lagu…</div>';
    try{const f=await ambilFile(s.id);if(my!==RDI)return;await gambarRd(f,my);if(RDL[my+1])ambilFile(RDL[my+1].id).catch(()=>{})}
    catch(e){if(my===RDI)$('rd_b').innerHTML=`<div class="rd-w">${esc(e.message)}</div>`}}
  async function ambilFile(id){if(FILES[id])return FILES[id];const r=await API.laguFile(id),bin=Uint8Array.from(atob(r.data),c=>c.charCodeAt(0));
    FILES[id]={mime:r.mime,bytes:bin,url:URL.createObjectURL(new Blob([bin],{type:r.mime}))};ORDER.push(id);
    while(ORDER.length>20){const o=ORDER.shift();URL.revokeObjectURL(FILES[o].url);delete FILES[o]}return FILES[id]}
  function loadPdfjs(){return window.pdfjsLib?Promise.resolve(window.pdfjsLib):new Promise((res,rej)=>{const s=document.createElement('script');s.src=PDFJS+'pdf.min.js';
    s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';res(window.pdfjsLib)};s.onerror=()=>rej(new Error('pdf.js tidak termuat'));document.head.appendChild(s)})}
  async function gambarRd(f,my){const b=$('rd_b');
    if(f.mime.indexOf('image/')===0){b.innerHTML=`<img class="rd-img" src="${f.url}" style="width:${RDZ*100}%" alt="">`;return}
    try{const lib=await loadPdfjs(),doc=await lib.getDocument({data:f.bytes.slice()}).promise;if(my!==RDI)return;b.innerHTML='';const cw=Math.max(200,b.clientWidth-24),dpr=window.devicePixelRatio||1;
      for(let n=1;n<=doc.numPages;n++){if(my!==RDI)return;const pg=await doc.getPage(n),v0=pg.getViewport({scale:1}),sc=cw*RDZ/v0.width,v=pg.getViewport({scale:sc*dpr}),c=document.createElement('canvas');
        c.width=v.width;c.height=v.height;c.style.width=(v.width/dpr)+'px';c.className='rd-pg';b.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}}
    catch(e){if(my===RDI)b.innerHTML=`<iframe class="rd-if" src="${f.url}"></iframe><a class="rd-new" href="${f.url}" target="_blank" rel="noopener">Buka PDF di tab baru</a>`}}
  document.addEventListener('keydown',e=>{if($('rd').hidden)return;if(e.key==='Escape')tutupRd();else if(e.key==='ArrowRight')rdNav(1);else if(e.key==='ArrowLeft')rdNav(-1)});

  /* ----- setlist pada jadwal Koor ----- */
  const KOOR=['Tugas Koor','Latihan Koor'];
  setRender=function(){$('j_lset').innerHTML=JSET.length?JSET.map((s,i)=>`<li><span>${esc(s.j)}<small>${esc(s.k)}</small></span><span class="sb"><button type="button" class="alt sm" onclick="setGeser(${i},-1)" aria-label="Naik">↑</button><button type="button" class="alt sm" onclick="setGeser(${i},1)" aria-label="Turun">↓</button><button type="button" class="del sm" onclick="setHapus(${i})" aria-label="Hapus">✕</button></span></li>`).join(''):'<li class="sempty">Belum ada lagu. Cari judul di atas lalu klik untuk menambah.</li>'};
  setCari=function(){const q=$('j_lq').value.trim().toLowerCase(),h=$('j_lhasil');if(!q){h.innerHTML='';return}
    if(!LG&&!LGERR){muatLagu().then(setCari);return}if(LGERR){h.innerHTML=`<div class="sempty">${esc(LGERR)}</div>`;return}
    const r=LG.lagu.filter(x=>x.judul.toLowerCase().includes(q)&&!JSET.some(s=>s.id===x.id)).slice(0,8);
    h.innerHTML=r.length?r.map(x=>`<button type="button" onclick="setTambah('${x.id}')"><b>${esc(x.judul)}</b><small>${esc(x.bagian)}</small></button>`).join(''):'<div class="sempty">Tidak ada lagu yang cocok.</div>'};
  setTambah=function(id){const x=LG.lagu.find(l=>l.id===id);if(!x)return;JSET.push({id:x.id,j:x.judul,k:x.bagian});$('j_lq').value='';$('j_lhasil').innerHTML='';setRender()};
  setGeser=function(i,d){const n=i+d;if(n<0||n>=JSET.length)return;const t=JSET[i];JSET[i]=JSET[n];JSET[n]=t;setRender()};
  setHapus=function(i){JSET.splice(i,1);setRender()};
  const _fj=formJad,_ju=jadUi,_js=API.jadwalSimpan;
  formJad=function(id,kelId){_fj(id,kelId);const j=(D.jadwal||[]).find(x=>x.id===id);try{JSET=j&&j.lagu?JSON.parse(j.lagu):[]}catch(e){JSET=[]}
    $('j_lq').value='';$('j_lhasil').innerHTML='';setRender();if(!LG&&!LGERR)muatLagu()};
  jadUi=function(){_ju();$('j_laguw').style.display=KOOR.includes($('j_jenis').value)?'':'none'};
  API.jadwalSimpan=o=>{o.lagu=KOOR.includes(o.jenis)?JSON.stringify(JSET):'';return _js(o)};
  window.setlistHtml=function(j){let s=[];try{s=j.lagu?JSON.parse(j.lagu):[]}catch(e){}if(!s.length)return '';
    return `<div class="sl2"><div class="sl2-t">Daftar lagu</div><ol>${s.map((x,i)=>`<li><button type="button" class="lk" onclick="bukaSet('${j.id}',${i})"><span>${esc(x.j)}</span><small>${esc(x.k)}</small></button></li>`).join('')}</ol></div>`};
  bukaSet=function(jid,i){const j=(D.jadwal||[]).find(x=>x.id===jid);if(j&&j.lagu)bukaLagu(JSON.parse(j.lagu),i)};

  /* ----- menu ----- */
  (()=>{const o=tab;tab=function(n){o(n);$('lagu').style.display=n==10?'block':'none';$('t10').classList.toggle('on',n==10);if(n==10){$('ptitle').textContent='Lagu Misa';renderLagu()}}})();
  (()=>{const o=start;start=function(){o();const b=$('t10');if(ME.role==='tamu'){b.style.display='none';API.laguTamuAktif().then(on=>{b.style.display=on?'':'none'}).catch(()=>{})}else b.style.display=''}})();
}
