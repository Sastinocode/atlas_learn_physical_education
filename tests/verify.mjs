import ts from 'typescript';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
function moduleFrom(file,imports={}){const exports={};const js=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(js,{exports,require:n=>imports[n]});return exports;}
const pc=moduleFrom('app/planes-content.ts');
const c=moduleFrom('app/content.ts',{'./planes-content':pc});
const m=moduleFrom('app/session.ts',{'./content':c});
assert.equal(c.structures.length,32);assert.equal(c.questions.length,48);assert.equal(c.exercises.length,6);
assert.equal(new Set(c.structures.map(x=>x.id)).size,32);assert.equal(new Set(c.questions.map(x=>x.id)).size,48);
for(const [layer,min] of [['muscles',12],['bones',10],['joints',6]])assert.ok(c.structures.filter(x=>x.layer===layer).length>=min);
for(const x of c.structures){assert.ok(x.location&&x.fn&&x.example&&x.kind);assert.ok(Object.keys(x.points).length);for(const p of Object.values(x.points))assert.ok(p.every(n=>Number.isFinite(n)&&n>0&&n<100));}
for(const q of c.questions){assert.ok(q.why&&q.topic);if(q.mode==='localizar')assert.ok(c.structures.some(x=>x.id===q.target));else if(q.exercise)assert.ok(c.exercises.some(x=>x.id===q.exercise));if(q.mode==='relacionar')assert.ok(q.options.length>=3&&q.correct>=0&&q.correct<q.options.length);if(q.mode==='explicar')assert.equal(q.criteria.length,2);}
for(const x of c.exercises)for(const field of ['variant','phase','movement','muscles','bones','joints','control'])assert.ok(x[field]);
const r=m.emptyResult();assert.equal(m.answerResult(r,false,1).points,0);const hit=m.answerResult(r,true,1);assert.equal(hit.points,1);assert.equal(m.answerResult(hit,true,1).points,1);assert.equal(m.answerResult({...r,revealed:true},true,2).points,0);assert.equal(m.answerResult(m.answerResult(r,false,2),true,2).everWrong,true);
const s=m.fresh();for(const q of c.questions)s.results[m.keyFor(s,q.id)]={...m.emptyResult(),done:true,points:q.mode==='localizar'?1:2};assert.equal(m.score(s,0),88);assert.equal(m.score(s,1),0);assert.equal(m.score(s,'solo'),0);assert.equal(JSON.stringify(m.restore(JSON.stringify(s))),JSON.stringify(s));for(const raw of ['bad','null','[]','{"version":4}',JSON.stringify({...s,team:99}),JSON.stringify({...s,results:{'0:l1':{points:Infinity}}})])assert.equal(m.restore(raw).mode,'explorar');
console.log('PASS: 32 fichas, 48 preguntas, 6 ejercicios; referencias, coordenadas, rúbricas, puntuación, no duplicación, ayudas, equipos y restauración.');

const w=moduleFrom('app/workshop-content.ts');
const placed=w.placeMuscle(w.emptyPlacement(),'a','quad','biceps');
assert.equal(placed.a.biceps,'quad');
const moved=w.placeMuscle(placed,'a','quad','quad');
assert.equal(moved.a.biceps,undefined);assert.equal(moved.a.quad,'quad');
assert.equal(w.placeMuscle(moved,'a','lat','quad'),moved);
assert.equal(JSON.stringify(w.restorePlacement(JSON.stringify(moved))),JSON.stringify(moved));
assert.equal(JSON.stringify(w.restorePlacement('invalid')),JSON.stringify(w.emptyPlacement()));
assert.equal(m.restore(JSON.stringify({...s,mode:'relacionar',index:13})).index,13);
assert.equal(m.restore(JSON.stringify({...s,mode:'taller',index:0})).mode,'taller');
console.log('PASS: taller, movimiento sin duplicados, rechazo de fichas ajenas, restauración y nuevos índices.');

