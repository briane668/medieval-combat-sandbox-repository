// What blows do to single limbs. Pure rules, no graphics.
// A limb goes ok -> hurt -> out. "out" is cut off by an edge, or broken by a mace.
/** size: how much damage a limb takes. bleed: health lost per second once it is cut off. */
export const LIMBS={
 head:{label:'頭',size:60,bleed:0},
 armL:{label:'左臂',size:40,bleed:1.5},armR:{label:'右臂',size:40,bleed:1.5},
 legL:{label:'左腿',size:50,bleed:2.5},legR:{label:'右腿',size:50,bleed:2.5}
};
/** Where a blow on a part takes the limb off. bone: joints on both sides of the cut, at: how far along it,
 * piece: joints that come away (the first one moves to the cut), lose: joints the body no longer has, parts: colliders that go. */
const cut=(limb,label,bone,at,piece,parts)=>({limb,label,bone,at,piece,lose:piece.slice(1),parts});
export const CUTS={
 // Struck on the shoulder itself, the whole arm comes off at the joint.
 shoulderL:cut('armL','左臂',[3,5],.16,[3,5,7],['upperL','foreL','handL']),shoulderR:cut('armR','右臂',[4,6],.16,[4,6,8],['upperR','foreR','handR']),
 head:cut('head','頭顱',[1,2],0,[1,2],['head']),
 upperL:cut('armL','左臂',[3,5],.5,[3,5,7],['upperL','foreL','handL']),upperR:cut('armR','右臂',[4,6],.5,[4,6,8],['upperR','foreR','handR']),
 foreL:cut('armL','左前臂',[5,7],.4,[5,7],['foreL','handL']),foreR:cut('armR','右前臂',[6,8],.4,[6,8],['foreR','handR']),
 thighL:cut('legL','左腿',[9,11],.55,[9,11,13],['thighL','shinL','footL']),thighR:cut('legR','右腿',[10,12],.55,[10,12,14],['thighR','shinR','footR']),
 shinL:cut('legL','左小腿',[11,13],.4,[11,13],['shinL','footL']),shinR:cut('legR','右小腿',[12,14],.4,[12,14],['shinR','footR'])
};
const NEAR={handL:'foreL',handR:'foreR',footL:'shinL',footR:'shinR'};
export const cutAt=part=>CUTS[NEAR[part]??part]??null;
export const limbOf=part=>cutAt(part)?.limb??null;
/** An axe is made for this, a mace breaks bones. */
const BITE={sword:1,axe:1.6,mace:1.6},HURT=.7;

export class Wounds{
 /** maim: limbs can be lost. Without it they are only hurt. */
 constructor(maim=false){this.maim=maim;this.reset()}
 reset(){this.left={};this.state={};for(const k in LIMBS){this.left[k]=LIMBS[k].size;this.state[k]='ok'}this.cuts=[];this.loss=0}
 out(limb){return this.state[limb]==='cut'||this.state[limb]==='broken'}
 /** The arm left to fight with: 'armR', after that 'armL', then null. */
 get hand(){return ['armR','armL'].find(k=>!this.out(k))??null}
 get kneeling(){return this.out('legL')||this.out('legR')}
 get legless(){return this.out('legL')&&this.out('legR')}
 get beheaded(){return this.out('head')}
 /** Length of the own cuts. */
 get slow(){const h=this.hand,s=this.state;if(!h)return 1;const other=s[h==='armR'?'armL':'armR'];return (h==='armL'?1.12:1)*(s[h]==='hurt'?1.25:1)*(other==='ok'?1:other==='hurt'?1.08:1.18)}
 /** The left hand is the weaker one. */
 get strength(){const h=this.hand;return h?(h==='armL'?.7:1)*(this.state[h]==='hurt'?.7:1):1}
 /** Nobody steadies the weapon any more: guards give way. */
 get shaky(){return this.state.armL!=='ok'||this.state.armR==='hurt'}
 get pace(){return this.kneeling?0:(this.state.legL==='hurt'?.62:1)*(this.state.legR==='hurt'?.62:1)}
 /** A hurt head takes longer to recover. */
 get daze(){return this.state.head==='hurt'?1.5:1}
 get bleed(){return this.cuts.reduce((n,c)=>n+LIMBS[c.limb].bleed,0)}
 /** @returns null, or what changed: {limb, state:'hurt'|'cut'|'broken', cut} */
 take(part,damage,kind='sword',{deadly=false}={}){
  const where=cutAt(part),edge=kind!=='mace';if(!where)return null;
  const {limb}=where,was=this.state[limb];if(was==='cut')return null;
  this.left[limb]=Math.max(0,this.left[limb]-damage*BITE[kind]);
  // Never from healthy to gone in one blow, unless that blow also kills.
  const gone=this.maim&&(this.left[limb]===0&&was!=='ok'||deadly&&(was!=='ok'||damage>=24));
  if(gone&&edge){this.state[limb]='cut';this.cuts.push(where);return {limb,state:'cut',cut:where}}
  if(gone&&was!=='broken'){this.state[limb]='broken';return {limb,state:'broken',cut:where}}
  if(was==='ok'&&this.left[limb]<=LIMBS[limb].size*HURT){this.state[limb]='hurt';return {limb,state:'hurt',cut:where}}
  return null;
 }
}
