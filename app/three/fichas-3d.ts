// Fichas del Atlas 3D que no tienen ficha en Explorar (Versión 8 · Fase 1).
// Textos breves y prudentes redactados a partir de OpenStax; PENDIENTES DE REVISIÓN DOCENTE (review: true).
// Los erectores toman su texto de la ficha del laboratorio del core (core-content.ts, id 'erectors').
export type Ficha3D={kind:string;location:string;fn:string;example:string;review?:boolean;source?:{label:string;url:string}};

export const fichas3D:Record<string,Ficha3D>={
 iliopsoas:{
  kind:'Grupo muscular · psoas mayor e ilíaco',
  location:'El psoas mayor está a los lados de las vértebras lumbares y el ilíaco ocupa la fosa ilíaca de la pelvis. Ambos terminan juntos en el trocánter menor del fémur.',
  fn:'Es el principal flexor de la cadera. También contribuye a controlar la posición de la columna lumbar y de la pelvis.',
  example:'Al llevar la rodilla hacia el pecho, como en una elevación de rodillas, flexiona la cadera.',
  review:true,
  source:{label:'OpenStax A&P 2e · 11.6 Músculos de la cintura pélvica y del miembro inferior',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs'}
 },
 serratus:{
  kind:'Músculo par',
  location:'Pared lateral del tórax: se origina en las costillas superiores y llega al borde medial de la escápula.',
  fn:'Lleva la escápula hacia delante (protracción), contribuye a su rotación superior al elevar el brazo y la mantiene apoyada contra el tórax.',
  example:'Al final del empuje de una flexión de brazos, las escápulas se separan hacia delante.',
  review:true,
  source:{label:'OpenStax A&P 2e · 11.5 Músculos de la cintura escapular y del miembro superior',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs'}
 }
};

// Notas de alcance que se muestran en «Identificadores y alcance»
export const notas3D:Record<string,string>={
 iliopsoas:'BodyParts3D no tiene un concepto único «psoas ilíaco»: se unen el psoas mayor (FMA18060) y el ilíaco (FMA22310).',
 erectors:'BodyParts3D no tiene un concepto único «erectores de la columna»: se unen el iliocostal (FMA77177), el longísimo (FMA77178) y el espinoso (FMA77179). Dos mallas cervicales del espinoso solo se llaman «spinalis» en los datos, sin indicar su porción ni su lado. El semiespinoso no se incluye: pertenece al grupo transversoespinoso.'
};