const motion=moduleFrom('app/exercise-analysis.ts');
assert.equal(Object.keys(motion.exerciseAnalysis).sort().join(','),c.exercises.map(x=>x.id).sort().join(','));
for(const [id,a] of Object.entries(motion.exerciseAnalysis)){
 assert.ok(c.questions.some(q=>q.id===a.questionId&&q.exercise===id&&q.mode==='explicar'),'Pregunta enlazada al ejercicio correcto');
 assert.ok(a.joints.length>0);assert.equal(new Set(a.joints.map(j=>j.id)).size,a.joints.length);
 for(const j of a.joints)for(const field of ['name','action','returnAction','plane','agonists','antagonists','synergists','stability','nuance'])assert.ok(j[field],`${id}: falta ${field}`);
}
for(let i=0;i<=100;i++){assert.ok(motion.movementAmount(i)>=0&&motion.movementAmount(i)<=1);assert.ok([0,1,2,3].includes(motion.movementPhase(i)));}
assert.equal(motion.movementAmount(0),motion.movementAmount(100));
assert.equal(motion.movementAmount(45),motion.movementAmount(55));
console.log('PASS: seis análisis biomecánicos completos; enlaces a sus rúbricas; ciclo cerrado y recorrido acotado.');

const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const norm=a=>Math.hypot(...a);
for(const p of Object.values(pc.planeDefinitions)){
 assert.equal(dot(p.normal,p.u),0);assert.equal(dot(p.normal,p.v),0);assert.equal(dot(p.u,p.v),0);
 assert.equal(norm(p.normal),1);
}
for(const joint of Object.keys(pc.jointNames))for(const motion of pc.jointMotions[joint].map(id=>pc.planeMotions.find(x=>x.id===id))){
 const origin=pc.jointOrigin(joint),normal=pc.planeDefinitions[motion.plane].normal;
 let lengths;
 for(let t=0;t<=100;t+=5){
  const points=pc.movingLimb(joint,motion.id,t);
  assert.ok(points.flat().every(Number.isFinite));
  const measured=[norm(sub(points[1],points[0])),norm(sub(points[2],points[1]))];
  if(!lengths)lengths=measured;
  measured.forEach((v,i)=>assert.ok(Math.abs(v-lengths[i])<1e-8,'Longitudes constantes durante el gesto'));
  const center=['ir','er'].includes(motion.id)?points[1]:origin;
  assert.ok(Math.abs(dot(sub(points[2],center),normal))<1e-8,'El recorrido pertenece al plano perpendicular al eje');
 }
 assert.ok(c.questions.some(q=>q.id===`plane-${joint}-${motion.id}`&&q.mode==='relacionar'));
}
assert.ok(pc.movingLimb('hip','ir',100)[2][0]>pc.jointOrigin('hip')[0],'Con rodilla flexionada, RI desplaza el pie hacia fuera');
assert.ok(pc.movingLimb('shoulder','ir',100)[2][0]<pc.jointOrigin('shoulder')[0],'RI lleva la mano hacia medial');
// Codo, rodilla y tobillo: sentido de cada movimiento y recorridos orientativos
assert.ok(pc.movingLimb('elbow','flex',50)[1][2]>0,'La flexión de codo lleva el antebrazo hacia delante');
assert.ok(pc.movingLimb('knee','flex',50)[1][2]<0,'La flexión de rodilla lleva la pierna hacia atrás');
assert.ok(pc.movingLimb('ankle','df',100)[1][1]>pc.jointOrigin('ankle')[1],'La flexión dorsal sube la punta del pie');
assert.ok(pc.movingLimb('ankle','pf',100)[1][1]<pc.jointOrigin('ankle')[1],'La flexión plantar baja la punta del pie');
assert.equal(JSON.stringify([pc.motionRange('elbow','flex'),pc.motionRange('knee','flex'),pc.motionRange('ankle','df'),pc.motionRange('ankle','pf')]),'[[0,145],[0,135],[0,20],[0,-50]]');
assert.equal(JSON.stringify(pc.motionRange('hip','flex')),'[0,50]','Cadera y hombro conservan sus recorridos');
for(const id of ['plane-elbow-flex','plane-elbow-ext','plane-knee-flex','plane-knee-ext','plane-ankle-df','plane-ankle-pf']){const q=c.questions.find(x=>x.id===id);assert.ok(q&&q.correct===1,'Pregunta nueva en plano sagital: '+id);}
assert.ok(c.questions.find(x=>x.id==='plane-knee-flex').why.includes('casi no puede rotar'),'Matiz de la rotación de rodilla');
const previous={...m.fresh(),results:{'0:r1':{...m.emptyResult(),done:true,points:2}}};
assert.equal(m.restore(JSON.stringify(previous)).results['0:r1'].points,2,'La ampliación conserva resultados previos');
console.log('PASS: tres planos y ejes ortogonales; dieciocho gestos en cinco articulaciones, longitudes constantes, rotaciones coherentes y conservación del progreso anterior.');

