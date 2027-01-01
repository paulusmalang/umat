"""Uji Lagu Misa (hierarki, unduh), setlist, dan hubungan Latihan Koor-Tugas Koor.
Jalankan  node tests/mock-server.js  lalu  python3 tests/e2e-lagu.py"""
from playwright.sync_api import sync_playwright
import json,urllib.request,os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
def srv(path):
    r=urllib.request.Request('http://localhost:8787'+path,data=b'' if path=='/reset' else None,method='POST' if path=='/reset' else 'GET');return urllib.request.urlopen(r).read().decode()
def gs(a,d=None,t=None):
    r=urllib.request.Request('http://localhost:8787/exec',data=json.dumps({'action':a,'token':t,'data':d}).encode(),method='POST');return json.loads(urllib.request.urlopen(r).read())
srv('/reset');A=gs('login',{'email':'admin@contoh.id','password':'rahasia123'})['data']['token']
K=gs('simpanKeluarga',{'Kepala Keluarga':'K1'},A)['data'];gs('daftar',{'email':'umat@x.id','password':'abc123'});gs('simpanUser',{'id':'umat@x.id','status':'aktif','role':'umat','idKel':K},A)
CFG="const BACKEND='sheets';const SHEETS_URL='http://localhost:8787/exec';const SUPABASE_URL='https://x.supabase.co';const SUPABASE_ANON_KEY='x';"
def page(b):
    pg=b.new_context(viewport={'width':1360,'height':900}).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script("window.__dl=[];HTMLAnchorElement.prototype.click=function(){window.__dl.push(this.download+' <- '+(this.getAttribute('href')||'').slice(0,5))}")
    pg.route("**/*",lambda r:r.abort() if r.request.url.startswith("http") and 'localhost:8787' not in r.request.url else r.continue_())
    pg.route("**/config.js",lambda r:r.fulfill(body=CFG,content_type='text/javascript'))
    pg.goto("file://"+ROOT+"/index.html");pg.wait_for_timeout(300);return pg,errs
