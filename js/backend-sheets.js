/* Backend Google Sheets (Apps Script). Aktif jika config.js berisi BACKEND='sheets' dan SHEETS_URL. */
if(SHEETS){
  let TOK=null,RS=null;try{TOK=localStorage.getItem('umat_token')}catch(e){}
  const simpanTok=t=>{TOK=t;try{t?localStorage.setItem('umat_token',t):localStorage.removeItem('umat_token')}catch(e){}};
  const gs=async(action,data)=>{let r,j;
    try{r=await fetch(SHEETS_URL,{method:'POST',body:JSON.stringify({action:action,token:TOK,data:data})})}
    catch(e){throw new Error('Tidak bisa terhubung ke Google Sheets. Periksa koneksi internet dan SHEETS_URL di config.js.')}
    try{j=await r.json()}catch(e){throw new Error('Balasan server tidak valid. Pastikan Web App di-deploy dengan akses "Siapa saja" dan SHEETS_URL benar.')}
    if(!j.ok){const e=new Error(j.error||'Gagal');e.code=j.code;throw e}return j.data};
  const aman=async(a)=>{try{return await gs(a)}catch(e){return[]}};
  Object.assign(API,{
    async getData(){const d=await gs(ME.role==='tamu'?'dataTamu':'getData');d.anggota.forEach(a=>{if(!a['Status Anggota'])a['Status Anggota']='Aktif'});return d},
    simpanKeluarga:o=>gs('simpanKeluarga',o),simpanAnggota:o=>gs('simpanAnggota',o),hapusAnggota:id=>gs('hapusAnggota',id),hapusKeluarga:id=>gs('hapusKeluarga',id),
    gantiPassword:(lama,baru)=>gs('gantiSandi',{lama:lama,baru:baru}),daftarUser:()=>gs('daftarUser'),simpanUser:o=>gs('simpanUser',o),
    tamuAktif:async()=>!!(await gs('tamuAktif')),aturTamu:v=>gs('aturTamu',!!v),
    jadwalList:()=>aman('jadwalList'),kunjList:()=>aman('kunjList'),riwayatList:()=>aman('riwayatList'),
    jadwalSimpan:o=>gs('jadwalSimpan',o),jadwalHapus:id=>gs('jadwalHapus',id),jadwalImpor:rows=>gs('jadwalImpor',rows),
    kunjSimpan:o=>gs('kunjSimpan',o),kunjHapus:id=>gs('kunjHapus',id),rapikan:ops=>gs('rapikan',ops),
    laguList:()=>gs('laguList'),laguFile:id=>gs('laguFile',id),laguSegarkan:()=>gs('laguSegarkan'),laguTamuAktif:async()=>!!(await gs('laguTamuAktif')),aturLaguTamu:v=>gs('aturLaguTamu',!!v),
    _kelUpd:o=>gs('kelUpd',o),_kelIns:l=>gs('kelIns',l),_angIns:l=>gs('angIns',l)});
  loginErr=e=>e.message;
  call=function(fn,args,ok){API[fn](...args).then(ok).catch(e=>{msg(e.message);if(e.code==='SESI')keluar()})};
  masuk=async function(r){simpanTok(r.token);ME=r.user;$('login').style.display='none';start()};
  doLogin=async function(){$('l_err').textContent='';try{await masuk(await gs('login',{email:$('l_u').value.trim(),password:$('l_p').value}))}catch(e){$('l_err').textContent=loginErr(e)}};
  doDaftar=async function(){$('l_err').textContent='';try{await gs('daftar',{email:$('l_u').value.trim(),password:$('l_p').value});msg('Pendaftaran berhasil. Tunggu admin menyetujui akun Anda.')}catch(e){$('l_err').textContent=e.message}};
  doTamu=async function(){$('l_err').textContent='';try{if(!await API.tamuAktif())throw new Error('Akses tamu sedang dinonaktifkan oleh admin');simpanTok(null);ME={email:'tamu',role:'tamu',idKel:''};$('login').style.display='none';start()}catch(e){$('l_err').textContent=e.message}};
  logout=async function(){try{await gs('logout')}catch(e){}simpanTok(null);keluar()};
  lupa=async function(){const e=$('l_u').value.trim();if(!e){$('l_err').textContent='Isi email Anda dulu, lalu klik Lupa kata sandi.';return}
    try{await gs('lupa',{email:e});$('l_err').textContent='';msg('Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk dan folder spam.')}catch(x){$('l_err').textContent=x.message}};
  simpanReset=async function(){const a=$('r_p1').value;if(a.length<6||a!==$('r_p2').value){$('r_err').textContent='Kata sandi minimal 6 karakter dan harus sama.';return}
    try{await gs('resetSandi',{email:RS.email,token:RS.token,password:a})}catch(x){$('r_err').textContent=x.message;return}
    $('dReset').close();history.replaceState(null,'',location.pathname);keluar();msg('Kata sandi diganti. Silakan masuk.')};
  batalReset=function(){$('dReset').close();history.replaceState(null,'',location.pathname);keluar()};
  pulihkan=async function(){const q=location.hash.match(/reset=([^&]+)&email=([^&]+)/);
    if(q){RS={token:decodeURIComponent(q[1]),email:decodeURIComponent(q[2])};$('login').style.display='none';$('dReset').showModal();return}
    if(!TOK)return;$('login').style.display='none';
    try{const r=await gs('cekSesi');await masuk({token:TOK,user:r.user})}catch(e){simpanTok(null);$('login').style.display='grid'}};
  window.addEventListener('hashchange',()=>{if(/reset=/.test(location.hash))pulihkan()});
}
