import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CharacterAppearance } from '../types/game';
import { OUTFITS } from '../data/worldMeta';
import { dampAngle, animateCharacterIdle, animateCharacterWalk, attachPlayerMarker, buildCompositeCharacter, setCharacterSeated } from '../three/characterBuilder';

interface RestaurantScene3DProps {
  currentJobId: string | null;
  appearance: CharacterAppearance;
  onCompleteWork: () => void;
  onExitToCity: () => void;
}

const TASKS = [
  { id: 'orders', label: 'Revisar comandas', hint: 'Mostrador de pedidos', position: [-1.05, 0.95, -0.55] as [number,number,number] },
  { id: 'cook', label: 'Preparar Pad Thai en el wok', hint: 'Estación de cocina', position: [-1.1, 1.48, -1.0] as [number,number,number] },
  { id: 'serve', label: 'Servir platos a los clientes', hint: 'Mesa de comedor', position: [0.8, 1.0, 0.55] as [number,number,number] },
  { id: 'clean', label: 'Limpiar mesas y barra', hint: 'Zona de limpieza', position: [1.45, 0.95, -0.72] as [number,number,number] },
];

export default function RestaurantScene3D({ currentJobId, appearance, onCompleteWork, onExitToCity }: RestaurantScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [notice, setNotice] = useState('Explora Krua Siam y acércate a las estaciones para interactuar.');
  const [paid, setPaid] = useState(false);
  const [floorPattern, setFloorPattern] = useState<'checker'|'marble'|'wood'|'hex'|'terracotta'>('checker');
  const [floorPalette, setFloorPalette] = useState<'bw'|'charcoal'|'cream'|'warm'>('bw');
  const activeJob = currentJobId === 'street_cook' || currentJobId === 'chef_signature';
  const doneRef = useRef(done);
  doneRef.current = done;
  const paidRef = useRef(paid);
  paidRef.current = paid;

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setNotice('No se pudo iniciar la escena 3D en este dispositivo.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E9D8BD');
    scene.fog = new THREE.Fog('#E9D8BD', 13, 28);
    const camera = new THREE.PerspectiveCamera(48, host.clientWidth / Math.max(1,host.clientHeight), 0.1, 80);
    camera.position.set(5.6, 6.2, 8.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1, 0);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.03;
    controls.minDistance = 4.2;
    controls.maxDistance = 13;
    controls.update();

    scene.add(new THREE.HemisphereLight('#FFF4DF', '#79523C', 2.0));
    const sun = new THREE.DirectionalLight('#FFF1D5', 2.3);
    sun.position.set(-4, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024,1024);
    scene.add(sun);

    const mat = (color: string, roughness=0.78, metalness=0.02) => new THREE.MeshStandardMaterial({color,roughness,metalness});
    const wood = mat('#65412D'), dark = mat('#38291F'), cream = mat('#F4E8D4'), terracotta = mat('#B85C38'), tile = mat('#C8A987');

    const floorCanvas=document.createElement('canvas'); floorCanvas.width=512; floorCanvas.height=512;
    const floorCtx=floorCanvas.getContext('2d');
    const palettes={bw:['#F7F7F4','#17191D'],charcoal:['#34383D','#777D83'],cream:['#F1E6D2','#C8B99F'],warm:['#B85C38','#E6B77A']};
    const [floorA,floorB]=palettes[floorPalette];
    if(floorCtx){
      floorCtx.fillStyle=floorA;floorCtx.fillRect(0,0,512,512);
      if(floorPattern==='checker'){
        for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2===0){floorCtx.fillStyle=floorB;floorCtx.fillRect(x*64,y*64,64,64);}
      }else if(floorPattern==='wood'){
        for(let y=0;y<8;y++){floorCtx.fillStyle=y%2?floorB:floorA;floorCtx.fillRect(0,y*64,512,60);floorCtx.strokeStyle='#46372B';floorCtx.lineWidth=3;floorCtx.strokeRect(0,y*64,512,60);for(let x=(y%2)*64;x<512;x+=128){floorCtx.beginPath();floorCtx.moveTo(x,y*64);floorCtx.lineTo(x,y*64+60);floorCtx.stroke();}}
      }else if(floorPattern==='hex'){
        const s=42;for(let y=-1;y<14;y++)for(let x=-1;x<14;x++){const px=x*s*1.5+(y%2)*s*.75,py=y*s*1.73;floorCtx.beginPath();for(let k=0;k<6;k++){const ang=Math.PI/3*k,xx=px+Math.cos(ang)*s*.72,yy=py+Math.sin(ang)*s*.72;k?floorCtx.lineTo(xx,yy):floorCtx.moveTo(xx,yy);}floorCtx.closePath();floorCtx.fillStyle=(x+y)%2?floorB:floorA;floorCtx.fill();floorCtx.strokeStyle='#77716A';floorCtx.lineWidth=3;floorCtx.stroke();}
      }else if(floorPattern==='terracotta'){
        for(let y=0;y<8;y++)for(let x=0;x<4;x++){const px=x*128+(y%2)*64;floorCtx.fillStyle=(x+y)%2?floorB:floorA;floorCtx.fillRect(px+3,y*64+3,122,58);floorCtx.strokeStyle='#75442F';floorCtx.lineWidth=5;floorCtx.strokeRect(px+3,y*64+3,122,58);}
      }else{
        for(let i=0;i<180;i++){const x=(i*97)%512,y=(i*193)%512;floorCtx.fillStyle=i%3===0?floorB:'#A9A9A3';floorCtx.globalAlpha=.45;floorCtx.beginPath();floorCtx.ellipse(x,y,3+(i%8),2+(i%5),i*.3,0,Math.PI*2);floorCtx.fill();}floorCtx.globalAlpha=1;
        floorCtx.strokeStyle='#D5D5D0';floorCtx.lineWidth=5;for(let x=0;x<=512;x+=128){floorCtx.beginPath();floorCtx.moveTo(x,0);floorCtx.lineTo(x,512);floorCtx.stroke();}for(let y=0;y<=512;y+=128){floorCtx.beginPath();floorCtx.moveTo(0,y);floorCtx.lineTo(512,y);floorCtx.stroke();}
      }
    }
    const floorTexture=new THREE.CanvasTexture(floorCanvas);
    floorTexture.wrapS=THREE.RepeatWrapping;floorTexture.wrapT=THREE.RepeatWrapping;floorTexture.repeat.set(2.5,2.2);floorTexture.colorSpace=THREE.SRGBColorSpace;
    const floorMat=new THREE.MeshStandardMaterial({map:floorTexture,roughness:floorPattern==='marble'?.24:.72,metalness:floorPattern==='marble'?.08:.02});
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8,0.18,7),floorMat);
    floor.position.y=-0.1; floor.receiveShadow=true; scene.add(floor);
    const back = new THREE.Mesh(new THREE.BoxGeometry(8,3.2,0.18),cream); back.position.set(0,1.5,-3.45); scene.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.18,3.2,6.8),cream); left.position.set(-3.95,1.5,0); scene.add(left);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.2,0.22,7.2),terracotta); roof.position.set(0,3.18,-0.05); scene.add(roof);
    const beams = new THREE.Group();
    for(let i=0;i<5;i++){const beam=new THREE.Mesh(new THREE.BoxGeometry(0.12,2.9,0.12),wood);beam.position.set(-3.2+i*1.6,1.48,3.1);beams.add(beam);}
    scene.add(beams);

    // Open Thai kitchen and serving counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4,0.92,0.72),wood); counter.position.set(-1.65,0.48,-1.65); counter.castShadow=true; scene.add(counter);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5,0.12,0.8),cream); top.position.set(-1.65,1.0,-1.65); scene.add(top);
    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.85,0.48,0.72),dark); stove.position.set(-2.15,1.28,-2.35); scene.add(stove);
    const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.38,0.28,0.22,20),mat('#30383B',0.28,0.7)); wok.position.set(-2.15,1.62,-2.35); scene.add(wok);
    const flame = new THREE.Mesh(new THREE.TorusGeometry(0.29,0.055,8,18),mat('#E58B35',0.4,0.1)); flame.position.set(-2.15,1.43,-2.35); flame.rotation.x=Math.PI/2; scene.add(flame);

    // Dining furniture and recognizable food props
    const clickable: THREE.Object3D[]=[];
    const stationMats=[mat('#D9A34A'),mat('#D65B35'),mat('#4D9B77'),mat('#6B8FB7')];
    for(const [x,z] of [[0.65,0.85],[2.25,0.65],[0.85,-1.0]] as number[][]){
      const table=new THREE.Mesh(new THREE.BoxGeometry(1.12,0.13,0.82),wood);table.position.set(x,0.92,z);table.castShadow=true;scene.add(table);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,0.82,8),dark);leg.position.set(x,0.48,z);scene.add(leg);
      for(const sx of [-0.43,0.43]){const stool=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.22,0.38,10),terracotta);stool.position.set(x+sx,0.25,z+0.55);scene.add(stool);}
      const plate=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.035,20),cream);plate.position.set(x,1.02,z);scene.add(plate);
      const food=new THREE.Mesh(new THREE.SphereGeometry(0.15,12,10),stationMats[Math.floor(Math.random()*stationMats.length)]);food.scale.set(1.3,0.35,1);food.position.set(x,1.1,z);scene.add(food);
    }

    // Warm lanterns and Thai menu sign
    for(let i=0;i<3;i++){const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,10),new THREE.MeshStandardMaterial({color:'#F5C56B',emissive:'#B66A1B',emissiveIntensity:0.65}));lamp.position.set(-1.8+i*1.8,2.55,0.2);scene.add(lamp);}
    const menu=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.0,0.12),dark);menu.position.set(3.25,1.65,-3.25);scene.add(menu);
    const menuLines=new THREE.Group();for(let i=0;i<4;i++){const line=new THREE.Mesh(new THREE.BoxGeometry(0.68,0.045,0.035),mat(i===0?'#E9B85D':'#EADCC5'));line.position.set(3.25,1.95-i*0.2,-3.17);menuLines.add(line);}scene.add(menuLines);

    // Customers use the game's real avatar builder and existing wardrobe assets.
    const customerLooks: CharacterAppearance[] = [
      { ...appearance, gender: 'female', outfitId: OUTFITS.find(o => o.id === 'out_island')?.id ?? appearance.outfitId, hairStyle: 'long_wave', accessoryId: 'acc_none' },
      { ...appearance, gender: 'male', outfitId: OUTFITS.find(o => o.id === 'out_student')?.id ?? appearance.outfitId, hairStyle: 'short_crop', accessoryId: 'acc_none' },
    ];
    const customers = customerLooks.map((look, index) => {
      const customer = buildCompositeCharacter(look, 0.94, { useRealisticModel: false });
      customer.group.position.set(index === 0 ? 0.7 : 2.3, 0, index === 0 ? 0.18 : -0.02);
      customer.group.rotation.y = index === 0 ? Math.PI * 0.88 : Math.PI * 0.92;
      setCharacterSeated(customer, true);
      scene.add(customer.group);
      return customer;
    });

    // Stations are visible, colored markers attached to the physical work areas.
    TASKS.forEach((task,index)=>{
      const marker=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.24,0.08,18),stationMats[index]);
      marker.position.set(task.position[0],task.position[1]+0.16,task.position[2]);
      marker.userData.taskId=task.id;
      marker.userData.taskLabel=task.label;
      marker.userData.taskHint=task.hint;
      marker.userData.taskIndex=index;
      scene.add(marker); clickable.push(marker);
    });

    // Exit doorway marker
    const door=new THREE.Mesh(new THREE.BoxGeometry(0.95,2.15,0.12),wood);
    door.position.set(3.35,1.05,3.35); door.userData.exitRestaurant=true; scene.add(door); clickable.push(door);
    const doorGlow=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.12,0.16),mat('#E8B85D'));doorGlow.position.set(3.35,2.2,3.35);scene.add(doorGlow);

    // The playable character is the exact same articulated avatar used in the city, park and home.
    const player = buildCompositeCharacter(appearance, 1);
    attachPlayerMarker(player);
    player.group.position.set(0, 0, 2.2);
    scene.add(player.group);

    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
    let target:THREE.Vector3|null=null;
    let pendingTask: string|null=null;
    const onPointer=(event:PointerEvent)=>{
      const rect=renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
      raycaster.setFromCamera(pointer,camera);
      const hits=raycaster.intersectObjects(clickable,false);
      if(hits.length){
        const obj=hits[0].object;
        if(obj.userData.exitRestaurant){onExitToCity();return;}
        const id=String(obj.userData.taskId);
        if(!activeJob){setNotice('Para trabajar aquí, selecciona primero Cocinero de wok nocturno o Chef de cocina contemporánea en Carrera.');return;}
        if(doneRef.current.includes(id)){setNotice('Esta tarea ya está completada. Busca otra estación.');return;}
        pendingTask=id;
        target=new THREE.Vector3(obj.position.x,0,obj.position.z);
        setNotice('Caminando hacia: '+String(obj.userData.taskHint)+'.');
        return;
      }
      const floorHit=raycaster.intersectObject(floor,false)[0];
      if(floorHit){pendingTask=null;target=floorHit.point.clone();target.y=0;target.x=THREE.MathUtils.clamp(target.x,-3.4,3.4);target.z=THREE.MathUtils.clamp(target.z,-2.8,2.8);}
    };
    renderer.domElement.addEventListener('pointerdown',onPointer);
    const keys:Record<string,boolean>={};
    const down=(e:KeyboardEvent)=>{keys[e.code]=true;};
    const up=(e:KeyboardEvent)=>{keys[e.code]=false;};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    let raf=0,alive=true,last=performance.now();
    const animate=()=>{
      if(!alive)return;
      const now=performance.now(),dt=Math.min(0.05,(now-last)/1000);last=now;
      const dx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
      const dz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
      if(dx||dz){target=null;player.group.position.x=THREE.MathUtils.clamp(player.group.position.x+dx*dt*3.0,-3.4,3.4);player.group.position.z=THREE.MathUtils.clamp(player.group.position.z+dz*dt*3.0,-2.8,2.8);player.group.rotation.y=dampAngle(player.group.rotation.y,Math.atan2(dx,dz),10,dt);animateCharacterWalk(player,dt,3.0);}
      else if(target){const delta=target.clone().sub(player.group.position);delta.y=0;if(delta.length()>0.18){delta.normalize();player.group.position.addScaledVector(delta,dt*2.7);player.group.rotation.y=Math.atan2(delta.x,delta.z);animateCharacterWalk(player,dt,2.7);}else {target=null;animateCharacterIdle(player,now/1000,dt);if(pendingTask){const id=pendingTask;pendingTask=null;if(!doneRef.current.includes(id)){setDone(current=>current.includes(id)?current:[...current,id]);const task=TASKS.find(item=>item.id===id);setNotice('Tarea completada: '+(task?.label||'estación')+'.');}}}}
      if(!dx&&!dz&&!target)animateCharacterIdle(player,now/1000,dt);
      controls.update();renderer.render(scene,camera);raf=requestAnimationFrame(animate);
    };
    animate();
    const resize=()=>{if(!host)return;camera.aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};
    window.addEventListener('resize',resize);
    return ()=>{
      alive=false;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);
      window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
      renderer.domElement.removeEventListener('pointerdown',onPointer);
      controls.dispose();scene.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const materials=Array.isArray(obj.material)?obj.material:[obj.material];materials.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
      renderer.dispose();if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
    };
  },[appearance,activeJob,onExitToCity,floorPattern,floorPalette]);

  const allDone=done.length===TASKS.length;
  const claim=()=>{if(!allDone||paid)return;onCompleteWork();setPaid(true);setNotice('Turno completado. El salario se ha enviado al sistema económico del juego.');};

  return <div className="relative h-full min-h-[360px] w-full overflow-hidden bg-[#E9D8BD]">
    <div ref={mountRef} className="absolute inset-0" />
    <div className="pointer-events-none absolute left-3 top-3 max-w-[min(78%,340px)] rounded-2xl bg-[#2E241D]/90 px-3 py-2.5 text-white shadow-lg">
      <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">Bangkok · Krua Siam</div>
      <div className="text-sm font-bold">Restaurante tailandés 3D</div>
      <div className="mt-1 text-[11px] text-white/75">{activeJob?'Turno de cocina · '+done.length+'/4 estaciones':'Visita libre · explora el restaurante'}</div>
    </div>
    <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-2 sm:left-auto sm:w-[330px]">
      <div className="rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-black/10">
        <div className="mb-2 flex items-center justify-between"><span className="text-xs font-bold text-slate-800">Estaciones del turno</span><span className="text-[10px] font-semibold text-slate-500">{done.length}/4</span></div>
        <div className="grid grid-cols-2 gap-1.5">
          {TASKS.map(task=><div key={task.id} className={'rounded-lg px-2 py-1.5 text-[10px] '+(done.includes(task.id)?'bg-emerald-100 text-emerald-800':'bg-slate-100 text-slate-600')}>{done.includes(task.id)?'✓ ':'○ '}{task.label}</div>)}
        </div>
        {activeJob&&<button onClick={claim} disabled={!allDone||paid} className="mt-2 min-h-10 w-full rounded-xl bg-[#A34F2D] px-3 text-xs font-bold text-white disabled:bg-slate-300">{paid?'Turno cobrado':allDone?'Completar turno y cobrar salario':'Completa las cuatro estaciones'}</button>}
      </div>
      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#2E241D]/90 px-3 py-2 text-[11px] text-white">
        <span className="min-w-0 flex-1">{notice}</span>
        <button onClick={onExitToCity} className="shrink-0 rounded-lg bg-white px-3 py-2 font-bold text-[#51301F]">Salir a la ciudad</button>
      </div>
    </div>
    <div className="absolute right-3 top-3 z-10 w-[min(58vw,230px)] rounded-2xl bg-white/95 p-2.5 shadow-xl ring-1 ring-black/10">
      <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-700">Diseño del suelo</div>
      <div className="grid grid-cols-3 gap-1">
        {([['checker','Damero'],['marble','Mármol'],['wood','Madera'],['hex','Hexágonos'],['terracotta','Losas']] as const).map(([id,label])=><button key={id} onClick={()=>setFloorPattern(id)} className={'rounded-lg px-1.5 py-1.5 text-[9px] font-bold '+(floorPattern===id?'bg-[#2E241D] text-white':'bg-slate-100 text-slate-700')}>{label}</button>)}
      </div>
      <div className="mt-2 flex items-center gap-1">
        {([['bw','Blanco/negro'],['charcoal','Gris'],['cream','Crema'],['warm','Cálido']] as const).map(([id,label])=><button key={id} title={label} aria-label={label} onClick={()=>setFloorPalette(id)} className={'h-7 flex-1 rounded-md border-2 '+(floorPalette===id?'border-amber-600':'border-slate-200')} style={{background:id==='bw'?'linear-gradient(90deg,#fff 50%,#17191d 50%)':id==='charcoal'?'linear-gradient(90deg,#34383d 50%,#777d83 50%)':id==='cream'?'linear-gradient(90deg,#f1e6d2 50%,#c8b99f 50%)':'linear-gradient(90deg,#b85c38 50%,#e6b77a 50%)'}} />)}
      </div>
      <div className="mt-1 text-[9px] text-slate-500">Combina cualquier diseño con cada paleta.</div>
    </div>
  </div>;
}
