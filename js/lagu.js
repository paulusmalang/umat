/* Lagu Misa: pustaka lagu (PDF/gambar) dari folder Google Drive, bertingkat Folder > Subfolder,
 * lengkap dengan unduhan per lagu dan daftar lagu (setlist) pada jadwal Tugas Koor. Latihan Koor bisa
 * dihubungkan ke Tugas Koor sehingga daftar lagunya ikut. Hanya aktif pada mode Google Sheets. */
if(SHEETS){
  let LG=null,LGERR='',LB='',LS=null,LQ='',LF=[],RDL=[],RDI=0,RDZ=1,JSET=[];
  const FILES={},ORDER=[],KOOR=['Tugas Koor','Latihan Koor'];
  const ICM='<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
  const DL='<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const EXT={'application/pdf':'.pdf','image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif'};
  const lbl=x=>x.bagian+(x.sub?' \u203a '+x.sub:''),parseL=s=>{try{return s?JSON.parse(s):[]}catch(e){return[]}};
  $('t7').insertAdjacentHTML('afterend','<button class="tab" id="t10" onclick="tab(10)"><svg viewBox="0 0 24 24">'+ICM+'</svg><span>Lagu Misa</span></button>');
  $('imp').insertAdjacentHTML('beforebegin','<section id="lagu" style="display:none;max-width:1400px;margin:auto"></section>');
  document.body.insertAdjacentHTML('beforeend',`<div id="rd" class="rd" hidden><div class="rd-bar"><div class="rd-tt"><b id="rd_t"></b><span id="rd_k"></span></div>
    <div class="rd-ct"><button id="rd_p" onclick="rdNav(-1)" aria-label="Sebelumnya">‹</button><button id="rd_n" onclick="rdNav(1)" aria-label="Berikutnya">›</button>
    <button onclick="rdZoom(-.25)" aria-label="Perkecil">A−</button><button onclick="rdZoom(.25)" aria-label="Perbesar">A+</button><button onclick="unduhRd()" aria-label="Unduh" title="Unduh">${DL}</button><button onclick="rdFull()" aria-label="Layar penuh">⛶</button><button onclick="tutupRd()" aria-label="Tutup">✕</button></div></div><div class="rd-b" id="rd_b"></div></div>`);
  $('j_cat').insertAdjacentHTML('afterend',`<div id="j_tugw" style="display:none"><label>Untuk misa (Tugas Koor)</label><select id="j_tugas" onchange="tugasUi()"></select><div id="j_tugi"></div></div>
    <div id="j_laguw" style="display:none"><label>Daftar lagu (setlist)</label><input id="j_lq" placeholder="Ketik judul lagu untuk menambah" oninput="setCari()" autocomplete="off"><div id="j_lhasil" class="sres"></div><ol id="j_lset" class="slist"></ol></div>`);

  /* ----- daftar lagu ----- */
  muatLagu=function(){return API.laguList().then(r=>{LG=r;LGERR=''}).catch(e=>{LG=null;LGERR=e.message})};
  renderLagu=function(){
    if(!LG&&!LGERR){$('lagu').innerHTML='<div class="empty">Memuat daftar lagu…</div>';muatLagu().then(renderLagu);return}
    if(LGERR){$('lagu').innerHTML=`<div class="jempty"><div><svg viewBox="0 0 24 24">${ICM}</svg></div><b>Daftar lagu belum bisa dimuat</b><p>${esc(LGERR)}</p></div>`;return}
    const had=document.activeElement&&document.activeElement.id==='lq',q=LQ.toLowerCase();
    LF=LG.lagu.filter(x=>(!LB||x.bagian===LB)&&(!LB||LS===null||x.sub===LS)&&(!q||x.judul.toLowerCase().includes(q)||lbl(x).toLowerCase().includes(q)));
    const subs=LB?LG.lagu.filter(x=>x.bagian===LB).map(x=>x.sub).filter((s,i,a)=>a.indexOf(s)===i):[];
    const card=x=>`<div class="lcw"><button class="lc ${x.tipe}" onclick="bukaLaguId('${x.id}')"><i>${x.tipe==='pdf'?'PDF':'Gambar'}</i><b>${esc(x.judul)}</b></button><button class="lc-dl" onclick="unduhLagu('${x.id}')" title="Unduh ${esc(x.judul)}" aria-label="Unduh ${esc(x.judul)}">${DL}</button></div>`;
    let body='';
    LG.bagian.forEach(b=>{const bl=LF.filter(x=>x.bagian===b);if(!bl.length)return;
      const gr=[];bl.forEach(x=>{let g=gr[gr.length-1];if(!g||g.s!==x.sub){g={s:x.sub,l:[]};gr.push(g)}g.l.push(x)});
      body+=`<h3 class="lg-h">${esc(b)}<span>${bl.length} lagu</span></h3>`+gr.map(g=>(g.s?`<h4 class="lg-s">${esc(g.s)}<span>${g.l.length}</span></h4>`:'')+`<div class="lgg">${g.l.map(card).join('')}</div>`).join('')});
    $('lagu').innerHTML=`<div class="jh"><div><h2>Lagu Misa</h2><p>${LG.lagu.length} lagu di ${LG.bagian.length} folder</p></div><div class="row"><input class="search" id="lq" style="width:240px;margin:0" placeholder="Cari judul lagu" value="${esc(LQ)}" oninput="laguCari(this.value)">${ME.role==='admin'?'<button class="alt" onclick="laguSegar()">Segarkan daftar</button>':''}</div></div>
    <div class="chips"><button class="chipb${LB?'':' on'}" onclick="laguBagian(null)">Semua <b>${LG.lagu.length}</b></button>${LG.bagian.map(b=>`<button class="chipb${LB===b?' on':''}" data-b="${esc(b)}" onclick="laguBagian(this)">${esc(b)} <b>${LG.lagu.filter(x=>x.bagian===b).length}</b></button>`).join('')}</div>
    ${subs.length>1||(subs.length===1&&subs[0])?`<div class="chips subc"><button class="chipb${LS===null?' on':''}" data-all="1" onclick="laguSub(this)">Semua subfolder</button>${subs.map(s=>`<button class="chipb${LS===s?' on':''}" data-s="${esc(s)}" onclick="laguSub(this)">${s?esc(s):'Langsung di folder'} <b>${LG.lagu.filter(x=>x.bagian===LB&&x.sub===s).length}</b></button>`).join('')}</div>`:''}`+
    (LF.length?body:`<div class="jempty"><div><svg viewBox="0 0 24 24">${ICM}</svg></div><b>Tidak ada lagu yang cocok</b><p>Ubah kata kunci atau pilih folder lain.</p></div>`);
    if(had){const e=$('lq');e.focus();e.setSelectionRange(e.value.length,e.value.length)}};
  laguBagian=function(el){LB=el?el.dataset.b:'';LS=null;renderLagu()};
  laguSub=function(el){LS=el.dataset.all?null:el.dataset.s;renderLagu()};
  laguCari=function(v){LQ=v;renderLagu()};
  laguSegar=function(){call('laguSegarkan',[],r=>{msg(r.jumlah+' lagu di '+r.bagian+' folder');LG=null;LGERR='';renderLagu()})};
  bukaLaguId=function(id){bukaLagu(LF.map(x=>({id:x.id,j:x.judul,k:lbl(x)})),LF.findIndex(x=>x.id===id))};

  /* ----- unduh ----- */
  async function unduh(id,nama){try{msg('Menyiapkan unduhan…');const f=await ambilFile(id),a=document.createElement('a');
    a.href=f.url;a.download=String(nama||'lagu').replace(/[\\/:*?"<>|]+/g,' ').trim()+(EXT[f.mime]||'');document.body.appendChild(a);a.click();a.remove()}catch(e){msg(e.message)}}
  unduhLagu=function(id){const x=LG&&LG.lagu.find(l=>l.id===id);return unduh(id,x?x.judul:'lagu')};
  unduhRd=function(){return unduh(RDL[RDI].id,RDL[RDI].j)};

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
  const tugasDari=j=>j.jenis==='Latihan Koor'&&j.id_tugas?(D.jadwal||[]).find(x=>x.id===j.id_tugas&&x.jenis==='Tugas Koor')||null:null,
        setlistDari=j=>parseL((tugasDari(j)||j).lagu);
  setRender=function(){$('j_lset').innerHTML=JSET.length?JSET.map((s,i)=>`<li><span>${esc(s.j)}<small>${esc(s.k)}</small></span><span class="sb"><button type="button" class="alt sm" onclick="setGeser(${i},-1)" aria-label="Naik">↑</button><button type="button" class="alt sm" onclick="setGeser(${i},1)" aria-label="Turun">↓</button><button type="button" class="del sm" onclick="setHapus(${i})" aria-label="Hapus">✕</button></span></li>`).join(''):'<li class="sempty">Belum ada lagu. Cari judul di atas lalu klik untuk menambah.</li>'};
  setCari=function(){const q=$('j_lq').value.trim().toLowerCase(),h=$('j_lhasil');if(!q){h.innerHTML='';return}
    if(!LG&&!LGERR){muatLagu().then(setCari);return}if(LGERR){h.innerHTML=`<div class="sempty">${esc(LGERR)}</div>`;return}
    const r=LG.lagu.filter(x=>x.judul.toLowerCase().includes(q)&&!JSET.some(s=>s.id===x.id)).slice(0,8);
    h.innerHTML=r.length?r.map(x=>`<button type="button" onclick="setTambah('${x.id}')"><b>${esc(x.judul)}</b><small>${esc(lbl(x))}</small></button>`).join(''):'<div class="sempty">Tidak ada lagu yang cocok.</div>'};
  setTambah=function(id){const x=LG.lagu.find(l=>l.id===id);if(!x)return;JSET.push({id:x.id,j:x.judul,k:lbl(x)});$('j_lq').value='';$('j_lhasil').innerHTML='';setRender()};
  setGeser=function(i,d){const n=i+d;if(n<0||n>=JSET.length)return;const t=JSET[i];JSET[i]=JSET[n];JSET[n]=t;setRender()};
  setHapus=function(i){JSET.splice(i,1);setRender()};
  tugasUi=function(){const j=$('j_jenis').value,tid=j==='Latihan Koor'?$('j_tugas').value:'',t=(D.jadwal||[]).find(x=>x.id===tid),s=t?parseL(t.lagu):[];
    $('j_laguw').style.display=(j==='Tugas Koor'||(j==='Latihan Koor'&&!tid))?'':'none';
    $('j_tugi').innerHTML=t?(s.length?`<div class="sub2" style="margin-top:6px">Daftar lagu mengikuti Tugas Koor ini:</div><ol class="slist ro">${s.map(x=>`<li>${esc(x.j)}<small>${esc(x.k)}</small></li>`).join('')}</ol>`:'<div class="sub2" style="margin-top:6px">Tugas Koor ini belum punya daftar lagu. Isi lebih dulu di jadwal Tugas Koor.</div>'):''};
  const _fj=formJad,_ju=jadUi,_js=API.jadwalSimpan;
  formJad=function(id,kelId){_fj(id,kelId);const j=(D.jadwal||[]).find(x=>x.id===id),t0=hariIni(),lim=new Date();lim.setDate(lim.getDate()-7);const tl=lim.toLocaleDateString('sv-SE');
    try{JSET=j&&j.lagu?JSON.parse(j.lagu):[]}catch(e){JSET=[]}
    const op=(D.jadwal||[]).filter(x=>x.jenis==='Tugas Koor'&&(x.tanggal>=tl||(j&&x.id===j.id_tugas))).sort((a,b)=>a.tanggal.localeCompare(b.tanggal)),near=op.find(x=>x.tanggal>=t0);
    $('j_tugas').innerHTML='<option value="">(tidak dihubungkan, isi daftar lagu sendiri)</option>'+op.map(x=>`<option value="${x.id}">${esc(fmtH(x.tanggal))}${x.jam?' · '+esc(x.jam):''}</option>`).join('');
    $('j_tugas').value=(j&&j.id_tugas)||(!id&&near?near.id:'');
    $('j_lq').value='';$('j_lhasil').innerHTML='';setRender();jadUi();if(!LG&&!LGERR)muatLagu()};
  jadUi=function(){_ju();$('j_tugw').style.display=$('j_jenis').value==='Latihan Koor'?'':'none';tugasUi()};
  API.jadwalSimpan=o=>{const k=o.jenis==='Latihan Koor',tid=k?$('j_tugas').value:'';o.id_tugas=tid;o.lagu=(o.jenis==='Tugas Koor'||(k&&!tid))?JSON.stringify(JSET):'';return _js(o)};
  window.setlistHtml=function(j){const t=tugasDari(j),s=setlistDari(j);let h='';
    if(t)h+=`<div class="lt">Untuk <b>Tugas Koor</b>: ${esc(fmtH(t.tanggal))}${t.jam?' · '+esc(t.jam):''}</div>`;
    if(j.jenis==='Tugas Koor'){const l=(D.jadwal||[]).filter(x=>x.jenis==='Latihan Koor'&&x.id_tugas===j.id).sort((a,b)=>a.tanggal.localeCompare(b.tanggal));
      if(l.length)h+=`<div class="lt">Latihan: ${l.map(x=>`<span class="lt-c">${esc(fmtH(x.tanggal))}${x.jam?' · '+esc(x.jam):''}</span>`).join('')}</div>`}
    if(s.length)h+=`<div class="sl2"><div class="sl2-t">Daftar lagu${t?' (mengikuti Tugas Koor)':''}</div><ol>${s.map((x,i)=>`<li><button type="button" class="lk" onclick="bukaSet('${j.id}',${i})"><span>${esc(x.j)}</span><small>${esc(x.k)}</small></button></li>`).join('')}</ol></div>`;
    return h};
  bukaSet=function(jid,i){const j=(D.jadwal||[]).find(x=>x.id===jid);if(j)bukaLagu(setlistDari(j),i)};

  /* ----- menu ----- */
  (()=>{const o=tab;tab=function(n){o(n);$('lagu').style.display=n==10?'block':'none';$('t10').classList.toggle('on',n==10);if(n==10){$('ptitle').textContent='Lagu Misa';renderLagu()}}})();
  (()=>{const o=start;start=function(){o();const b=$('t10');if(ME.role==='tamu'){b.style.display='none';API.laguTamuAktif().then(on=>{b.style.display=on?'':'none'}).catch(()=>{})}else b.style.display=''}})();
}
