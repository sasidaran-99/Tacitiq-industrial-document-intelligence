import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {buildPump,parts,type Part} from './pumpModel'
type Props={selected:Part|null,select:(p:Part)=>void,explode?:boolean,transparent?:boolean,isolate?:boolean,running?:boolean,rpm?:number,vibration?:number,temp?:number,thermal?:boolean,view?:string,reset?:number,low?:boolean,hero?:boolean}
const offsets:Record<Part,number[]>={Motor:[-2,0,0],Coupling:[-1.4,.4,0],Bearings:[-.65,1,0],Shaft:[0,0,0],Impeller:[.75,.35,0],Volute:[2.3,0,0],Pipework:[3.7,.8,0],Base:[0,-.55,0]}
export default function Scene(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props),[failed,fail]=useState(false)
 latest.current=props
 useEffect(()=>{
 const el=host.current!;if(!el)return
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{fail(true);return}
 const canvas=renderer.domElement;el.append(canvas);canvas.setAttribute('aria-label','Interactive centrifugal pump. Drag to orbit, wheel to zoom, right drag to pan.')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.05,160),controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=55
 const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer),map=pm.fromScene(env,.04)
 scene.environment=map.texture;scene.environmentIntensity=1.1;env.dispose();pm.dispose()
 const key=new T.DirectionalLight(0xfff4de,2.3);key.position.set(4,7,4)
 const rim=new T.DirectionalLight(0x80caff,3);rim.position.set(-3,4,-5)
 const pump=buildPump(),grid=new T.GridHelper(34,34,0x32506a,0x21354b);grid.position.y=-1.82
 scene.add(pump.root,key,rim,grid)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24
 const ray=new T.Raycaster(),pointer=new T.Vector2(),start=new T.Vector2(),reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let hover:Part|null=null,frame=0,prev=0,spread=0,angle=0,pose='',style='',visible=true
 const resize=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);pose=''});resize.observe(el)
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting});observer.observe(el)
 function hit(e:PointerEvent){const b=canvas.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(pointer,camera);return ray.intersectObjects(pump.root.children.filter(g=>g.visible),true).find(h=>!(latest.current.transparent&&h.object.userData.part==='Volute'))?.object.userData.part as Part|undefined}
 canvas.onpointerdown=e=>start.set(e.clientX,e.clientY)
 canvas.onpointermove=e=>{hover=hit(e)??null;canvas.style.cursor=hover?'pointer':'grab';canvas.title=hover??'Drag to orbit';if(latest.current.hero&&!e.buttons&&!reduce.matches)pump.root.rotation.y=pointer.x*.09}
 canvas.onpointerleave=()=>{hover=null}
 canvas.onpointerup=e=>{const p=hit(e);if(p&&start.distanceTo(new T.Vector2(e.clientX,e.clientY))<5)latest.current.select(p)}
 const lost=()=>fail(true);canvas.addEventListener('webglcontextlost',lost)
 const v=new T.Vector3(),dir=new T.Vector3()
 function draw(now:number){
 frame=requestAnimationFrame(draw);if(!visible||document.hidden)return
 const p=latest.current,dt=Math.min(.05,(now-prev)/1000)
 if(dt<(p.low?1/24:1/60)-.001)return
 prev=now
 const next=[p.view,p.reset,p.explode,p.isolate,p.isolate?p.selected:''].join('/')
 if(next!==pose){pose=next
 const views:Record<string,number[]>={Front:[0,0,1],Side:[1,0,0],Top:[0,1,.001],Iso:[.82,.48,1.25]}
 const distance=(p.isolate?7:p.explode?16:10.7)*Math.max(1,1.38/camera.aspect)
 controls.target.set(p.explode?.7:0,0,0)
 if(p.isolate&&p.selected)new T.Box3().setFromObject(pump.groups[p.selected]).getCenter(controls.target)
 camera.position.fromArray(views[p.view??'Iso']).normalize().multiplyScalar(distance).add(controls.target);controls.update()}
 const nextStyle=[hover,p.selected,p.transparent,p.isolate,p.low,p.thermal,p.temp].join('/')
 if(style!==nextStyle){style=nextStyle;renderer.setPixelRatio(Math.min(devicePixelRatio,p.low?1:1.7))
 for(const name of parts){const group=pump.groups[name];group.visible=!p.isolate||name===p.selected
 group.traverse(o=>{if(o instanceof T.Mesh){const m=o.material as T.MeshStandardMaterial;const ghost=!!p.transparent&&['Volute','Pipework'].includes(name);m.transparent=ghost;m.opacity=ghost?.14:1;m.depthWrite=!ghost;m.emissive.setHex(p.thermal&&name==='Bearings'?(p.temp!>80?0xcf3011:0x854111):name===p.selected?0x064c77:name===hover?0x123552:0);m.needsUpdate=true}})}}
 spread=T.MathUtils.damp(spread,p.explode?1:0,reduce.matches?10000:6,dt)
 for(const name of parts)pump.groups[name].position.fromArray(offsets[name]).multiplyScalar(spread)
 grid.position.y=-1.82-spread*.55
 if(p.running&&!reduce.matches){angle+=dt*(p.rpm??0)*.002;for(const n of ['Impeller','Coupling','Shaft'] as const)pump.groups[n].rotation.x=angle;pump.root.position.y=Math.sin(angle*9)*(p.vibration??0)*.004}
 controls.update();renderer.render(scene,camera)
 const label=el.querySelector<HTMLElement>('.pin'),axis=el.querySelector<HTMLElement>('.axis')
 if(label&&p.selected){new T.Box3().setFromObject(pump.groups[p.selected]).getCenter(v).project(camera);label.style.left=Math.max(17,Math.min(83,(v.x+1)*50))+'%';label.style.top=Math.max(16,Math.min(86,(1-v.y)*50))+'%'}
 if(axis){camera.getWorldDirection(dir);axis.textContent='XYZ   '+[dir.x,dir.y,dir.z].map(x=>x.toFixed(1)).join(' / ')}
 }
 frame=requestAnimationFrame(draw)
 return()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();controls.dispose();pump.dispose();grid.dispose();map.dispose();renderer.dispose();canvas.removeEventListener('webglcontextlost',lost);renderer.forceContextLoss();canvas.remove()}
 },[])
 return <div className="scene" ref={host}>{failed?<p role="alert">WebGL unavailable. Use the component index for technical descriptions.</p>:<>{props.selected&&<span className="pin">{props.selected}</span>}<small className="axis"/></>}</div>
}
