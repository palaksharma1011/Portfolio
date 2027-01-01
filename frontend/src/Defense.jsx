import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'

export default function Defense(){
  const box=useRef(), attack=useRef(()=>{})
  const [count,setCount]=useState({ok:0,blocked:0})
  useEffect(()=>{
    const el=box.current, scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(45,1,.1,50)
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true})
    r.setPixelRatio(Math.min(devicePixelRatio,2)); el.appendChild(r.domElement)
    const g=new THREE.Group(); scene.add(g); g.rotation.x=.3
    const wire=(geo,color,opacity=1)=>new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity}))
    // the protected data: a stack of server blades
    const slab=new THREE.BoxGeometry(1.2,.3,.9), steel=new THREE.MeshStandardMaterial({color:0x8f73ff,metalness:.5,roughness:.35})
    ;[-.42,0,.42].forEach(y=>{const s=new THREE.Mesh(slab,steel);s.position.y=y;const led=new THREE.Mesh(new THREE.SphereGeometry(.05),new THREE.MeshBasicMaterial({color:0xffd000}));led.position.set(.4,y,.47);g.add(s,led)})
    const shield=wire(new THREE.IcosahedronGeometry(1.8,2),0x8f73ff,.25); g.add(shield)
    const light=new THREE.DirectionalLight(0xffffff,2.5); light.position.set(3,4,5); scene.add(light,new THREE.AmbientLight(0xffffff,.6))
    const cube=new THREE.BoxGeometry(.16,.16,.16), spike=new THREE.TetrahedronGeometry(.2)
    const good=new THREE.MeshBasicMaterial({color:0xffd000}), bad=new THREE.MeshBasicMaterial({color:0xff3355})
    let packets=[], flash=0, frame=0, id, drag=null
    const spawn=evil=>{const m=new THREE.Mesh(evil?spike:cube,evil?bad:good)
      const dir=new THREE.Vector3().randomDirection(); m.position.copy(dir).multiplyScalar(4+Math.random())
      g.add(m); packets.push({m,dir,evil,v:-.025})}
    attack.current=()=>{for(let i=0;i<12;i++)spawn(true)}
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches
    const down=e=>{drag=[e.clientX,e.clientY]}, up=()=>{drag=null}
    const move=e=>{if(!drag)return;g.rotation.y+=(e.clientX-drag[0])*.008;g.rotation.x+=(e.clientY-drag[1])*.008;drag=[e.clientX,e.clientY]}
    el.addEventListener('pointerdown',down);addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('pointermove',move)
    const size=()=>{const w=el.clientWidth,h=el.clientHeight;r.setSize(w,h);cam.aspect=w/h;cam.position.z=w<h?10:8;cam.updateProjectionMatrix()}
    addEventListener('resize',size);size()
    const tick=()=>{
      if(!still){if(++frame%35===0)spawn(Math.random()<.35); if(!drag)g.rotation.y+=.003}
      let ok=0,blocked=0
      packets=packets.filter(p=>{
        p.m.position.addScaledVector(p.dir,p.v); p.m.rotation.x+=.08
        const d=p.m.position.length()
        if(p.evil&&p.v<0&&d<1.85){p.v=.09;flash=1;blocked++}
        const gone=(!p.evil&&d<.7)||d>5.5
        if(gone){g.remove(p.m);if(!p.evil)ok++}
        return !gone})
      if(ok||blocked)setCount(c=>({ok:c.ok+ok,blocked:c.blocked+blocked}))
      flash*=.9; shield.material.opacity=.22+flash*.6; shield.material.color.set(flash>.25?0xff3355:0x8f73ff)
      r.render(scene,cam); id=requestAnimationFrame(tick)}
    tick()
    return ()=>{cancelAnimationFrame(id);el.removeEventListener('pointerdown',down);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);removeEventListener('pointermove',move);removeEventListener('resize',size);r.dispose();el.innerHTML=''}
  },[])
  return <div className="defense"><div ref={box} className="canvas" role="img" aria-label="A shield lets trusted data reach a server and blocks attacks"/>
    {/* <p><span className="key ok">Trusted requests allowed: {count.ok}</span> <span className="key no">Attacks blocked: {count.blocked}</span></p>
    <button className="ghost" onClick={()=>attack.current()}>Launch an attack</button><p>Drag to look around. Nothing gets in without being verified.</p> */}
    </div>
}
