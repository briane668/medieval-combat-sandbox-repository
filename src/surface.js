import * as T from 'three';
// What things are made of: steel, hide, quilted cloth, leather, wood. Worked out per pixel from the place on the part,
// so no picture files are needed, it follows every movement, and wounds (torn.js) cut through it.
// Each kind sets the colour, `sH` (height in metres, for the bumps), `sR` (roughness) and `sM` (metal).
const NOISE=`float gh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gf(vec3 p){return gn(p)*.55+gn(p*2.3+7.)*.3+gn(p*5.1+3.)*.15;}
float sH=0.,sR=.8,sM=0.;`;
// fine(f): 1 up close, 0 where a pattern of f waves per metre is smaller than a pixel and would only flicker.
const FINE=`float fine(float f){return 1.-smoothstep(.3,.8,length(fwidth(vRaw))*f);}`;
const METAL=`float age=gf(p*9.),pit=(gn(p*85.)-.5)*fine(85.),cut=smoothstep(.74,.82,gn(vec3(dot(p,vec3(.7,.6,.2))*150.,dot(p,vec3(-.6,.7,.1))*8.,p.z*12.)))*fine(150.);`;
const KINDS={
 steel:`${METAL}
float rust=smoothstep(.60,.80,age+pit*.25);c*=mix(.74,1.16,gf(p*23.+4.));c=mix(c,vec3(.085,.038,.018),rust*.85);c+=cut*.10;
sH=gn(p*13.)*.0022+pit*.0004-cut*.0003;sR=.24+.30*age+rust*.34+cut*.1;sM=.92*(1.-rust*.75);`,
 // Wrinkles run across the limb; warts and boils sit in patches; old bruises and dirt between them.
 hide:`float mott=gf(p*6.),bend=gn(p*8.)*1.6,line=gn(vec3(p.x*9.,p.y*62.+bend*5.,p.z*9.)),crease=smoothstep(.56,.80,line)*smoothstep(.35,.62,gn(p*7.+40.)),patchy=smoothstep(.42,.66,gn(p*6.5+9.)),wart=smoothstep(.66,.90,gn(p*46.+9.))*patchy,pore=(gn(p*95.)-.5)*fine(95.),sore=smoothstep(.56,.76,gf(p*5.+31.));
c*=mix(.50,1.36,smoothstep(.22,.78,mott))*(1.+pore*.45);c=mix(c,c*vec3(1.55,.78,.62),sore*.7);c=mix(c,c*vec3(.60,.66,.74),smoothstep(.55,.78,gf(p*4.+51.))*.7);c*=1.-crease*.42;c=mix(c,c*1.4+vec3(.022,.016,.004),wart*.75);
sH=wart*.0030-crease*.0020+gf(p*19.)*.0042+pore*.0009;sR=.42+.36*gn(p*12.+5.)+crease*.1-sore*.08;`,
 skin:`float pore=(gn(p*95.)-.5)*fine(95.);c*=mix(.84,1.12,gf(p*14.))*(1.+pore*.12);c=mix(c,c*vec3(.62,.55,.48),smoothstep(.55,.8,gf(p*17.+5.))*.5);sH=pore*.0004+gn(p*30.)*.0005;sR=.62;`,
 quilt:`float turn=atan(p.x,p.z),seam=abs(sin(turn*6.)),knot=smoothstep(.90,1.,sin(p.y*95.))*(1.-smoothstep(.1,.3,seam)),thread=sin(turn*56.)*sin(p.y*560.)*fine(170.);
c*=mix(.66,1.18,smoothstep(0.,.5,seam))*mix(.76,1.16,gf(p*8.))*(1.+thread*.10);c=mix(c,vec3(.085,.060,.038),smoothstep(.50,.78,gf(p*6.+13.))*.6);c*=1.-knot*.4;
sH=sqrt(seam)*.0045+gn(p*20.)*.0014+thread*.0003;sR=.93;`,
 rag:`float turn=atan(p.x,p.z),thread=sin(turn*34.)*sin(p.y*330.)*fine(110.),pull=gn(vec3(p.x*34.,p.y*9.,p.z*34.));
c*=mix(.60,1.25,gf(p*7.))*(1.+thread*.05)*mix(.66,1.14,pull);c=mix(c,vec3(.040,.028,.018),smoothstep(.50,.72,gf(p*5.+17.))*.65);
sH=pull*.0050+thread*.0002+gn(p*17.)*.0015;sR=.96;`,
 leather:`float grain=(gn(p*78.)-.5)*fine(78.),fold=1.-smoothstep(0.,.2,abs(gn(p*vec3(17.,30.,17.))-.5)*2.);
c*=mix(.66,1.28,gf(p*12.))*(1.+grain*.35)*(1.-fold*.3);sH=grain*.0007-fold*.0011+gn(p*22.)*.0012;sR=.50+.30*gn(p*15.);`,
 // One mesh holds blade, haft and grip: pale grey is metal, the rest is wood or wound leather.
 weapon:`${METAL}
float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),metal=smoothstep(.09,.17,hi)*(1.-smoothstep(.30,.50,(hi-lo)/max(hi,.001))),brush=(gn(vec3(p.x*40.,p.y*190.,p.z*40.))-.5)*fine(190.),
grain=gn(vec3(p.x*110.,p.y*7.,p.z*110.)),wrap=step(p.y,.09)*(1.-step(.12,hi)),turn=abs(sin(p.y*165.+atan(p.x,p.z)*.5)),rust=smoothstep(.60,.78,age+pit*.2)*WORN;
vec3 steel=c*mix(.84,1.12,gf(p*21.))*(1.+brush*.16)+cut*.12;steel=mix(steel,vec3(.14,.062,.028),rust);vec3 wood=c*mix(mix(.62,1.28,grain),mix(.45,1.35,turn),wrap);
c=mix(wood,steel,metal);sH=mix(mix(grain*.0008,turn*.0022,wrap),pit*.0003-cut*.0003,metal);sR=mix(.70,.17+.22*age+rust*.5+brush*.08,metal);sM=metal*(1.-rust*.8)*.96;`
};
// Blued steel, gilt edges. Gilt parts are told by their colour.
KINDS.black=KINDS.steel.replace('sR=.24','float gold=step(vColor.b*1.9,vColor.r)*step(.3,vColor.r);c=mix(c,vec3(.86,.53,.16),gold*.9);sR=.20');
KINDS.mail=`float wide=length(p.xz)>.098?62.:22.;vec2 q=vec2(atan(p.x,p.z)/6.2832*wide,p.y*74.);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q)-.5;f.y*=.85;
float d=length(f),near=fine(38.),ring=smoothstep(.50,.40,d)*smoothstep(.15,.27,d),age=gf(p*8.);c*=mix(.40*mix(.75,1.2,gn(vec3(q*.5,1.))),mix(.07,1.12+f.y*.7,ring),near);c=mix(c,c*vec3(.72,.44,.28),smoothstep(.55,.8,age)*.7);
sH=ring*.0022*near+gn(p*26.)*.0025;sR=.36+.2*age+(1.-near)*.12;sM=.85*mix(.9,ring,near);`;
const CLOTH=`float fold=gn(vec3(p.x*24.,p.y*5.,p.z*24.)),thread=sin(p.y*560.)*fine(170.);c*=mix(.70,1.10,fold)*(1.+thread*.05)*mix(.86,1.08,gf(p*9.));`,/* mud never shines on black cloth */DIRT=`c=mix(c,min(vec3(.085,.060,.038),c*1.3+.004),smoothstep(.48,.80,gf(p*6.+13.))*.55);sH=fold*.0045+gn(p*22.)*.001;sR=.94;`;
KINDS.wool=CLOTH+DIRT;KINDS.linen=CLOTH+'c=mix(c,vec3(.10,.07,.045),smoothstep(.45,1.05,p.y/vLong+gf(p*11.)*.35-.12)*.75);'+DIRT;
// A red cross on breast and back; belt and buckle keep their own colour.
KINDS.cross=`float pale=step(.45,c.b);vec2 k=vec2(p.x,p.y-.60*vLong);float ax=min(max(abs(k.x)-.021,abs(k.y)-.115),max(abs(k.y)-.021,abs(k.x)-.088));c=mix(c,vec3(.42,.018,.016),pale*(1.-smoothstep(-.0015,.0015,ax)));`+CLOTH+DIRT;
KINDS.velvet=`float gold=step(c.b*2.6,c.r)*step(.5,c.r)*step(c.r*.3,c.g);`+CLOTH+`c*=mix(1.,1.25,gold);sH=fold*.0035;sR=mix(.80,.30,gold);sM=gold*.9;`;
KINDS.plume=`float barb=gn(vec3(p.x*70.,p.y*70.,p.z*26.));c*=mix(.62,1.22,barb);sH=barb*.003;sR=.85;`;
KINDS.rusty=KINDS.weapon.replace('WORN','.95');KINDS.weapon=KINDS.weapon.replace('WORN','.22');
const after=(s,chunk,code)=>s.fragmentShader=s.fragmentShader.replace(`#include <${chunk}>`,`#include <${chunk}>\n${code}`);
/** Add a surface to a shader. Comes after other changes at the same places, so that its code runs before theirs. */
export function dress(s,kind){
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRaw;varying float vLong;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 tornScale=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vRaw=position*tornScale;vLong=tornScale.y;');
 after(s,'common',`varying vec3 vRaw;varying float vLong;\n${NOISE}`);if(!kind)return;
 s.fragmentShader=s.fragmentShader.replace('void main() {',`${FINE}\nvoid main() {`);
 after(s,'color_fragment',`if(vColor.r<1.5){vec3 p=vRaw,c=diffuseColor.rgb;${KINDS[kind]}diffuseColor.rgb=max(c,vec3(0.));}`);
 after(s,'roughnessmap_fragment','roughnessFactor=clamp(sR,.08,1.);');after(s,'metalnessmap_fragment','metalnessFactor=sM;');
 after(s,'normal_fragment_maps',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
vec3 g=sign(det)*(clamp(dFdx(sH),-.004,.004)*r1+clamp(dFdy(sH),-.004,.004)*r2);normal=normalize(abs(det)*normal-g);}`);
}
export function finish(material,kind){material.userData.surface=kind;material.onBeforeCompile=s=>dress(s,kind);material.customProgramCacheKey=()=>'made of '+kind;return material}
/** Something for the steel to mirror: a pale overcast sky, a low sun, dark ground. */
export function surroundings(renderer){
 const sky=new T.Scene,ball=new T.SphereGeometry(10,32,24),p=ball.attributes.position,c=[],col=new T.Color;
 for(let i=0;i<p.count;i++){const y=p.getY(i)/10;col.setRGB(.62,.72,.86).multiplyScalar(.35+.9*Math.max(0,y));if(y<.05)col.setRGB(.11,.10,.075);else if(y<.22)col.lerp(new T.Color(.95,.80,.60),.6);c.push(col.r,col.g,col.b)}
 ball.setAttribute('color',new T.Float32BufferAttribute(c,3));sky.add(new T.Mesh(ball,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 for(const [x,y,z,w,h,r,g,b] of [[-5,6,4,3,3,14,11,7.5],[6,3,-5,1.2,5,3,4,6],[3,7,5,4,1,4,4,4]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);sky.add(m)}
 const maker=new T.PMREMGenerator(renderer),map=maker.fromScene(sky,.03).texture;maker.dispose();sky.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return map;
}