// Ejercicios en el maniquí: poses validadas, pies en el suelo y ángulos coherentes
const ep=moduleFrom('app/exercise-poses.ts');
const near=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;
assert.equal(JSON.stringify(ep.anglesAt('squat',0)),JSON.stringify(ep.exercisePoses.squat.low),'Fase baja = pose validada');
assert.equal(JSON.stringify(ep.anglesAt('press',1)),JSON.stringify(ep.exercisePoses.press.high),'Fase alta = pose validada');
assert.ok(near(ep.exercisePoses.press.low.shoulder,85)&&near(ep.exercisePoses.press.high.shoulder,170)&&near(ep.exercisePoses.press.low.elbow,95)&&near(ep.exercisePoses.press.high.elbow,10));
for(const id of ['squat','lunge'])for(let i=0;i<=20;i++){
 const a=ep.anglesAt(id,i/20),{s,t,tau}=ep.flatLeg(a);
 // Pie plano: tobillo = inclinación de la tibia; rodilla = muslo + tibia; cadera = muslo + tronco
 assert.ok(near(a.ankle,s)&&near(a.knee,t+s)&&near(a.hip,t+tau),'Ángulos coherentes con el pie plano');
 const anchor=id==='lunge'?ep.LUNGE_FRONT_ANKLE:[ep.SEG.ankleY,0],hip=ep.hipFromAnkle(anchor,s,t);
 assert.ok(near(Math.hypot(hip[0]-anchor[0],hip[1]-anchor[1])<=ep.SEG.thigh+ep.SEG.shank+1e-9?1:0,1),'La cadera queda al alcance de la pierna');
 if(id==='lunge'){
  const r=ep.rearLeg(hip,ep.LUNGE_REAR_BALL,90-75*i/20),o=ep.ballOffset(r.foot);
  assert.ok(near(r.ankle[0]+o[0],ep.LUNGE_REAR_BALL[0])&&near(r.ankle[1]+o[1],ep.LUNGE_REAR_BALL[1]),'La punta del pie trasero no se despega del suelo');
  assert.ok(Math.hypot(r.ankle[0]-hip[0],r.ankle[1]-hip[1])-(ep.SEG.thigh+ep.SEG.shank)<2.5,'La pierna trasera llega (holgura menor de 2,5 cm)');
  assert.ok(r.knee[0]>ep.SEG.ankleY,'La rodilla trasera no atraviesa el suelo');
 }
}
const deep=ep.rearLeg(ep.hipFromAnkle(ep.LUNGE_FRONT_ANKLE,ep.flatLeg(ep.anglesAt('lunge',0)).s,ep.flatLeg(ep.anglesAt('lunge',0)).t),ep.LUNGE_REAR_BALL,90);
assert.ok(near(deep.kneeFlex,90,1),'Zancada baja: rodilla trasera a unos 90°');
console.log('PASS: ejercicios en el maniquí (sentadilla, zancada y press): poses validadas, pie plano, apoyo trasero en el suelo y alcance de la pierna.');

