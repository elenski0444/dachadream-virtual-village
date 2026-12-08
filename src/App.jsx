import React,{useEffect,useMemo,useRef,useState,useCallback} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import houses from './houses.json';

const ASSET='https://raw.githubusercontent.com/elenski0444/dachadream-3d/main/';
const CATALOG='https://dachadream.by/sadoviydom';
const visibleHouses=houses.filter(h=>h.category==='Дома'&&!h.hidden);

function Village({onPick,onHover,focus,season,light}){
 const mount=useRef(null),api=useRef({});
 useEffect(()=>{
  const el=mount.current,scene=new THREE.Scene();
  scene.background=new THREE.Color(light==='night'?'#17262c':light==='evening'?'#e8b995':'#dce9e8');
  scene.fog=new THREE.Fog(scene.background,100,260);
  const camera=new THREE.PerspectiveCamera(43,el.clientWidth/el.clientHeight,.1,400);
  camera.position.set(100,105,135);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.setSize(el.clientWidth,el.clientHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=9;controls.maxDistance=260;controls.target.set(0,1,0);
  scene.add(new THREE.HemisphereLight(0xffffff,0x70806a,light==='night'?.55:1.8));
  const sun=new THREE.DirectionalLight(0xffe4bd,light==='night'?.35:light==='evening'?1.1:2.1);sun.position.set(-50,90,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,300),mat(season==='winter'?'#e6e9e5':season==='autumn'?'#a5a07c':'#8eae78'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  function slab(w,d,x,z,h,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,h/2,z);o.receiveShadow=true;scene.add(o)}
  const asphalt=mat('#555b59'),walk=mat('#c9c4b7');slab(6,210,0,0,.12,asphalt);slab(92,3.5,0,0,.12,asphalt);
  const loader=new GLTFLoader(),pickables=[],ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
  const green=season==='winter'?'#9aa69b':season==='autumn'?'#b5a078':'#7fa66f';
  visibleHouses.forEach(h=>{
   const [x,z]=h.plot;slab(13,15,x,z,.12,mat(green));const fence=mat('#eee7d8');
   for(const side of [-1,1]){slab(.14,15,x+side*6.5,z,1.05,fence);slab(13,.14,x,z+side*7.5,1.05,fence)}
   slab(1.7,4,x,z+5,.08,walk);
   for(const [dx,dz] of [[-5,-5],[5,-5],[-5,5],[5,5]]){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.19,1.4,7),mat('#75543b'));trunk.position.set(x+dx,.7,z+dz);scene.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.15,9,8),mat(season==='autumn'?'#b87943':season==='winter'?'#87968b':'#47794b'));crown.position.set(x+dx,2,z+dz);scene.add(crown)}
   const url=ASSET+h.file.split('/').map(encodeURIComponent).join('/');
   loader.load(url,g=>{const model=g.scene,b=new THREE.Box3().setFromObject(g.scene),center=b.getCenter(new THREE.Vector3());model.position.set(-center.x,-b.min.y,-center.z);model.position.x+=x;model.position.z+=z;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.house=h;pickables.push(o)}});scene.add(model)},undefined,e=>console.error('Ошибка GLB:',h.name,e));
  });
  const hitAt=e=>{const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(mouse,camera);return ray.intersectObjects(pickables,true)[0]};
  const pointer=e=>{const hit=hitAt(e);renderer.domElement.style.cursor=hit?'pointer':'grab';onHover(hit?.object?.userData?.house||null)};
  const click=e=>{const hit=hitAt(e);if(hit?.object?.userData?.house)onPick(hit.object.userData.house)};
  const leave=()=>onHover(null);renderer.domElement.addEventListener('pointermove',pointer);renderer.domElement.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('click',click);
  let raf;const animate=()=>{raf=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)};animate();
  const ro=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});ro.observe(el);api.current={camera,controls};
  return()=>{cancelAnimationFrame(raf);ro.disconnect();renderer.dispose();renderer.domElement.removeEventListener('pointermove',pointer);renderer.domElement.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('click',click);if(el.contains(renderer.domElement))el.removeChild(renderer.domElement)};
 },[season,light,onPick,onHover]);
 useEffect(()=>{if(!focus||!api.current.controls)return;const [x,z]=focus.plot;api.current.controls.target.set(x,1,z);api.current.camera.position.set(x+15,13,z+18)},[focus]);
 return <div className="scene" ref={mount}/>;
}
export default function App(){
 const [selected,setSelected]=useState(null),[hovered,setHovered]=useState(null),[query,setQuery]=useState(''),[showList,setShowList]=useState(false),[season,setSeason]=useState('summer'),[light,setLight]=useState('day');
 const filtered=useMemo(()=>visibleHouses.filter(h=>(h.name+' '+(h.size||'')+' '+(h.thickness||'')).toLowerCase().includes(query.toLowerCase())),[query]);
 const active=hovered||selected,choose=useCallback(h=>{setSelected(h);setHovered(null)},[]);
 return <main><header><a className="brand" href="https://dachadream.by/"><b>D</b><span>DACHA<span>DREAM</span><small>ВИРТУАЛЬНАЯ ВЫСТАВКА</small></span></a><nav><a href={CATALOG}>Каталог домов ↗</a><a href="https://dachadream.by/">DachaDream.by</a></nav></header>
 <section className="intro"><div><label>ВЫБЕРИ СВОЙ ДОМ</label><h1>Посёлок <i>DachaDream</i></h1><p>Прогуляйтесь по виртуальной выставке и рассмотрите настоящие проекты домов из профилированного бруса.</p></div><strong><b>{visibleHouses.length}</b> домов на выставке</strong></section>
 <section className="tools"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти дом или размер"/><button onClick={()=>setShowList(!showList)}>{showList?'Скрыть список':'Все дома'}</button><select value={season} onChange={e=>setSeason(e.target.value)}><option value="summer">Лето</option><option value="autumn">Осень</option><option value="winter">Зима</option></select><select value={light} onChange={e=>setLight(e.target.value)}><option value="day">День</option><option value="evening">Вечер</option><option value="night">Ночь</option></select></section>
 <section className="world"><Village onPick={choose} onHover={setHovered} focus={selected} season={season} light={light}/><div className="hint">ВРАЩАЙТЕ · ПРИБЛИЖАЙТЕ · ВЫБИРАЙТЕ ДОМ</div><button className="reset" onClick={()=>{setSelected(null);setHovered(null)}}>⌖ Общий вид</button>
 {active&&<article className="card"><button className="close" onClick={()=>{setSelected(null);setHovered(null)}}>×</button><label>ДОМ ИЗ БРУСА · DACHA DREAM</label><h2>{active.name}</h2><div className="spec">{active.size&&<div><small>ГАБАРИТЫ</small><b>{active.size}</b></div>}{active.thickness&&<div><small>ТОЛЩИНА СТЕН</small><b>{active.thickness}</b></div>}{(active.specs||[]).map(([v,k],i)=><div key={i}><small>{k.toUpperCase()}</small><b>{v}</b></div>)}</div><a className="cta" href={active.url||CATALOG} target="_blank" rel="noreferrer">Подробнее о доме ↗</a></article>}
 {showList&&<aside className="list"><h3>Дома на выставке</h3>{filtered.map(h=><button key={h.id} onClick={()=>choose(h)}><span><b>{h.name}</b><small>{h.size||'Размер не указан'}</small></span>↗</button>)}{filtered.length===0&&<p>Ничего не найдено</p>}</aside>}</section>
 <footer>© DachaDream · Виртуальная выставка <span>Только дома из основного 3D-каталога</span></footer></main>;
}