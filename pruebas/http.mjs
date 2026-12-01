import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';

const host = process.env.TEST_HOST || 'web';
function request(path, { cookie, data, secure = false, method = data ? 'POST' : 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const lib = secure ? https : http;
    const req = lib.request({ hostname: host, port: secure ? 443 : 80, path, method, rejectUnauthorized: false, headers: { ...(cookie ? { Cookie: cookie } : {}), ...headers } }, res => {
      const chunks = []; res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
}
const cookieOf = r => (r.headers['set-cookie'] || []).find(v => v.startsWith('PHPSESSID='))?.split(';')[0];
const tokenOf = body => { const m = body.match(/name="csrf_token" value="([a-f0-9]+)"/); assert.ok(m, 'token CSRF presente'); return m[1]; };
const post = o => new URLSearchParams(o).toString();
async function login(role, secure = false) {
  let r = await request('/login.php', {secure}); const old = cookieOf(r); assert.ok(old);
  assert.match(r.headers['set-cookie'][0], /HttpOnly/i); assert.match(r.headers['set-cookie'][0], /SameSite=Lax/i);
  r = await request('/login.php', {cookie: old, secure, data:post({username:role,password:'temporary-test-only',csrf_token:tokenOf(r.body)}),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
  assert.equal(r.status, 302, `${role} login`); const cookie = cookieOf(r); assert.ok(cookie && cookie !== old, 'regeneración de sesión'); return cookie;
}
assert.equal((await request('/api.php?recurso=alumnos')).status, 401);
assert.equal((await request('/login.php',{data:post({username:'admin',password:'x'}),headers:{'Content-Type':'application/x-www-form-urlencoded'}})).status, 403);
for (const p of ['/almamater.sql','/models/session.php','/uploads/.htaccess','/config.example.php','/.git/config']) assert.ok([403,404].includes((await request(p)).status), `privado ${p}`);
const tls = await request('/login.php',{secure:true}); assert.match(tls.headers['set-cookie'][0], /; secure/i, 'HTTPS cookie Secure');
for (const role of ['admin','teacher','student','family']) {
  const c = await login(role, true);
  const r = await request(role === 'admin' || role === 'teacher' ? '/index.php' : '/portal.php', {cookie:c,secure:true});
  assert.equal(r.status,200, `HTTPS ${role}`);
}
const admin = await login('admin');
const teacher = await login('teacher');
const student = await login('student');
const family = await login('family');
for (const c of [admin,teacher]) {
  assert.equal((await request('/api.php?recurso=alumnos',{cookie:c})).status,200);
  assert.equal((await request('/exportar.php?formato=csv',{cookie:c})).status,200);
  assert.equal((await request('/exportar.php?formato=xls',{cookie:c})).status,200);
}
for (const c of [student,family]) {
  assert.equal((await request('/api.php?recurso=alumnos',{cookie:c})).status,403);
  const r = await request('/portal.php?idAlumno=2',{cookie:c}); assert.equal(r.status,200); assert.match(r.body,/FICTICIO 01/); assert.doesNotMatch(r.body,/FICTICIO 02/);
  assert.equal((await request('/descargarArchivo.php?id=2',{cookie:c})).status,403);
  assert.equal((await request('/descargarArchivo.php?id=1',{cookie:c})).status,200);
  assert.equal((await request('/usuarios.php',{cookie:c})).status,302);
}
assert.equal((await request('/usuarios.php',{cookie:teacher})).status,302);
let page = await request('/editorAsignaturas.php',{cookie:admin}); assert.equal(page.status,200);
let r = await request('/controllers/accionesAsignatura.php',{cookie:admin,data:post({id:1,modificarAsignatura:1,nombre:'PRUEBA <script>alert(1)</script>',curso:'FICTICIO',csrf_token:tokenOf(page.body)}),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
assert.equal(r.status,302); assert.match(r.headers.location,/mensaje=modificado/);
page = await request('/editorAsignaturas.php?buscar=PRUEBA',{cookie:admin}); assert.ok(!page.body.includes('<script>alert(1)</script>')); assert.match(page.body,/&lt;script&gt;/);
r = await request('/controllers/accionesAsignatura.php',{cookie:admin,data:post({id:1,modificarAsignatura:1,nombre:'INVALIDO',curso:'FICTICIO'}),headers:{'Content-Type':'application/x-www-form-urlencoded'}}); assert.match(r.headers.location,/error=csrf/);
const docPage = await request('/archivosAlumno.php?id=1',{cookie:admin});
const boundary = 'academia-test-boundary';
const upload = `--${boundary}\r\nContent-Disposition: form-data; name="csrf_token"\r\n\r\n${tokenOf(docPage.body)}\r\n--${boundary}\r\nContent-Disposition: form-data; name="idAlumno"\r\n\r\n1\r\n--${boundary}\r\nContent-Disposition: form-data; name="archivoAlumno"; filename="test.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4\n%%EOF\r\n--${boundary}--\r\n`;
r = await request('/controllers/accionesArchivo.php',{cookie:admin,data:upload,headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`}}); assert.match(r.headers.location,/mensaje=subido/);
// Operaciones académicas sobre datos temporales; cada resultado se comprueba por HTTP.
const csrf = tokenOf(docPage.body);
async function action(path, fields, expected) {
  const response = await request(path,{cookie:admin,data:post({...fields,csrf_token:csrf}),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
  assert.equal(response.status,302, `${path}: ${response.body.slice(0,500)}`); assert.match(response.headers.location,expected, path); return response;
}
await action('/controllers/nuevoAlumno.php',{nombreAlumno:'=FORMULA',apellidoAlumno:'PRUEBA FICTICIA',edadAlumno:'18',emailAlumno:'prueba@example.invalid',fechaAltaAlumno:'2026-01-01'},/altaAlumnoCorrecta/);
let alumnos = JSON.parse((await request('/api.php?recurso=alumnos',{cookie:admin})).body);
const alumno = alumnos.find(a => a.nombre === '=FORMULA'); assert.ok(alumno);
await action('/controllers/accionesMatricula.php',{idAlumno:alumno.id,'asignaturas[]':'1'},/mensaje=guardado/);
let matriculas = await request(`/matriculas.php?idAlumno=${alumno.id}`,{cookie:admin}); assert.match(matriculas.body,/value="1" checked/);
await action('/controllers/nuevoHorario.php',{idAsignatura:'1',diaSemana:'Viernes',horaInicio:'18:00',horaFin:'19:00',aula:'AULA TEST'},/altaHorarioCorrecto/);
let horarios = JSON.parse((await request('/api.php?recurso=horarios',{cookie:admin})).body); assert.ok(horarios.some(h=>h.aula==='AULA TEST'));
await action('/controllers/nuevoHorario.php',{idAsignatura:'1',diaSemana:'Viernes',horaInicio:'18:30',horaFin:'19:30',aula:'AULA TEST'},/error=solapamiento/);
await action('/controllers/nuevaAsistencia.php',{idAlumno:alumno.id,idAsignatura:'1',fechaAsistencia:'2026-02-01',estadoAsistencia:'Presente'},/altaAsistenciaCorrecta/);
let asistencia = await request('/exportar.php?tipo=asistencia&formato=csv',{cookie:admin}); assert.match(asistencia.body,/2026-02-01/); assert.match(asistencia.body,/Presente/);
await action('/controllers/realizarExamen.php',{idAlumno:alumno.id,idAsignatura:'1',fecha:'2026-02-02',nota:'8'},/mensaje=examen_creado/);
let examenes = await request(`/examenesRealizados.php?id=${alumno.id}`,{cookie:admin}); assert.match(examenes.body,/2026-02-02/);
await action('/controllers/realizarExamen.php',{idAlumno:alumno.id,idAsignatura:'1',fecha:'2026-02-03',nota:'11'},/error=nota/);
await action('/controllers/accionesTarea.php',{crearTarea:'1',idAsignatura:'1',titulo:'TAREA FICTICIA',descripcion:'prueba',fechaEntrega:'2026-03-01'},/mensaje=creada/);
let tareas = await request('/tareas.php',{cookie:admin}); assert.match(tareas.body,/TAREA FICTICIA/);
await action('/controllers/accionesPago.php',{crearPago:'1',idAlumno:alumno.id,concepto:'PAGO FICTICIO',importe:'12.50',fechaVencimiento:'2026-03-01',estado:'Pendiente'},/mensaje=creado/);
let pagos = JSON.parse((await request('/api.php?recurso=pagos',{cookie:admin})).body); assert.ok(pagos.some(p=>p.concepto==='PAGO FICTICIO' && Number(p.importe)===12.5));
const csv = await request('/exportar.php?formato=csv',{cookie:admin}); assert.match(csv.body,/'=FORMULA/); assert.match(csv.headers['content-type'],/text\/csv/);
const xls = await request('/exportar.php?formato=xls',{cookie:admin}); assert.match(xls.body,/&#039;=FORMULA/); assert.match(xls.headers['content-type'],/application\/vnd\.ms-excel/);
assert.equal((await request('/descargarArchivo.php?id=999999',{cookie:admin})).status,404);
const invalidUpload = upload.replace('filename="test.pdf"','filename="test.txt"');
r = await request('/controllers/accionesArchivo.php',{cookie:admin,data:invalidUpload,headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`}}); assert.match(r.headers.location,/error=tipo/);
const wrongMime = upload.replace('%PDF-1.4\n%%EOF','contenido ficticio');
r = await request('/controllers/accionesArchivo.php',{cookie:admin,data:wrongMime,headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`}}); assert.match(r.headers.location,/error=tipo/);
await action('/controllers/accionesArchivo.php',{idAlumno:'1',idArchivo:'999999',eliminarArchivo:'1'},/error=eliminar/);
await action('/controllers/accionesArchivo.php',{idAlumno:'2',idArchivo:'1',eliminarArchivo:'1'},/error=eliminar/);
assert.equal((await request('/descargarArchivo.php?id=1',{cookie:admin})).status,200);
await action('/controllers/accionesArchivo.php',{idAlumno:'1',idArchivo:'1',eliminarArchivo:'1'},/mensaje=eliminado/);
assert.equal((await request('/descargarArchivo.php?id=1',{cookie:admin})).status,404);
const logoutPage = await request('/index.php',{cookie:admin});
r = await request('/logout.php',{cookie:admin,data:post({csrf_token:tokenOf(logoutPage.body)}),headers:{'Content-Type':'application/x-www-form-urlencoded'}}); assert.equal(r.status,302);
assert.equal((await request('/api.php?recurso=alumnos',{cookie:admin})).status,401);
console.log('HTTP: login, sesiones, CSRF, roles, aislamiento, documentos, API, exportaciones, XSS y edición verificados; HTTPS: cookie Secure verificada.');
