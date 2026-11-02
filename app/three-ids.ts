// Fichas que también existen en el visor 3D (ids de model.json · learning).
// Lista fija para no cargar el modelo de 8 MB en el archivo principal; tests/verify-3d.mjs comprueba que coincide.
export const THREE_IDS=new Set(["pectoral","deltoid","biceps","triceps","oblique","trapezius","glute","glutemed","quad","hamstrings","gastro","soleus","tibant","iliopsoas","serratus","erectors","clavicle","scapula","sternum","humerus","radius","ulna","coxal","femur","patella","tibia","fibula","achilles"]);
// Fichas de Explorar sin modelo 3D porque BodyParts3D 4.0 no incluye ese músculo (no se sustituyen por formas inventadas)
export const NOT_IN_3D=new Set(['lat','rectus']);