// Exportación de resultados de clase (CSV para Excel)
const ce=moduleFrom('app/class-export.ts');
assert.equal(ce.csvCell('Cuádriceps'),'Cuádriceps','Las tildes se conservan');
assert.equal(ce.csvCell('a;b'),'"a;b"');assert.equal(ce.csvCell('dice "hola"'),'"dice ""hola"""');assert.equal(ce.csvCell('línea 1\nlínea 2'),'"línea 1\nlínea 2"');
assert.equal(ce.csvCell('=SUMA(A1)'),"'=SUMA(A1)",'Lo que parece una fórmula no se ejecuta en Excel');
const rel=c.questions.find(q=>q.mode==='relacionar'),loc=c.questions.find(q=>q.mode==='localizar'),exp=c.questions.find(q=>q.mode==='explicar');
const at='2026-10-29T10:15:00.000Z',wrongOpt=(rel.correct+1)%rel.options.length;
const sx={...m.fresh(),results:{
 [`0:${rel.id}`]:{...m.emptyResult(),done:true,points:2,tries:1,answer:String(rel.correct),at},
 [`1:${rel.id}`]:{...m.emptyResult(),done:true,points:2,tries:2,everWrong:true,answer:String(rel.correct),at},
 [`2:${rel.id}`]:{...m.emptyResult(),done:true,points:0,tries:1,revealed:true,layers:['muscles'],answer:String(rel.correct)},
 [`solo:${loc.id}`]:{...m.emptyResult(),done:true,points:0,tries:1,everWrong:true,answer:'femur'},
 [`0:${exp.id}`]:{...m.emptyResult(),done:true,points:1,tries:1,answer:'Porque; el "cuádriceps" frena',at},
 [`1:${loc.id}`]:{...m.emptyResult(),done:false}
}};
const csv=ce.classCsv(sx,c.questions,c.structures,['Órbita','Vector','Impulso'],[{game:'Juego 10',profile:'Participante 01',points:700,status:'Completada (10/10)',at:Date.parse(at)}]);
assert.ok(csv.startsWith('\uFEFF'),'UTF-8 con BOM para que Excel lea bien las tildes');
const lines=csv.slice(1).trim().split('\r\n');
assert.equal(lines[0],ce.CSV_HEADER.join(';'));assert.equal(ce.CSV_HEADER.length,10);
assert.equal(lines.length,1+5+1,'Cabecera, 5 respuestas hechas (la no terminada se omite) y 1 partida');
assert.ok(csv.includes('Equipo Órbita;Relacionar')&&csv.includes(';Correcta;2;1;'));
assert.ok(csv.includes(';Correcta tras fallar;2;2;'));
assert.ok(csv.includes(';Correcta con ayudas (sin puntos);0;1;muscles;'));
assert.ok(csv.includes('Individual;Localizar')&&csv.includes(';Incorrecta;0;1;;Fémur;'),'Localizar muestra el nombre de la estructura elegida');
assert.ok(csv.includes(';Valorada 1/2;')&&csv.includes('"Porque; el ""cuádriceps"" frena"'),'Justificación de Explicar con comillas y ;');
assert.ok(csv.includes('Participante 01;Juego 10;;;Completada (10/10);700;'));
assert.ok(ce.formatDate(at)&&/26/.test(ce.formatDate(at))&&csv.includes(ce.formatDate(at)),'Fecha y hora legibles');
assert.equal(ce.formatDate(undefined),'');
console.log('PASS: exportación CSV para Excel: BOM, separador ;, comillas, acentos, fórmulas neutralizadas, resultados por equipo, Explicar y partidas.');

