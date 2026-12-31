import * as T from 'three';
import {buildParts,makeActor,bone,applyArm,V} from './models.js';
import {initPhysics,WEAPONS,Q} from './physics.js';
import {READY,dragAim,followAim,weaponPose} from './control.js';
import {SCALE} from './castle/pose.js';
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),UP=V(0,1,0);
async function start(){
 const view=$('viewport'),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0x333a36);view.append(renderer.domElement);
 const scene=new T.Scene;scene.background=new T.Color(0x353b36);scene.add(new T.HemisphereLight(0xc6d2df,0x58604c,2.1));let light=new T.DirectionalLight(0xffe4b6,2.6);light.position.set(-4,7,3);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.2,far:18});light.shadow.bias=-.0006;scene.add(light);
 const floor=new T.Mesh(new T.PlaneGeometry(28,28),new T.MeshStandardMaterial({color:0x777a6c,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const grid=new T.GridHelper(14,28,0x64685e,0x686c61);grid.position.y=.004;scene.add(grid);
 const ring=new T.Mesh(new T.RingGeometry(2.75,2.77,96),new T.MeshBasicMaterial({color:0xc4b38a,transparent:true,opacity:.5,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.012;scene.add(ring);
 const camera=new T.OrthographicCamera(-4,4,3,-3,.1,55);let angle=57,zoom=5.4;
 function cam(){let asp=innerWidth/innerHeight,h=zoom/2;camera.left=-h*asp;camera.right=h*asp;camera.top=h;camera.bottom=-h;let r=angle*Math.PI/180;camera.position.set(0,Math.sin(r)*10,Math.cos(r)*10);camera.lookAt(0,.72,.45);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
 addEventListener('resize',cam);cam();$('angle').oninput=()=>{angle=+$('angle').value;$('angleValue').textContent=angle+'°';cam()};
 const parts=buildParts(),player=makeActor(scene,parts,false),enemy=makeActor(scene,parts,true),lab=await initPhysics();let weaponKind='sword',weaponMesh,debugWeapon,debugParts=[],debug=false;player.a.stableCombat=true;
 const weaponMaterial=new T.MeshStandardMaterial({vertexColors:true,metalness:.65,roughness:.39});const debugMat=new T.MeshBasicMaterial({color:0x91e9b4,wireframe:true,transparent:true,opacity:.55,depthTest:false});
 const hitMarker=new T.Mesh(new T.SphereGeometry(.075,12,8),new T.MeshBasicMaterial({color:0xffd18a,depthTest:false}));hitMarker.visible=false;scene.add(hitMarker);
 // A line shows the requested weapon pose in debug mode, separately from actual simulated pose.
 const aimLine=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:0xffcf8d,depthTest:false}));aimLine.visible=false;scene.add(aimLine);
 const armMarker=new T.Mesh(new T.SphereGeometry(.038,12,8),new T.MeshBasicMaterial({color:0xe4c98c,depthTest:false}));armMarker.renderOrder=5;scene.add(armMarker);
 const cursorMarker=new T.Mesh(new T.RingGeometry(.047,.057,24),new T.MeshBasicMaterial({color:0xf8e4b2,side:T.DoubleSide,depthTest:false}));cursorMarker.renderOrder=6;scene.add(cursorMarker);
 let currentArm=null,attack=false,lastX=0,lastY=0,aim={...READY},actualAim={...READY},keys=new Set,time=0,noticeTimer=3,hitTimer=0,reaction=0,reactionPart='torso',paused=false;
 function show(s,d=2){$('notice').textContent=s;$('notice').classList.add('show');noticeTimer=d}
 function targetPose(){return weaponPose(player,weaponKind,attack?aim:player.a.mv?actualAim:READY)}
 function desiredArm(){return targetPose().arm.elbow}
 function clearDebug(){for(let x of debugParts){scene.remove(x.mesh);x.mesh.geometry.dispose()}debugParts=[];}
 function rebuildDebug(){clearDebug();for(let p of lab.parts.values()){let geom=p.half>0?new T.CapsuleGeometry(p.r,p.half*2,4,10):new T.SphereGeometry(p.r,12,8);let mesh=new T.Mesh(geom,debugMat);mesh.visible=debug;mesh.renderOrder=4;scene.add(mesh);debugParts.push({p,mesh})}}
 function choose(kind){weaponKind=kind;if(weaponMesh)scene.remove(weaponMesh);if(debugWeapon){scene.remove(debugWeapon);debugWeapon.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}
 const w=WEAPONS[kind];weaponMesh=new T.Mesh(parts[w.key],weaponMaterial);weaponMesh.castShadow=true;scene.add(weaponMesh);
 attack=false;Object.assign(aim,READY);Object.assign(actualAim,READY);player.a.aimTwist=-actualAim.sweep*.18;player.pose();const t=targetPose();currentArm=t;applyArm(player,t.arm);lab.makeWeapon(kind,t.grip,t.q,true);debugWeapon=new T.Group();for(let s of w.shape){const m=new T.Mesh(new T.BoxGeometry(...s.half.map(x=>x*2)),new T.MeshBasicMaterial({wireframe:true,color:0xf1c36b,depthTest:false,transparent:true,opacity:.7}));m.position.set(...s.at);debugWeapon.add(m)}debugWeapon.visible=debug;scene.add(debugWeapon);
 document.querySelectorAll('[data-weapon]').forEach(e=>e.classList.toggle('sel',e.dataset.weapon===kind));}
 function reset(){Object.assign(player.a,{x:0,z:1.12,y:0,yaw:Math.PI,mv:0,phase:0});Object.assign(enemy.a,{x:0,z:0,y:0,yaw:0,fall:0,ouch:0,stag:0,dead:false});Object.assign(aim,READY);Object.assign(actualAim,READY);attack=false;reaction=0;hitTimer=0;keys.clear();player.pose();enemy.pose();lab.makeTarget(enemy.a.j,SCALE*enemy.a.size);lab.reset();rebuildDebug();choose(weaponKind);show('左鍵揮動整條右臂 · 武器固定正握',3)}
 function toggleDebug(){debug=!debug;$('debug').classList.toggle('sel',debug);aimLine.visible=debug;debugWeapon.visible=debug;for(let o of debugParts)o.mesh.visible=debug}
 $('debug').onclick=toggleDebug;$('reset').onclick=reset;document.querySelectorAll('[data-weapon]').forEach(b=>b.onclick=()=>choose(b.dataset.weapon));
 const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;attack=true;Object.assign(aim,actualAim);lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);e.preventDefault()});canvas.addEventListener('pointermove',e=>{if(!attack)return;let dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;dragAim(aim,dx,dy,zoom/innerHeight,player.a.yaw,camera.quaternion,e.shiftKey)});addEventListener('pointerup',e=>{if(e.button===0)attack=false});canvas.addEventListener('pointercancel',()=>attack=false);canvas.addEventListener('lostpointercapture',()=>attack=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+Math.sign(e.deltaY)*.4,3.3,9);cam()},{passive:false});
 addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(!e.repeat){if(k==='r')reset();if(k==='c')toggleDebug();if(k==='1')choose('sword');if(k==='2')choose('axe');if(k==='3')choose('mace')}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{attack=false;keys.clear()});
 function simulation(dt){time+=dt;noticeTimer-=dt;if(noticeTimer<=0)$('notice').classList.remove('show');
 let a=player.a,dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let m=Math.hypot(dx,dz);if(m){a.x=clamp(a.x+dx/m*1.25*dt,-2.6,2.6);a.z=clamp(a.z+dz/m*1.25*dt,-2.2,2.6)}
 let sep=V(a.x-enemy.a.x,0,a.z-enemy.a.z),dist=sep.length();if(dist<.49&&dist>0){sep.multiplyScalar(.49/dist);a.x=enemy.a.x+sep.x;a.z=enemy.a.z+sep.z}
 let target=Math.atan2(enemy.a.x-a.x,enemy.a.z-a.z),delta=Math.atan2(Math.sin(target-a.yaw),Math.cos(target-a.yaw));// Movement is a pure translation: never steer the body/weapon toward the enemy during a walk or a held swing.
 if(!m&&!attack)a.yaw+=delta*Math.min(1,12*dt);a.mv=m?1:0;a.phase+=m*dt*10;a.t=time;if(attack||!m)followAim(actualAim,attack?aim:READY,dt,attack);a.aimTwist=-actualAim.sweep*.18;player.pose();
 reaction=Math.max(0,reaction-dt*2.2);enemy.a.t=time;enemy.a.ouch=reaction;enemy.a.ouchAt=reactionPart;enemy.a.jolt=.5;enemy.a.fall=lab.hp===0?Math.min(1,enemy.a.fall+dt*2):0;enemy.pose();lab.updateTarget(enemy.a.j,SCALE*enemy.a.size);
 const p=weaponPose(player,weaponKind,actualAim);currentArm=p;applyArm(player,p.arm);const hit=lab.stepControlled(p.grip,p.q,attack,dt);if(hit){reaction=.99;reactionPart=hit.id.startsWith('head')?'head':hit.id.startsWith('shin')||hit.id.startsWith('thigh')||hit.id.startsWith('foot')?'leg':hit.id==='torso'?'torso':'arm';hitTimer=.32;hitMarker.position.copy(hit.point);show(hit.label+' · −'+hit.damage+' HP',1.1);if(lab.hp===0)show('訓練完成 · R 再戰',4)}hitTimer=Math.max(0,hitTimer-dt);
 }
 function draw(){const b=lab.weapon,pos=V(b.translation().x,b.translation().y,b.translation().z),q=Q(b.rotation());weaponMesh.position.copy(pos);weaponMesh.quaternion.copy(q);debugWeapon.position.copy(pos);debugWeapon.quaternion.copy(q);player.draw(q,currentArm?.upperQ);enemy.draw();
 for(let {p,mesh} of debugParts){let x=p.body.translation();mesh.position.set(x.x,x.y,x.z);mesh.quaternion.copy(Q(p.body.rotation()))}
 let actualArm=bone(player.a,6),goal=desiredArm();armMarker.position.copy(actualArm);cursorMarker.position.copy(goal);cursorMarker.quaternion.copy(camera.quaternion);cursorMarker.visible=attack||debug;aimLine.geometry.attributes.position.setXYZ(0,...actualArm.toArray());aimLine.geometry.attributes.position.setXYZ(1,...goal.toArray());aimLine.geometry.attributes.position.needsUpdate=true;hitMarker.visible=hitTimer>0;hitMarker.scale.setScalar(.75+hitTimer);
 $('hp').textContent=lab.hp+' / 100';$('hpbar').style.width=lab.hp+'%';$('hits').textContent=lab.hits;$('part').textContent=lab.lastHit?.label??'—';$('dmg').textContent=lab.lastHit?.damage??'—';$('speed').textContent=lab.tipSpeed.toFixed(1);$('pitch').textContent='右臂抬舉 '+Math.round(actualAim.raise*180/Math.PI)+'°';renderer.render(scene,camera)}
 reset();let last=performance.now(),acc=0;
 function frame(now){acc+=Math.min(.05,(now-last)/1000);last=now;while(acc>=1/120){if(!paused)simulation(1/120);acc-=1/120}draw();requestAnimationFrame(frame)}
 function screen(v){let p=v.clone().project(camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}
 // Explicit read-only state hook for browser regression tests.
 window.__iron={state:()=>({hp:lab.hp,hits:lab.hits,part:lab.lastHit?.id,attack,end:lab.endPoint().toArray(),armTarget:desiredArm().toArray(),armScreen:screen(bone(player.a,6)),handScreen:screen(bone(player.a,8)),endScreen:screen(lab.endPoint()),targetScreen:screen(bone(enemy.a,1)),kind:weaponKind,debug,parts:lab.parts.size,weaponPosition:weaponMesh.position.toArray(),weaponQuaternion:weaponMesh.quaternion.toArray(),hand:bone(player.a,8).toArray(),gripError:bone(player.a,8).distanceTo(weaponMesh.position),forearmError:V(0,0,1).applyQuaternion(weaponMesh.quaternion).distanceTo(bone(player.a,8).sub(bone(player.a,6)).normalize()),elbow:bone(player.a,6).toArray(),armAngles:{...actualAim},armAnglesTarget:{...aim},elbowFlex:currentArm?.flex,playerPosition:[player.a.x,player.a.y,player.a.z],bodyYaw:player.a.yaw,head:bone(player.a,2).toArray(),shoulder:bone(player.a,4).toArray()}),version:'0.8'};
 requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);$('error').hidden=false;$('error').textContent='無法啟動 3D 場景：'+e.message});
