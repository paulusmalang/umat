"""Uji menyeluruh (Playwright): jalankan dulu  node tests/mock-server.js  lalu  python3 tests/e2e-sheets.py"""
from playwright.sync_api import sync_playwright
import json,urllib.request,re,os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
def srv(path,data=None):
    r=urllib.request.Request('http://localhost:8787'+path,data=(json.dumps(data).encode() if data is not None else (b'' if path=='/reset' else None)),method='POST' if (data is not None or path=='/reset') else 'GET')
    return urllib.request.urlopen(r).read().decode()
srv('/reset');srv('/seed-user',{'email':'migrasi@x.id','role':'umat','status':'aktif'})
CFG="const BACKEND='sheets';const SHEETS_URL='http://localhost:8787/exec';const SUPABASE_URL='https://x.supabase.co';const SUPABASE_ANON_KEY='x';"
def page(b):
    ctx=b.new_context(viewport={'width':1360,'height':900});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route("**/*",lambda r:r.abort() if r.request.url.startswith("http") and 'localhost:8787' not in r.request.url else r.continue_())
    pg.route("**/config.js",lambda r:r.fulfill(body=CFG,content_type='text/javascript'))
    pg.goto("file://"+ROOT+"/index.html");pg.wait_for_timeout(300);return pg,errs
def login(pg,e,p):
    pg.fill('#l_u',e);pg.fill('#l_p',p);pg.click('#l_go');pg.wait_for_timeout(900)
with sync_playwright() as p:
    b=p.chromium.launch();pg,errs=page(b)
    print('1 pesan awal:',repr(pg.evaluate("l_err.textContent")))
    login(pg,'admin@contoh.id','salah');print('2 sandi salah:',pg.evaluate("l_err.textContent"))
    login(pg,'admin@contoh.id','rahasia123');print('3 admin masuk:',pg.evaluate("[ME.role,getComputedStyle(login).display,ptitle.textContent]"))
    pg.evaluate("tab(2);formKel()");pg.fill('#k_kepala','Budi Santoso');pg.fill('#k_kk','3573012345');pg.fill('#k_alamat','Jl. Mawar 1');pg.fill('#k_tel','081234');pg.evaluate("saveKel()");pg.wait_for_timeout(900)
    pg.evaluate("formAng()");pg.fill('#a_nama','Budi Santoso');pg.fill('#a_lahir','1975-03-02');pg.evaluate("saveAng()");pg.wait_for_timeout(900)
    print('4 data tersimpan:',pg.evaluate("[D.keluarga.length,D.anggota.length,D.anggota[0]['Hubungan'],D.anggota[0]['Status Anggota']]"))
    r=pg.evaluate("API.imporData([{'No KK':'111','Kepala Keluarga':'Ani Wijaya','Alamat':'Jl 2','Nama':'Ani Wijaya','Hubungan':'Kepala Keluarga','Jenis Kelamin':'P','Tgl Lahir':'1980-01-01','Pendidikan':'s1'},{'No KK':'111','Kepala Keluarga':'Ani Wijaya','Nama':'Anak Ani','Hubungan':'Anak','Tgl Lahir':'2010-02-02'}])")
    pg.evaluate("load()");pg.wait_for_timeout(900)
    print('5 impor:',r['kelBaru'],'keluarga',r['angBaru'],'anggota; total sekarang',pg.evaluate("[D.keluarga.length,D.anggota.length]"))
    pg.reload();pg.wait_for_timeout(1200);print('6 setelah muat ulang:',pg.evaluate("[ME&&ME.role,getComputedStyle(login).display]"))
    pu,e2=page(b);pu.click('#m2');pu.fill('#l_u','umat@x.id');pu.fill('#l_p','abc123');pu.click('#l_go');pu.wait_for_timeout(900);print('7 daftar umat:',pu.evaluate("document.getElementById('msg').textContent"))
    pu.click('#m1');login(pu,'umat@x.id','abc123');print('  login saat menunggu:',pu.evaluate("l_err.textContent"))
    pg.evaluate("tab(3)");pg.wait_for_timeout(900);print('8 akun (admin):',pg.evaluate("[...document.querySelectorAll('.uc')].map(u=>u.textContent.replace(/\\s+/g,' ').trim())"))
    kid=pg.evaluate("D.keluarga.find(k=>k['Kepala Keluarga']==='Budi Santoso').ID")
    pg.evaluate("formUser('umat@x.id')");pg.select_option('#u_kel',kid);pg.evaluate("saveUser()");pg.wait_for_timeout(900)
    login(pu,'umat@x.id','abc123');print('9 umat masuk:',pu.evaluate("[ME.role,D.keluarga.length,D.anggota.length,[...document.querySelectorAll('.side .tab')].filter(e=>e.offsetParent).map(e=>e.textContent)]"))
    pu.evaluate("formKel('%s')"%kid);pu.fill('#k_tel','089999');pu.evaluate("saveKel()");pu.wait_for_timeout(900);print('  umat ubah telepon:',pu.evaluate("D.keluarga[0].Telepon"))
    pt,e3=page(b);pt.click('#btnTamu');pt.wait_for_timeout(1200)
    print('10 tamu:',pt.evaluate("[ME.role,D.anggota.length,'No KK: '+(D.keluarga.map(k=>k['No KK']).join('')||'(kosong)'),'Tgl lahir: '+(D.anggota.map(a=>a['Tgl Lahir']).join('')||'(kosong)'),'usia '+D.anggota.map(a=>a._usia).join(','),[...document.querySelectorAll('.side .tab')].filter(e=>e.offsetParent).map(e=>e.textContent)]"))
    pr,e4=page(b);pr.fill('#l_u','umat@x.id');pr.click('text=Lupa kata sandi?');pr.wait_for_timeout(900)
    mail=json.loads(srv('/outbox'))[-1];hp=re.search(r'#(reset=\S+)',mail['body']).group(1);print('11 email reset ke',mail['to'])
    pr.goto("file://"+ROOT+"/index.html#"+hp);pr.wait_for_timeout(900);print('  dialog reset terbuka:',pr.evaluate("dReset.open"))
    pr.fill('#r_p1','sandibaru1');pr.fill('#r_p2','sandibaru1');pr.evaluate("simpanReset()");pr.wait_for_timeout(900)
    pr.goto("file://"+ROOT+"/index.html");pr.wait_for_timeout(500);login(pr,'umat@x.id','sandibaru1');print('  login sandi baru:',pr.evaluate("ME&&ME.role"))
    pm,e5=page(b);login(pm,'migrasi@x.id','apapun');print('12 akun hasil migrasi:',pm.evaluate("l_err.textContent"))
    pg.evaluate("tab(9)");pg.wait_for_timeout(900);print('13 riwayat admin:',pg.evaluate("[document.querySelectorAll('#riw .rw').length,[...document.querySelectorAll('#riw .rw-t')].slice(0,2).map(x=>x.textContent.replace(/\\s+/g,' ').trim())]"))
    print('error JS:',errs+e2+e3+e4+e5);b.close()
