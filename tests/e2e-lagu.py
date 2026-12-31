"""Uji Lagu Misa + setlist: jalankan  node tests/mock-server.js  lalu  python3 tests/e2e-lagu.py"""
from playwright.sync_api import sync_playwright
import json,urllib.request,os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
def srv(path,data=None):
    r=urllib.request.Request('http://localhost:8787'+path,data=(json.dumps(data).encode() if data is not None else (b'' if path=='/reset' else None)),method='POST' if (data is not None or path=='/reset') else 'GET')
    return urllib.request.urlopen(r).read().decode()
def gs(a,d=None,t=None):
    r=urllib.request.Request('http://localhost:8787/exec',data=json.dumps({'action':a,'token':t,'data':d}).encode(),method='POST');return json.loads(urllib.request.urlopen(r).read())
srv('/reset');A=gs('login',{'email':'admin@contoh.id','password':'rahasia123'})['data']['token']
K=gs('simpanKeluarga',{'Kepala Keluarga':'K1'},A)['data'];gs('daftar',{'email':'umat@x.id','password':'abc123'});gs('simpanUser',{'id':'umat@x.id','status':'aktif','role':'umat','idKel':K},A)
CFG="const BACKEND='sheets';const SHEETS_URL='http://localhost:8787/exec';const SUPABASE_URL='https://x.supabase.co';const SUPABASE_ANON_KEY='x';"
def page(b):
    pg=b.new_context(viewport={'width':1360,'height':900}).new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route("**/*",lambda r:r.abort() if r.request.url.startswith("http") and 'localhost:8787' not in r.request.url else r.continue_())
    pg.route("**/config.js",lambda r:r.fulfill(body=CFG,content_type='text/javascript'))
    pg.goto("file://"+ROOT+"/index.html");pg.wait_for_timeout(300);return pg,errs