def login(pg,e,p):pg.fill('#l_u',e);pg.fill('#l_p',p);pg.click('#l_go');pg.wait_for_timeout(900)
def sl(pg):return pg.evaluate("[...document.querySelectorAll('.sl2 .lk span')].map(s=>s.textContent)")
with sync_playwright() as p:
    b=p.chromium.launch();pg,errs=page(b);login(pg,'admin@contoh.id','rahasia123')
    pg.click('#t10');pg.wait_for_timeout(900)
    print('1 hierarki:',pg.evaluate("[...document.querySelectorAll('#lagu .lg-h,#lagu .lg-s,#lagu .lc b')].map(e=>(e.classList.contains('lg-h')?'## ':e.classList.contains('lg-s')?'   # ':'      - ')+e.firstChild.textContent)"))
    print('2 ukuran judul folder:',pg.evaluate("getComputedStyle(document.querySelector('.lg-h')).fontSize"),'| subfolder:',pg.evaluate("getComputedStyle(document.querySelector('.lg-s')).fontSize"))
    pg.click('#lagu .chipb:has-text("Lagu Misa")');pg.wait_for_timeout(200)
    print('3 chip subfolder:',pg.evaluate("[...document.querySelectorAll('#lagu .subc .chipb')].map(c=>c.textContent.replace(/\\s+/g,' ').trim())"))
    pg.click('#lagu .subc .chipb:has-text("Komuni ›  Arsip")' if False else '#lagu .subc .chipb:has-text("Anak-anak")');pg.wait_for_timeout(200);print('   pilih Anak-anak:',pg.evaluate("[...document.querySelectorAll('#lagu .lc b')].map(b=>b.textContent)"))
    pg.click('#lagu .subc .chipb[data-all]');pg.fill('#lq','kyrie');pg.wait_for_timeout(200);print('4 cari kyrie:',pg.evaluate("[...document.querySelectorAll('#lagu .lc b')].map(b=>b.textContent)"),'| fokus:',pg.evaluate("document.activeElement.id"));pg.fill('#lq','')
    pg.click('#lagu .lcw:has-text("Roti Hidup") .lc-dl');pg.wait_for_timeout(900);print('5 unduh dari kartu:',pg.evaluate("window.__dl"))
    pg.click('#lagu .lcw:has-text("Mari Bersukacita") .lc');pg.wait_for_timeout(900);print('6 baca:',pg.evaluate("[rd_t.textContent,rd_k.textContent,!!document.querySelector('#rd_b img')]"))
    pg.evaluate("window.__dl=[]");pg.click('#rd button[aria-label=Unduh]');pg.wait_for_timeout(900);print('   unduh dari pembaca:',pg.evaluate("window.__dl"));pg.keyboard.press('Escape')
    # Tugas Koor + setlist
    pg.evaluate("tab(7);JK='Tugas Koor';renderJad();formJad()");pg.fill('#j_tgl','2027-01-17');pg.fill('#j_jam','Misa 17.00');pg.fill('#j_pet','Koor Santo Paulus')
    for q in ('kyrie','hari','roti'):pg.fill('#j_lq',q);pg.wait_for_timeout(500);pg.click('#j_lhasil button:first-child')
    print('7 label pilihan memuat hierarki:',pg.evaluate("[...document.querySelectorAll('#j_lset small')].map(s=>s.textContent)"))
    pg.evaluate("setGeser(0,1)");pg.evaluate("setHapus(2)");pg.evaluate("simpanJad()");pg.wait_for_timeout(1200)
    print('8 Tugas Koor tersimpan:',[x['j'] for x in json.loads(gs('jadwalList',None,A)['data'][0]['lagu'])],'| id_tugas kosong:',gs('jadwalList',None,A)['data'][0]['id_tugas']=='')
    # Latihan Koor dihubungkan
    pg.evaluate("tab(7);JK='Latihan Koor';renderJad();formJad()")
    print('9 form Latihan Koor: pilihan Tugas Koor:',pg.evaluate("[...j_tugas.options].map(o=>o.text)"),'| terpilih otomatis:',pg.evaluate("j_tugas.selectedOptions[0].text"))
    print('   editor lagu sendiri tersembunyi:',pg.evaluate("j_laguw.style.display==='none'"),'| pratinjau mengikuti:',pg.evaluate("[...document.querySelectorAll('#j_tugi li')].map(l=>l.firstChild.textContent)"))
    pg.fill('#j_tgl','2027-01-14');pg.fill('#j_jam','19.30');pg.fill('#j_pet','Ibu Rina');pg.evaluate("simpanJad()");pg.wait_for_timeout(1200)
    lat=[j for j in gs('jadwalList',None,A)['data'] if j['jenis']=='Latihan Koor'][0];tug=[j for j in gs('jadwalList',None,A)['data'] if j['jenis']=='Tugas Koor'][0]
    print('10 tersimpan: id_tugas cocok:',lat['id_tugas']==tug['id'],'| lagu sendiri kosong:',lat['lagu']=='')
    print('    kartu Latihan:',pg.evaluate("[document.querySelector('.lt').textContent,document.querySelector('.sl2-t').textContent]"),sl(pg))
    pg.evaluate("JK='Tugas Koor';renderJad()");print('    kartu Tugas Koor:',pg.evaluate("document.querySelector('.lt').textContent"),sl(pg))
    # ubah setlist Tugas -> Latihan ikut
    pg.evaluate("formJad(D.jadwal.find(j=>j.jenis==='Tugas Koor').id)");pg.fill('#j_lq','lama');pg.wait_for_timeout(500);pg.click('#j_lhasil button:first-child');pg.evaluate("simpanJad()");pg.wait_for_timeout(1200)
    pg.evaluate("JK='Latihan Koor';renderJad()");print('11 setelah Tugas Koor ditambah 1 lagu, Latihan ikut:',sl(pg))
    pg.click('.sl2 .lk >> nth=0');pg.wait_for_timeout(900);print('    buka dari Latihan:',pg.evaluate("[rd_t.textContent,rd_k.textContent]"));pg.evaluate("tutupRd()")
    pg.evaluate("formJad(D.jadwal.find(j=>j.jenis==='Latihan Koor').id)");pg.evaluate("j_tugas.value='';tugasUi()");print('12 lepas hubungan -> editor sendiri muncul:',pg.evaluate("j_laguw.style.display!=='none'"));pg.evaluate("dJad.close()")
    # hapus Tugas Koor -> hubungan putus
    tid=tug['id'];pg.evaluate("hapusJad=function(id){call('jadwalHapus',[id],()=>{load()})};hapusJad('%s')"%tid);pg.wait_for_timeout(1200)
    lat=[j for j in gs('jadwalList',None,A)['data'] if j['jenis']=='Latihan Koor'][0];print('13 Tugas Koor dihapus -> id_tugas di Latihan:',repr(lat['id_tugas']))
    # umat & tamu
    pu,e2=page(b);login(pu,'umat@x.id','abc123');print('14 umat bisa buka lagu:',pu.evaluate("tab(10),1"),pu.wait_for_timeout(900) or pu.evaluate("document.querySelectorAll('#lagu .lc').length"),'lagu')
    pt,e3=page(b);pt.click('#btnTamu');pt.wait_for_timeout(1200);print('15 tamu (mati): menu',pt.evaluate("getComputedStyle(t10).display!=='none'"))
    print('error JS:',errs+e2+e3);b.close()
