import * as T from 'three';
// Makes an orc out of a strong man: a yoke of muscle for shoulders, arms like an ape's, claws.
const near=(a,s)=>Math.exp(-a*a/(s*s)),ramp=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
/** Arms are this much longer than a man's, and hide that much more behind them. */
export const BRUTE={arm:1.27,build:1.42,hand:1.55,head:1.10};
const SKIN=new T.Color(0x77834b),pale=h=>{const c=new T.Color(h);return new T.Color(c.r/SKIN.r,c.g/SKIN.g,c.b/SKIN.b)};
/** Normals that run smoothly over shared corners. */
function smooth(g){
 g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,sum=new Map,key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join();
 for(let i=0;i<p.count;i++){const k=key(i),v=sum.get(k)??new T.Vector3;sum.set(k,v.add(new T.Vector3().fromBufferAttribute(n,i)))}
 for(let i=0;i<p.count;i++){const v=sum.get(key(i)).clone().normalize();n.setXYZ(i,v.x,v.y,v.z)}return g;
}
function bend(source,f){const g=source.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...f(p.getX(i),p.getY(i),p.getZ(i)));return smooth(g)}
/** Filth, scars and old burns on the hide. dark(x,y,z): 0..1, where it is black. Only where the skin is: cloth and leather stay. */
function grime(g,dark,skin=()=>true){
 const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(!skin(x,y,z))continue;
  const n=Math.sin(x*43+y*17)*Math.sin(z*51-y*23)+.5*Math.sin(y*61+x*29+z*37),k=(.80+.20*n)*(1-.72*Math.min(1,dark(x,y,z)+Math.max(0,n-.75)*.9));c.setXYZ(i,c.getX(i)*k*(1+.10*n),c.getY(i)*k,c.getZ(i)*k*(1-.1*n))}return g;
}
/** Spikes of bone: [foot, direction, length, radius]. squash: undoes the stretching of the part along y. */
function spikes(list,squash=1){return list.map(([at,way,l,r],k)=>{const g=new T.ConeGeometry(r,l,6).translate(0,l*.38,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...way).normalize())).scale(1,squash,1).translate(...at),p=g.attributes.position,c=new Float32Array(p.count*3),base=pale(0x4d3c22),tip=pale(0xb9a77c),q=new T.Vector3;for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);q.x-=at[0];q.y=(q.y-at[1])/squash;q.z-=at[2];base.clone().lerp(tip,ramp(q.length(),l*.1,l)).toArray(c,i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));return g})}
/** An open hand, hooked and ready to tear. The wrist is the origin, the fingers reach along -y; side: where its outside is. */
function claw(side,merge){
 const one=(g,c)=>{const n=g.attributes.position.count,k=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(k,i*3);g.setAttribute('color',new T.BufferAttribute(k,3));return g},hide=new T.Color(.36,.36,.36),nail=pale(0x2a2118),L=[];
 const stick=(a,b,r0,r1,c,n=7)=>{const v=b.clone().sub(a),g=new T.CylinderGeometry(r1,r0,v.length(),n,1).translate(0,v.length()/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())).translate(...a.toArray());L.push(one(g,c))},ball=(p,r)=>L.push(one(new T.SphereGeometry(r,8,6).translate(...p.toArray()),hide));
 L.push(one(new T.SphereGeometry(1,12,9).scale(.027,.052,.044).translate(0,-.035,.004),hide));
 const finger=(p,dirs,r)=>{let a=new T.Vector3(...p);dirs.forEach(([x,y,z,l],i)=>{const b=a.clone().add(new T.Vector3(x,y,z).normalize().multiplyScalar(l)),last=i===dirs.length-1;ball(a,r*(1.12-.1*i));stick(a,b,last?r*.8:r,last?.0005:r*.88,last?nail:hide);a=b})};
 for(let i=0;i<4;i++){const z=.033-i*.022,s=(1.5-i)*.16;finger([0,-.072+Math.abs(i-1.2)*.006,z],[[side*.15,-1,s,.040-.003*i],[-side*.45,-1,s*.7,.032],[-side*1.3,-.9,0,.040]],.0105)}
 finger([-side*.012,-.022,.036],[[-side*.5,-.6,1,.036],[-side*.7,-1,.3,.028],[-side*1,-.9,-.3,.034]],.0115);return merge(L);
}
export function makeBrute(P,merge){
 const arm=y=>1.38+.62*near(y-.12,.24)+.20*near(y-.58,.2),fore=y=>1.42+.50*near(y-.30,.26)+.42*ramp(y,.55,1);
 P.b_arm=grime(bend(P.f_arm_b,(x,y,z)=>[x*arm(y),y<.02?y-.10*(1-Math.min(1,Math.hypot(x,z)/.06)):y,z*arm(y)]),(x,y)=>.35*ramp(y,.7,1.1));
 // Black to the elbow, as if it had reached into a fire; a spur of bone at the elbow.
 P.b_fore=merge([grime(bend(P.f_fore_b,(x,y,z)=>[x*fore(y),y,z*fore(y)]),(x,y)=>.35+.6*ramp(y,.1,.8)),...spikes([[[0,.05,-.045],[0,-.7,-1],.11,.024]],1/.48)]);
 // The chest spreads towards the shoulders, and a yoke of muscle climbs from there to the skull.
 const trunk=bend(P.f_torso_b,(x,y,z)=>{const up=ramp(y,.40,.80),ax=Math.abs(x),yoke=ramp(y,.82,.97)*near(ax-.10,.10);return [x*(1+.34*up),y+yoke*(z>0?.10:.22),z*(1+.30*up)-(z<0?.045*near(y-.84,.2):0)]});
 grime(trunk,(x,y,z)=>.25*ramp(y,.86,1.05)+.35*near(y-.42,.1)+(z<0?.3:0),(x,y)=>y>.16);
 // Bone breaks through the shoulders, more on one side than on the other.
 P.b_torso=merge([trunk,...spikes([-1,1].flatMap(s=>{const k=s>0?1.35:1;return [[[s*.19,1.02,-.06],[s*.5,1,-.5],.17*k,.027*k],[[s*.262,.95,-.05],[s*1,.9,-.4],.21*k,.032*k],[[s*.115,1.05,-.10],[s*.25,.8,-1],.15*k,.023*k]]}).concat([[[0,.90,-.17],[0,.5,-1],.15,.026],[[0,.74,-.165],[0,.4,-1],.12,.024],[[0,.58,-.14],[0,.3,-1],.09,.02]]),1/.52)]);
 for(const k of ['L','R']){P['b_hand'+k]=grime(P['f_hand'+k].clone(),()=>.95);P['b_claw'+k]=claw(k==='L'?1:-1,merge)}
}
