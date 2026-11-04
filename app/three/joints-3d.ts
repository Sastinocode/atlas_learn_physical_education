// Versión 8 · Fase 3 (piloto). Datos ESQUEMÁTICOS para girar huesos rígidos del Atlas 3D.
// No son datos biomecánicos: BodyParts3D no trae centros ni ejes articulares. El punto de giro se estima
// con la forma del hueso (media de sus vértices en la franja distal) y el ángulo máximo es solo didáctico.
// Los músculos no se deforman: los que cruzan la articulación se quedan quietos y se resaltan.
export type Joint3D={
 id:string;name:string;exercise:string;plane:string;axis:string;
 pivotBone:string;        // hueso del que se estima el punto de giro (nombre original en BodyParts3D, sin lado)
 pivotBand:number;        // franja más baja de ese hueso usada para estimarlo, en metros del modelo
 moving:string[];         // palabras del nombre original de las piezas óseas que giran (se respeta el lado)
 rotation:'x';            // eje del modelo: x = izquierda-derecha
 direction:1|-1;          // signo del giro para que la flexión lleve la mano hacia delante
 maxAngle:number;         // ángulo máximo del control, en radianes: esquemático, no es un rango articular real
 agonist:string;antagonist:string;
};

export const JOINTS3D:Joint3D[]=[
 {id:'elbow-flex',name:'Flexión de codo',exercise:'Curl de bíceps',plane:'Sagital',axis:'Transversal',
  pivotBone:'humerus',pivotBand:.02,
  moving:['radius','ulna','capitate','hamate','lunate','scaphoid','pisiform','trapezium','trapezoid','triquetral','metacarpal','finger','thumb'],
  rotation:'x',direction:-1,maxAngle:2,agonist:'biceps',antagonist:'triceps'}
];

// Lado de una pieza según su nombre original («Right humerus», «Distal phalanx of left thumb»…)
export const sideOf=(source:string)=>/\bleft\b/i.test(source)?'left':/\bright\b/i.test(source)?'right':'';
export const movesWith=(j:Joint3D,source:string,system:string)=>system==='skeletal'&&!!sideOf(source)&&j.moving.some(w=>source.toLowerCase().includes(w));
export const isPivot=(j:Joint3D,source:string)=>!!sideOf(source)&&source.toLowerCase().replace(/^(left|right) /,'')===j.pivotBone;
