/* Dijalankan terakhir: pasang service worker (PWA) lalu pulihkan sesi login. */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(SHEETS?!/^https?:\/\/[^ ]+$/.test(typeof SHEETS_URL==='undefined'?'':SHEETS_URL)||/ISI-/.test(SHEETS_URL):/ISI-PROJECT-ID|ISI-ANON/.test(SUPABASE_URL+SUPABASE_ANON_KEY))$('l_err').textContent=SHEETS?'config.js belum diisi dengan alamat Web App Apps Script (SHEETS_URL).':'config.js belum diisi dengan URL dan kunci Supabase Anda.';
pulihkan();
