import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export const parts=['Motor','Coupling','Bearings','Shaft','Impeller','Volute','Pipework','Base'] as const
export type Part=typeof parts[number]
export const descriptions:Record<Part,string>={Motor:'The finned electric drive supplies torque to the shaft.',Coupling:'Two hubs and a flexible insert connect the motor to the driven shaft.',Bearings:'Rolling elements support the shaft and constrain radial motion.',Shaft:'Transfers torque through the bearing assembly to the impeller.',Impeller:'Curved vanes accelerate fluid from the inlet toward the casing.',Volute:'The spiral casing collects flow around the impeller and directs it to discharge.',Pipework:'Axial suction and vertical discharge ports terminate in bolted flanges.',Base:'A common frame supports the drive and pump assembly.'}
export function buildPump(){
 const root=new T.Group(),groups={} as Record<Part,T.Group>
 for(const name of parts){const g=new T.Group();g.name=name;groups[name]=g;root.add(g)}
 const blue=0x1261ac,navy=0x183552,steel=0xabbac6,iron=0x455666,gold=0xe79b39,black=0x101923
 const mats=new Map<string,T.MeshStandardMaterial>(),geos=new Map<string,T.BufferGeometry>()
 let part:Part='Base'
 function mesh(key:string,make:()=>T.BufferGeometry,color:number,x:number,y:number,z:number){
 const id=part+color
 if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({color,metalness:color===steel?.82:.48,roughness:color===steel?.26:.37}))
 if(!geos.has(key))geos.set(key,make())
 const m=new T.Mesh(geos.get(key)!,mats.get(id)!);m.position.set(x,y,z);m.userData.part=part;groups[part].add(m);return m}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number){return mesh('b'+[w,h,d],()=>new RoundedBoxGeometry(w,h,d,1,Math.min(.045,w/4,h/4,d/4)),c,x,y,z)}
 function cyl(x:number,y:number,z:number,r:number,l:number,c:number,vertical=false,n=48,r2=r){const m=mesh('c'+[r,l,n,r2],()=>new T.CylinderGeometry(r,r2,l,n),c,x,y,z);if(!vertical)m.rotation.z=-Math.PI/2;return m}
 function ring(x:number,y:number,z:number,r:number,t:number,c:number,vertical=false){const m=mesh('r'+[r,t],()=>new T.TorusGeometry(r,t,12,64),c,x,y,z);if(vertical)m.rotation.x=Math.PI/2;else m.rotation.y=Math.PI/2;return m}
 function circle(n:number,fn:(a:number,b:number,t:number)=>void){for(let i=0;i<n;i++){const t=i*2*Math.PI/n;fn(Math.cos(t),Math.sin(t),t)}}
 function bolts(x:number,y:number,r:number,n=12,vertical=false){circle(n,(a,b)=>{const X=vertical?x+a*r:x,Y=vertical?y:y+a*r;cyl(X,Y,b*r,.065,.11,steel,vertical,6);ring(X,Y,b*r,.062,.008,iron,vertical)})}
 box(0,-1.42,0,8.6,.24,2.62,iron)
 for(const z of [-1.1,1.1]){box(0,-1.61,z,8.55,.24,.22,navy);for(const x of [-4,-1,1,4])cyl(x,-1.26,z,.105,.12,steel,true,6)}
 for(const x of [-2.9,-1.35,.92,2.46]){box(x,-1.23,0,.48,.14,1.87,steel);box(x,-.97,0,.33,.49,1.38,navy);for(const z of [-.81,.81])cyl(x,-1.12,z,.09,.13,iron,true,6)}
 part='Motor'
 cyl(-2.18,0,0,.91,2.55,blue)
 circle(40,(_,__,t)=>{box(-2.18,.97*Math.cos(t),.97*Math.sin(t),2.27,.17,.045,blue).rotation.x=t})
 for(const x of [-3.45,-.91]){cyl(x,0,0,1.04,.16,blue);ring(x,0,0,1,.045,blue)}
 cyl(-3.77,0,0,1,.52,navy);cyl(-4.09,0,0,.8,.16,navy,false,48,1)
 for(let j=1;j<9;j++)ring(-4.18,0,0,j*.083,.014,steel)
 cyl(-.72,0,0,.52,.26,navy,false,48,1);bolts(-.8,0,.87,10)
 box(-2.1,1.11,0,1,.4,.83,blue);box(-2.1,1.34,0,1.08,.08,.9,navy);box(-2.1,1.12,.425,.58,.23,.02,steel)
 for(let i=0;i<4;i++)box(-2.1,1.18-i*.04,.439,.44,.012,.006,iron)
 ring(-2.95,1.12,0,.14,.04,steel)
 part='Shaft';cyl(.92,0,0,.145,3.55,steel)
 part='Coupling';for(const x of [-.38,.06]){cyl(x,0,0,.3,.33,steel);cyl(x,0,0,.43,.16,gold)}cyl(-.16,0,0,.38,.25,black);circle(12,(a,b)=>cyl(-.16,a*.34,b*.34,.04,.59,steel,false,6))
 part='Bearings';cyl(1.08,0,0,.47,1.32,navy);box(1.08,-.68,0,.58,.72,.58,blue);cyl(1.08,.48,0,.09,.22,gold,true,6)
 for(const x of [.46,1.69]){cyl(x,0,0,.61,.17,blue);ring(x+.11,0,0,.34,.055,steel);ring(x+.11,0,0,.19,.035,steel);circle(14,(a,b)=>cyl(x+.12,.26*a,.26*b,.05,.1,gold));bolts(x+.12,0,.5,8)}
 part='Impeller';cyl(2.18,0,0,.79,.09,gold);cyl(2.4,0,0,.19,.4,steel)
 circle(7,(_,__,t)=>{const pts=Array.from({length:15},(_,i)=>{const u=i/14,r=.18+.59*u;return new T.Vector3(0,r*Math.cos(t+u*.92),r*Math.sin(t+u*.92))});for(let j=0;j<5;j++)mesh('v'+t,()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.039,7,false),gold,2.24+j*.056,0,0)})
 part='Volute';cyl(2.16,0,0,1.08,.21,blue);cyl(2.5,0,0,1.09,.52,blue);cyl(2.89,0,0,.52,.37,blue,false,64,1.02)
 const pts=Array.from({length:100},(_,i)=>{const t=i/99*6.05-2.95,r=.69+i*.0036;return new T.Vector3(0,r*Math.cos(t),r*Math.sin(t))})
 mesh('spiral',()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts),100,.32,28,false),blue,2.55,0,0)
 ring(2.22,0,0,1.07,.065,navy);bolts(2.79,0,.98);ring(2.88,0,0,.7,.036,blue)
 part='Pipework';cyl(3.42,0,0,.47,.84,blue);cyl(3.84,0,0,.78,.17,blue);cyl(3.94,0,0,.49,.04,steel);cyl(3.965,0,0,.4,.012,black);bolts(3.95,0,.64,12)
 cyl(2.5,1.04,-.66,.34,1.49,blue,true,48,.43);cyl(2.5,1.73,-.66,.64,.16,blue,true);cyl(2.5,1.83,-.66,.38,.05,steel,true);cyl(2.5,1.86,-.66,.3,.01,black,true);bolts(2.5,1.84,.52,8,true)
 return {root,groups,dispose:()=>{geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}}
}
