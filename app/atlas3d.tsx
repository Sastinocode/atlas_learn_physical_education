'use client';
import {useEffect,useRef,useState} from 'react';
import AnatomyScene from './three/scene';
import model from './three/model.json';
import type {Atlas,SceneState,SystemId,View} from './three/anatomy';
import {opacityFor} from './three/display-options';
import {structures,questions} from './content';
import {coreStructures} from './core-content';
import {fichas3D,notas3D} from './three/fichas-3d';
import {nombreEs,Z_ANATOMY_CREDIT,Z_ANATOMY_URL} from './three/names-es';
import {JOINTS3D} from './three/joints-3d';

import {THREE_STORAGE} from './three-storage';
export {THREE_STORAGE};
// Versión 8 · Fase 2: el esqueleto de contexto se nombra en español (solo cambia el texto; los IDs no)
const CONTEXT='Contexto óseo · ';
const atlas={...model,parts:model.parts.map(p=>p.name.startsWith(CONTEXT)?{...p,name:CONTEXT+(nombreEs(p.sourceName)?.name??p.sourceName)}:p)} as unknown as Atlas;
const initial=():SceneState=>({visible:['skeletal','muscular','connective'],selected:[],isolate:false,explode:0,view:'front',rotate:false,reset:0,offset:[0,0,0],opacity:{skeletal:1,muscular:1,connective:1},lightweight:false});
const layerNames={skeletal:'Huesos',muscular:'Músculos',connective:'Tendón calcáneo'};
const related:Record<string,string[]>={pectoral:['r4','e4'],deltoid:['r6','e6'],biceps:['r5','e5'],triceps:['r4'],glute:['r2','m4'],glutemed:['m1','m3','m9'],quad:['r1'],hamstrings:['m9'],gastro:['r3'],soleus:['e3'],tibant:['m2','m10'],achilles:['m5','m8'],coxal:['m7','m9'],femur:['m9']};
export default function Atlas3D({onQuestion,focusId}:{onQuestion:(id:string)=>void;focusId?:string}){
 const [state,setState]=useState<SceneState>(initial),[history,setHistory]=useState<SceneState[]>([]);
 const [progress,setProgress]=useState(0),[error,setError]=useState(''),[ready,setReady]=useState(false),[saveError,setSaveError]=useState(false);
 const [query,setQuery]=useState(''),[retry,setRetry]=useState(0),[focus,setFocus]=useState(false),[showNames,setShowNames]=useState(false),[flex,setFlex]=useState(0);
 useEffect(()=>{const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')setFocus(false);};window.addEventListener('keydown',exit);return()=>window.removeEventListener('keydown',exit);},[]);
 const [announce,setAnnounce]=useState('');
 const firstView=useRef(true);
 const guide=model.learning.find(c=>c.elements.some(id=>state.selected.includes(id)));
 const selected=atlas.parts.find(p=>state.selected.includes(p.id));
 const source=selected?model.parts.find(p=>p.id===selected.id)?.sourceName:undefined,nombre=source?nombreEs(source):undefined;
 // Texto de la ficha: Explorar; si no existe, laboratorio del core; si tampoco, fichas propias del 3D (pendientes de revisión)
 const original=structures.find(s=>s.id===guide?.id)??coreStructures.find(s=>s.id===guide?.id)??(guide?fichas3D[guide.id]:undefined);
 const extra=guide?fichas3D[guide.id]:undefined;
 const ficha=guide?.id==='oblique'&&original?{...original,kind:'Músculo · oblicuo externo',location:'Pared anterolateral del abdomen. Aquí se representa solo el oblicuo externo de ambos lados.',fn:'Contribuye al movimiento y estabilización del tronco junto con otros músculos abdominales.'}:original;
 const available=model.learning.filter(c=>c.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()));
 const challenges=questions.filter(q=>guide&&(q.target===guide.id||related[guide.id]?.includes(q.id)));
 useEffect(()=>{
  if(typeof DecompressionStream==='undefined')setError('Este navegador no admite la carga comprimida. Usa una versión actual de Edge, Chrome o Firefox, o continúa con el atlas 2D.');
  try{const raw=JSON.parse(localStorage.getItem(THREE_STORAGE)||'null');
   if(raw&&Array.isArray(raw.visible)&&raw.visible.every((x:string)=>Object.hasOwn(layerNames,x))&&Array.isArray(raw.selected)&&raw.selected.every((id:string)=>atlas.parts.some(p=>p.id===id))&&['front','back','side','three-quarter'].includes(raw.view)&&typeof raw.isolate==='boolean'&&typeof raw.rotate==='boolean'&&Number.isFinite(raw.explode)&&raw.explode>=0&&raw.explode<=1&&Array.isArray(raw.offset)&&raw.offset.length===3&&raw.offset.every((n:number)=>Number.isFinite(n)&&Math.abs(n)<=.6))setState({...initial(),...raw,opacity:Object.fromEntries(Object.keys(layerNames).map(id=>[id,opacityFor(raw.opacity,id as SystemId)])),lightweight:raw.lightweight===true,rotate:false,reset:0});
  }catch{setSaveError(true);}
  // Abierto desde «Ver en 3D» de Explorar: selecciona esa ficha con las tres capas visibles
  const target=model.learning.find(c=>c.id===focusId);
  if(target)setState(s=>({...s,visible:['skeletal','muscular','connective'],opacity:{skeletal:1,muscular:1,connective:1},selected:target.elements,isolate:false,explode:0,offset:[0,0,0],rotate:false,reset:s.reset+1}));
  setReady(true);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 useEffect(()=>{if(ready)try{localStorage.setItem(THREE_STORAGE,JSON.stringify(state));}catch{setSaveError(true);}},[ready,state]);
 // Avisos para lector de pantalla: estructura elegida y cambios de vista
 useEffect(()=>{if(guide)setAnnounce(`${guide.name} seleccionado. ${ficha?.kind||'Tendón'}. Función: ${ficha?.fn||'transmite la fuerza del tríceps sural al calcáneo.'}`);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[guide?.id]);
 useEffect(()=>{if(firstView.current){firstView.current=false;return;}setAnnounce(`Vista ${({front:'anterior, de frente',back:'posterior',side:'lateral','three-quarter':'oblicua'} as Record<string,string>)[state.view]??state.view}.`);},[state.view,state.reset]);
 function commit(next:SceneState){setHistory(h=>[...h.slice(-19),state]);setState(next);}
 // Piloto de movimiento (esquemático): al empezar se ve de lado, con músculos semitransparentes y el agonista resaltado
 const motion=JOINTS3D[0],agonist=model.learning.find(c=>c.id===motion.agonist),antagonist=model.learning.find(c=>c.id===motion.antagonist);
 function moveJoint(value:number){if(flex===0&&value>0)commit({...state,view:'side',opacity:{...state.opacity,muscular:.35},selected:agonist?.elements??[],isolate:false,explode:0,offset:[0,0,0],rotate:false,reset:state.reset+1});setFlex(value);}
 function select(id:string){const c=model.learning.find(x=>x.id===id||x.elements.includes(id));const part=atlas.parts.find(p=>p.id===(c?.elements[0]||id));const opacity=part&&opacityFor(state.opacity,part.system)<.15?{...state.opacity,[part.system]:1}:state.opacity;commit({...state,opacity,selected:c?c.elements:[id],isolate:false,explode:0,offset:[0,0,0],rotate:false});}
 function translate(axis:number,value:number){const offset=[...(state.offset||[0,0,0])] as [number,number,number];offset[axis]=value;commit({...state,offset,isolate:false});}
 const scope='Selección docente de 28 estructuras o grupos, con 335 mallas incluidas las piezas óseas de contexto. Referencia corporal adulta masculina; no representa todas las anatomías.';
 return <section className={`atlas3d ${focus?'three-focus':''}`} id="workspace" aria-label="Atlas anatómico en tres dimensiones">
  <div className="workshop-heading"><div><div className="eyebrow">HUMAN ATLAS · BODYPARTS3D · SELECCIÓN TSEAS</div><h2>Explora el cuerpo en 3D</h2><p>Selecciona, aísla y desplaza estructuras anatómicas reales del modelo.</p></div><button className="secondary" onClick={()=>commit({...initial(),reset:state.reset+1})}>Reiniciar vista 3D</button></div>
  <div className="three-tools" aria-label="Opciones del visor"><button className="secondary" aria-pressed={focus} onClick={()=>setFocus(!focus)}>{focus?'Mostrar fichas y controles':'Modo proyector · ampliar modelo'}</button><button className="secondary" aria-pressed={!!state.lightweight} onClick={()=>commit({...state,lightweight:!state.lightweight})}>{state.lightweight?'✓ Modo ligero activado':'Modo ligero para equipos lentos'}</button><button className="secondary" onClick={()=>commit({...state,visible:['skeletal','muscular','connective'],opacity:{skeletal:1,muscular:.2,connective:1}})}>Ver huesos bajo músculos</button><button className="secondary" onClick={()=>commit({...state,opacity:{skeletal:1,muscular:1,connective:1}})}>Restaurar opacidad</button><button className="secondary" aria-pressed={showNames} onClick={()=>setShowNames(v=>!v)}>{showNames?'✓ Nombres sobre el modelo':'Mostrar nombres sobre el modelo'}</button></div>
  {focus&&<p className="small-note">Modo proyector: selecciona sobre el modelo. Pulsa Escape o «Mostrar fichas y controles» para volver.</p>}
  <div className="three-grid">
   <aside className="three-library"><h3>Capas visibles</h3>{Object.entries(layerNames).map(([id,name])=><label className="three-check" key={id}><input type="checkbox" checked={state.visible.includes(id as SystemId)} onChange={()=>commit({...state,selected:[],isolate:false,offset:[0,0,0],visible:state.visible.includes(id as SystemId)?state.visible.filter(x=>x!==id):[...state.visible,id as SystemId]})}/>{name}</label>)}
    <details className="three-opacity"><summary>Transparencia por capas</summary><p className="small-note">100 % = opaco. Las capas por debajo del 15 % dejan pasar la selección hacia el interior.</p>{Object.entries(layerNames).map(([id,name])=><label className="three-slider" key={id}>{name} · {Math.round(opacityFor(state.opacity,id as SystemId)*100)} %<input aria-label={`Opacidad de ${name.toLowerCase()}`} type="range" min="0" max="100" step="5" value={Math.round(opacityFor(state.opacity,id as SystemId)*100)} onChange={e=>commit({...state,opacity:{...state.opacity,[id]:Number(e.target.value)/100}})}/></label>)}</details>
    <details className="three-motion" open><summary>Movimiento · piloto</summary><p className="notice"><b>Esquemático.</b> Solo giran los huesos del antebrazo y la mano alrededor de un punto del codo estimado con la forma del húmero. No simula biomecánica, activación muscular ni rangos articulares reales, y los músculos no se deforman.</p><label className="three-slider">{motion.name} · {motion.exercise.toLowerCase()}<input type="range" min="0" max="100" step="5" value={Math.round(flex*100)} disabled={progress<100||!!error} aria-valuetext={flex===0?'Codo extendido':`Flexión esquemática, ${Math.round(flex*100)} % del recorrido del control`} onChange={e=>moveJoint(Number(e.target.value)/100)}/></label><p className="small-note">Plano {motion.plane.toLowerCase()} · eje {motion.axis.toLowerCase()}. Se resalta el {agonist?.name.toLowerCase()} (agonista principal); el {antagonist?.name.toLowerCase()} es el antagonista. Ambos se quedan quietos: el modelo no los acorta ni los estira.</p>{flex>0&&<button className="secondary full" onClick={()=>setFlex(0)}>Volver a extensión</button>}</details>
    <label className="three-search">Buscar una ficha<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ej.: sóleo, radio, tendón…"/></label>
    <nav className="three-list" aria-label="Estructuras 3D">{available.map(c=><button key={c.id} className={guide?.id===c.id?'selected':''} aria-pressed={guide?.id===c.id} onClick={()=>select(c.id)}>{c.name}<small>{c.elements.length} piezas del modelo</small></button>)}<p className="small-note three-missing">Dorsal ancho y recto abdominal no están en este modelo (BodyParts3D no los incluye): consúltalos en Explorar.</p>{!available.length&&<p>No hay coincidencias en la selección docente.</p>}</nav>
   </aside>
   <div className="three-center"><div className="three-views" aria-label="Vistas del modelo">{(['front','back','side','three-quarter'] as View[]).map((v,i)=><button className="secondary" key={v} aria-pressed={state.view===v} onClick={()=>commit({...state,view:v,explode:0,reset:state.reset+1,rotate:false})}>{['Anterior','Posterior','Lateral','Oblicua'][i]}</button>)}</div>
    <div className="three-canvas">{ready&&!error&&<AnatomyScene key={retry} atlas={atlas} state={state} onSelect={select} onHome={()=>commit({...state,view:'front',explode:0,rotate:false,reset:state.reset+1})} onProgress={setProgress} onError={setError} label={guide?.name||selected?.name} labels={showNames?model.learning:null} pose={flex>0?{id:motion.id,value:flex}:null}/>}
     {progress<100&&!error&&<p className="three-loading" role="status">Preparando modelo 3D… {progress}%</p>}
     {error&&<div className="three-loading" role="alert"><p>{error}</p><button className="secondary" onClick={()=>{setError('');setProgress(0);setRetry(n=>n+1);}}>Reintentar carga</button><p>El atlas 2D y los retos siguen disponibles en las pestañas superiores.</p></div>}
    </div>
    <p className="small-note">Arrastra el cuerpo para girar y usa la rueda o el gesto de pinza para acercarte. También puedes seleccionar por nombre y cambiar de vista con los botones.</p>
    <p className="small-note keyboard-help"><b>Con teclado:</b> pulsa Tab hasta el modelo; <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> giran (con Mayús, más), <kbd>+</kbd> y <kbd>−</kbd> acercan, <kbd>Inicio</kbd> vuelve de frente. Elige estructuras en la lista con Tab e Intro.</p>
    <p className="sr-only three-announce" aria-live="polite">{announce}</p>
    <label className="three-slider">Separar las piezas: {Math.round(state.explode*100)} %<input aria-label="Separar las piezas" type="range" min="0" max="100" value={Math.round(state.explode*100)} onChange={e=>commit({...state,explode:Number(e.target.value)/100,isolate:false,offset:[0,0,0],rotate:false})}/></label>
    <button className="secondary" disabled={!history.length} onClick={()=>{setState(history.at(-1)!);setHistory(history.slice(0,-1));}}>Deshacer cambio 3D</button>
   </div>
   <aside className="three-detail"><div className="eyebrow">FICHA Y EXPERIMENTACIÓN</div><h2>{guide?.name||selected?.name||'Selecciona una estructura'}</h2>
    {guide?<><span className="pill">{ficha?.kind||'Tendón'}</span>{extra?.review&&<span className="pill review-pill">Texto pendiente de revisión docente</span>}<h3>Localización</h3><p>{ficha?.location||'Región posterior del tobillo; une el tríceps sural con el calcáneo.'}</p><h3>Función</h3><p>{ficha?.fn||'Transmite la fuerza del gastrocnemio y el sóleo al calcáneo; participa en la flexión plantar sin generar contracción muscular.'}</p><p className="notice">{ficha?.example||'Durante el ascenso de talones transmite la fuerza de los flexores plantares.'}</p>
    <button className="primary full" disabled={progress<100||!!error} onClick={()=>commit({...state,isolate:!state.isolate,explode:0,offset:[0,0,0],reset:state.reset+1})}>{state.isolate?'Ver en el cuerpo':'Aislar estructura'}</button>
    <h3>Desplazar la selección</h3><p className="small-note">Mueve sus piezas juntas para observar lo que hay debajo. Las flechas del teclado ajustan los controles.</p>{['Horizontal','Vertical','Profundidad'].map((label,i)=><label className="three-slider" key={label}>{label}<input aria-label={`Desplazamiento ${label.toLowerCase()}`} type="range" min="-.6" max=".6" step=".05" value={state.offset?.[i]||0} onChange={e=>translate(i,Number(e.target.value))}/></label>)}
    <button className="secondary full" onClick={()=>commit({...state,offset:[0,0,0],explode:0,isolate:false})}>Devolver a su posición</button>
    {challenges.length>0&&<><h3>Preguntas para el aula</h3>{challenges.map(q=><button className="text-button full" key={q.id} onClick={()=>onQuestion(q.id)}>{q.mode} · {q.topic} →</button>)}</>}
    <details><summary>Identificadores y alcance</summary><p>{guide.elements.length} mallas; un grupo puede reunir varios músculos y ambos lados. Referencias: {guide.sourceIds.join(', ')}.</p>{notas3D[guide.id]&&<p>{notas3D[guide.id]}</p>}{extra?.source&&<p>Fuente del texto: <a href={extra.source.url} target="_blank" rel="noreferrer">{extra.source.label}</a></p>}</details></>:<>{nombre?.review&&<span className="pill review-pill" style={{marginLeft:0}}>Nombre pendiente de revisión docente</span>}<p>{selected?`Pieza del esqueleto de contexto; no tiene ficha funcional propia en esta selección. Nombre original en BodyParts3D: ${source}.${nombre?.origin==='z-anatomy'?' Nombre en español: Z-Anatomy.':''}`:'Elige una ficha de la lista o pulsa el modelo. Las fichas conservan su función y conexión con las preguntas.'}</p></>}
   </aside>
  </div>
  {focus&&<p className="notice"><b>{guide?.name||selected?.name||'Selecciona una estructura'}</b>{ficha?` · ${ficha.fn}`:''}</p>}
  <p className="notice"><b>Separar piezas no simula un movimiento articular.</b> Los desplazamientos sirven para inspeccionar la anatomía; no representan inserciones modificadas, amplitudes de movilidad ni contracciones. Las articulaciones y los movimientos se trabajan en el atlas 2D y el Taller.</p>
  <details className="three-credits"><summary>Fuentes, licencias y límites de esta adaptación</summary><p>{scope}</p><p>El dorsal ancho, el recto abdominal, el transverso del abdomen y el oblicuo interno no existen en BodyParts3D 4.0, así que no aparecen en el 3D. Dorsal ancho y recto abdominal se estudian en Explorar.</p><p>Motor adaptado de <a href="https://github.com/ashemag/human-atlas" target="_blank" rel="noreferrer">Human Atlas, ashemag</a> (MIT). Modelos: BodyParts3D, © The Database Center for Life Science, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Adaptaciones: selección docente, agrupación y nombres en español, corrección de clasificación del tibial anterior, empaquetado local y desplazamientos de inspección. Se conservan las geometrías simplificadas del repositorio.</p><p>Nombres en español de parte del esqueleto de contexto: <a href={Z_ANATOMY_URL} target="_blank" rel="noreferrer">{Z_ANATOMY_CREDIT}</a>. El resto son nombres propios pendientes de revisión docente.</p><p><a href="./credits/human-atlas-MIT.txt" target="_blank">Licencia del código</a> · <a href="./credits/BodyParts3D.md" target="_blank">Atribución completa de los datos</a> · <a href="./credits/Z-Anatomy.md" target="_blank">Atribución de los nombres (Z-Anatomy)</a></p></details>
  <p className="small-note">{saveError?'⚠ No se ha podido recuperar o guardar la vista 3D.':'✓ Vista 3D guardada en este navegador.'} La exploración 3D no concede puntos; las preguntas enlazadas usan el marcador del equipo activo.</p>
 </section>;
}
