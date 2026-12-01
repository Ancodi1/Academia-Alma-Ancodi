// Firefox del anfitrión, perfil temporal y proxy cerrado para todos los destinos externos.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir = await mkdtemp('/tmp/academia-firefox-');
const driver = spawn('/tmp/academia-browser-deps/geckodriver',['--host','127.0.0.1','--port','4445'],{env:{...process.env,TMPDIR:dir,HOME:dir},stdio:'ignore'});
const api = 'http://127.0.0.1:4445';
async function wd(method,path,body) { const r=await fetch(api+path,{method,headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}); const x=await r.json(); if(!r.ok) throw new Error(JSON.stringify(x)); return x.value; }
let session;
try {
  for (let i=0;i<60;i++) { try {await wd('GET','/status');break;} catch { await new Promise(r=>setTimeout(r,250)); } }
  const caps = await wd('POST','/session',{capabilities:{alwaysMatch:{browserName:'firefox','moz:firefoxOptions':{args:['-headless'],prefs:{'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':9,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':9,'network.proxy.no_proxies_on':`127.0.0.1,localhost,${process.env.TEST_HOST}`,'network.proxy.allow_hijacking_localhost':false}}}}});
  session=caps.sessionId; const base=`/session/${session}`;
  const go=async p=>wd('POST',base+'/url',{url:`http://${process.env.TEST_HOST}${p}`});
  const js=async script=>wd('POST',base+'/execute/sync',{script,args:[]});
  const shot=async name=>{const data=await wd('GET',base+'/screenshot'); await writeFile(`/tmp/academia-${name}.png`,Buffer.from(data,'base64'));};
  const sizes = [['movil', 390, 844], ['tablet', 768, 1024], ['escritorio', 1280, 850]];
  const measured = new Set();
  for (const role of ['admin','teacher','student','family']) {
    await wd('DELETE',base+'/cookie');
    await wd('POST',base+'/window/rect',{width:1280,height:850});
    await go('/login.php');
    await js(`document.querySelector('[name=username]').value='${role}'; document.querySelector('[name=password]').value='temporary-test-only'; document.querySelector('form').requestSubmit();`);
    for (let i=0; i<40 && (await wd('GET',base+'/url')).includes('login.php'); i++) await new Promise(r=>setTimeout(r,100));
    assert.match(await wd('GET',base+'/url'),role==='admin'||role==='teacher'?/index\.php/:/portal\.php/);
    const internal = role==='admin'||role==='teacher';
    const pages = internal ? ['/index.php','/nuevoAlumno.php','/editorAlumnos.php','/editorAsignaturas.php','/matriculas.php?idAlumno=1','/nuevoHorario.php','/nuevoAsistencia.php','/pagos.php','/tareas.php','/calendarioClases.php'] : ['/portal.php'];
    for (const [size,width,height] of sizes) {
      await wd('POST',base+'/window/rect',{width,height});
      for (const theme of ['light','dark']) {
        await js(`localStorage.setItem('theme', '${theme}')`);
        for (const path of pages) {
          await go(path);
          if (size === 'movil') {
            await js(`const frame=document.createElement('iframe'); frame.id='responsive-test-frame'; frame.style.cssText='position:fixed;z-index:99999;top:0;left:0;width:390px;height:844px;border:0;background:white'; frame.src=${JSON.stringify(path)}; document.body.appendChild(frame);`);
            for (let i=0; i<50; i++) {
              const ready=await js(`const d=document.querySelector('#responsive-test-frame').contentDocument; return d && d.readyState==='complete' && d.location.pathname+d.location.search===${JSON.stringify(path)};`);
              if (ready) break;
              await new Promise(r=>setTimeout(r,100));
            }
          }
          await new Promise(r=>setTimeout(r,350));
          const layout = await js(`const d=${size === 'movil' ? "document.querySelector('#responsive-test-frame').contentDocument" : 'document'}; return {width:d.documentElement.clientWidth, scroll:d.documentElement.scrollWidth, dark:d.body.classList.contains('dark'), menu:!!d.querySelector('#menu'), content:!!d.querySelector('#contenido')}`);
          measured.add(`${size}:${layout.width}`);
          assert.equal(layout.dark, theme==='dark', `${role} ${size} ${path}: tema`);
          assert.ok(layout.menu && layout.content, `${role} ${size} ${path}: estructura`);
          assert.ok(layout.scroll <= layout.width + 1, `${role} ${size} ${theme} ${path}: desbordamiento ${JSON.stringify(layout)}`);
          // Contraste de texto en controles representativos; fondos transparentes se componen con sus ancestros.
          const ratios = await js(`
            const parse = s => { const m=s.match(/[0-9.]+/g); return m ? [Number(m[0]),Number(m[1]),Number(m[2]),m[3]===undefined?1:Number(m[3])] : [255,255,255,0]; };
            const blend=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
            const background=e=>{let layers=[]; for(let n=e;n;n=n.parentElement) layers.push(parse(getComputedStyle(n).backgroundColor)); return layers.reverse().reduce((b,a)=>blend(a,b),[255,255,255,1]);};
            const lum=c=>{let x=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*x[0]+.7152*x[1]+.0722*x[2]};
            const ratio=e=>{let a=lum(parse(getComputedStyle(e).color)),b=lum(background(e));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
            const d=${size === 'movil' ? "document.querySelector('#responsive-test-frame').contentDocument" : 'document'};
            return [...d.querySelectorAll('#menu a, #menu form button, #contenido button, #contenido input:not([type=hidden]), #contenido select, #contenido textarea, #contenido td, .login-form button')].filter(e=>e.getClientRects().length).map(e=>({selector:e.outerHTML.slice(0,120),ratio:ratio(e)}));
          `);
          for (const item of ratios) assert.ok(item.ratio >= 4.5, `${role} ${size} ${theme} ${path}: contraste ${JSON.stringify(item)}`);
        }
        await shot(`${role}-${size}-${theme}`);
      }
    }
    await js('localStorage.clear();');
  }
  console.log('Firefox: cuatro roles, tres tamaños y ambos temas; anchuras medidas: ' + [...measured].join(', '));
} finally { if(session) await wd('DELETE',`/session/${session}`).catch(()=>{}); driver.kill(); await rm(dir,{recursive:true,force:true}); }