// Versión 8 · Fase 1: toda ficha del 3D tiene texto (Explorar, core o fichas propias) salvo el tendón calcáneo, con texto fijo
const model3d=JSON.parse(readFileSync('app/three/model.json','utf8'));
const coreC=moduleFrom('app/core-content.ts'),f3d=moduleFrom('app/three/fichas-3d.ts');
for(const l of model3d.learning){
 if(l.id==='achilles')continue;
 assert.ok(c.structures.some(s=>s.id===l.id)||coreC.coreStructures.some(s=>s.id===l.id)||f3d.fichas3D[l.id],'Ficha 3D sin texto: '+l.id);
}
for(const [id,f] of Object.entries(f3d.fichas3D))assert.ok(f.review&&f.kind&&f.location&&f.fn&&f.example&&f.source?.url.startsWith('https://openstax.org/'),'Ficha 3D propia incompleta: '+id);
console.log('PASS: fichas del Atlas 3D con texto (Explorar, core o propias marcadas para revisión docente).');
// Versión 8 · Fase 2: cada pieza del esqueleto de contexto tiene nombre en español, con lado correcto y origen declarado
const nes=moduleFrom('app/three/names-es.ts');
const ctx3d=model3d.parts.filter(p=>p.name.startsWith('Contexto óseo · '));
assert.equal(ctx3d.length,230);
for(const p of ctx3d){
 const n=nes.nombreEs(p.sourceName);assert.ok(n,'Hueso de contexto sin nombre en español: '+p.sourceName);
 assert.equal(n.review,n.origin==='propio');assert.ok(!/[A-Za-z]+ (bone|tooth|vertebra|phalanx)/.test(n.name),'Nombre sin traducir: '+n.name);
 const side=/(^| of )left /i.test(p.sourceName)?'izquierda':/(^| of )right /i.test(p.sourceName)?'derecha':'';
 assert.equal(n.name.endsWith(' · izquierda')?'izquierda':n.name.endsWith(' · derecha')?'derecha':'',side,'Lado incorrecto: '+p.sourceName);
}
assert.equal(nes.nombreEs('Left talus').name,'Astrágalo (talus) · izquierda');assert.equal(nes.nombreEs('Sacrum').origin,'z-anatomy');
assert.ok(nes.Z_ANATOMY_CREDIT==='Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0');
console.log(`PASS: ${ctx3d.length} piezas de contexto con nombre en español (${ctx3d.filter(p=>nes.nombreEs(p.sourceName).origin==='z-anatomy').length} de Z-Anatomy, el resto propias pendientes de revisión) y lado correcto.`);
// Versión 8 · Fase 3 (piloto): datos esquemáticos de la flexión de codo en el 3D
const j3d=moduleFrom('app/three/joints-3d.ts');
assert.equal(j3d.JOINTS3D.length,1);const elbow3d=j3d.JOINTS3D[0];
assert.ok(elbow3d.maxAngle>0&&elbow3d.maxAngle<=2.5&&elbow3d.rotation==='x');
const movers=model3d.parts.filter(p=>j3d.movesWith(elbow3d,p.sourceName,p.system));
assert.equal(movers.length,58);assert.equal(movers.filter(p=>j3d.sideOf(p.sourceName)==='left').length,29);
assert.ok(movers.every(p=>p.system==='skeletal'&&!/humerus/i.test(p.sourceName)),'Solo giran huesos distales al codo');
for(const side of ['left','right'])assert.equal(model3d.parts.filter(p=>j3d.sideOf(p.sourceName)===side&&j3d.isPivot(elbow3d,p.sourceName)).length,1);
for(const id of [elbow3d.agonist,elbow3d.antagonist])assert.ok(model3d.learning.some(l=>l.id===id));
assert.ok(/ESQUEMÁTICOS/.test(readFileSync('app/three/joints-3d.ts','utf8')));
console.log('PASS: piloto de movimiento 3D (flexión de codo): 58 huesos que giran, punto de giro en cada húmero, agonista y antagonista con ficha.');