def login(pg,e,p):pg.fill('#l_u',e);pg.fill('#l_p',p);pg.click('#l_go');pg.wait_for_timeout(900)
with sync_playwright() as p:
    b=p.chromium.launch();pg,errs=page(b);login(pg,'admin@contoh.id','rahasia123')
    pg.click('#t10');pg.wait_for_timeout(900)
    print('1 halaman:',pg.evaluate("[ptitle.textContent,document.querySelector('#lagu .jh p').textContent,[...document.querySelectorAll('#lagu .chipb')].map(c=>c.textContent.replace(/\\s+/g,' ').trim()),[...document.querySelectorAll('#lagu .lc b')].map(b=>b.textContent)]"))
    pg.fill('#lq','kyrie');pg.wait_for_timeout(200);print('2 cari kyrie:',pg.evaluate("[...document.querySelectorAll('#lagu .lc b')].map(b=>b.textContent)"),'| fokus tetap:',pg.evaluate("document.activeElement.id"))
    pg.fill('#lq','');pg.click('#lagu .chipb:has-text("Pembukaan")');pg.wait_for_timeout(200);print('3 filter bagian:',pg.evaluate("[...document.querySelectorAll('#lagu .lc b')].map(b=>b.textContent)"))
    pg.click('#lagu .lc.img');pg.wait_for_timeout(900);print('4 baca gambar:',pg.evaluate("[rd.hidden,rd_t.textContent,rd_k.textContent,!!document.querySelector('#rd_b img.rd-img'),rd_p.disabled,rd_n.disabled]"))
    pg.click('#rd_n');pg.wait_for_timeout(900);print('5 lagu berikut (PDF, pdf.js tak termuat -> cadangan):',pg.evaluate("[rd_t.textContent,rd_k.textContent,!!document.querySelector('#rd_b iframe'),!!document.querySelector('#rd_b .rd-new')]"))
    pg.evaluate("rdZoom(.5)");pg.keyboard.press('ArrowLeft');pg.wait_for_timeout(700);print('6 kiri + zoom gambar:',pg.evaluate("[rd_k.textContent,document.querySelector('#rd_b img').style.width]"))
    pg.keyboard.press('Escape');print('7 tutup:',pg.evaluate("rd.hidden"))
    # setlist
    pg.evaluate("tab(7);JK='Tugas Koor';renderJad();formJad()");pg.fill('#j_tgl','2027-01-17');pg.fill('#j_jam','Misa 17.00');pg.fill('#j_pet','Koor Santo Paulus')
    print('8 editor setlist tampil untuk Tugas Koor:',pg.evaluate("j_laguw.style.display!=='none'"),'| untuk Doa:',pg.evaluate("(j_jenis.value='Doa Lingkungan',jadUi(),j_laguw.style.display!=='none')"));pg.evaluate("j_jenis.value='Tugas Koor';jadUi()")
    for q,ex in(('kyrie','Kyrie Jawa'),('hari','Hari Ini'),('roti','Roti Hidup')):
        pg.fill('#j_lq',q);pg.wait_for_timeout(500);pg.click('#j_lhasil button:first-child')
    pg.evaluate("setGeser(0,1)");print('9 urutan setelah geser:',pg.evaluate("[...document.querySelectorAll('#j_lset li span:first-child')].map(s=>s.firstChild.textContent)"))
    pg.evaluate("setHapus(2)");pg.evaluate("simpanJad()");pg.wait_for_timeout(1200)
    print('10 tersimpan di Sheet:',[x['j'] for x in json.loads(gs('jadwalList',None,A)['data'][0]['lagu'])])
    print('   kartu jadwal:',pg.evaluate("[...document.querySelectorAll('.sl2 .lk span')].map(s=>s.textContent)"))
    pg.click('.sl2 .lk >> nth=1');pg.wait_for_timeout(900);print('11 buka dari setlist:',pg.evaluate("[rd.hidden,rd_t.textContent,rd_k.textContent]"))
    print('   di akhir daftar, tombol berikut nonaktif:',pg.evaluate("rd_n.disabled"));pg.click('#rd_p');pg.wait_for_timeout(900);print('   mundur ke:',pg.evaluate("[rd_t.textContent,rd_k.textContent]"));pg.evaluate("tutupRd()")
    # edit ulang: setlist termuat kembali
    pg.evaluate("formJad(D.jadwal[0].id)");print('12 buka ulang untuk ubah:',pg.evaluate("[...document.querySelectorAll('#j_lset li span:first-child')].map(s=>s.firstChild.textContent)"));pg.evaluate("dJad.close()")
    # umat & tamu
    pu,e2=page(b);login(pu,'umat@x.id','abc123');print('13 umat: menu',pu.evaluate("getComputedStyle(t10).display!=='none'"),'| tombol Segarkan/ubah jadwal:',pu.evaluate("tab(10),document.querySelectorAll('#lagu .jh button').length"),pu.evaluate("tab(7),document.querySelectorAll('#jad .ja button').length"),'| setlist terlihat:',pu.evaluate("JK='Tugas Koor';renderJad();document.querySelectorAll('.sl2 .lk').length"));pu.evaluate("bukaSet(D.jadwal.find(j=>j.lagu).id,0)");pu.wait_for_timeout(900);print('   umat membuka lagu dari setlist:',pu.evaluate("[rd.hidden,rd_t.textContent]"))
    pt,e3=page(b);pt.click('#btnTamu');pt.wait_for_timeout(1200);print('14 tamu (lagu dimatikan): menu',pt.evaluate("getComputedStyle(t10).display!=='none'"))
    pg.evaluate("tab(3)");pg.wait_for_timeout(900);pg.click('.sw-card:has-text("Lagu Misa") .sw');pg.wait_for_timeout(900);print('15 admin nyalakan di tab Akun -> server:',gs('laguTamuAktif')['data'])
    pt.reload();pt.wait_for_timeout(500);pt.click('#btnTamu');pt.wait_for_timeout(1500);print('   tamu sekarang: menu',pt.evaluate("getComputedStyle(t10).display!=='none'"),'| bisa buka:',(pt.evaluate("tab(10)"),pt.wait_for_timeout(1200),pt.evaluate("document.querySelectorAll('#lagu .lc').length")),'lagu')
    print('error JS:',errs+e2+e3);b.close()
