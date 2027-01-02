// Each pattern is a sequence of openings, not guaranteed hits. All attacks
// still travel through Strike, the weapon collider and directional guards.
export const monsters=[
 {id:'orc',name:'荒原獸人',title:'練習對手',kind:'axe',health:100,size:.95,force:.82,tempo:1.15,
  tell:'擋下你的刀後，常會從上方反砍。',counter:'換邊虛晃，或在牠架斧時踢開防守。'},
 {id:'revenant',name:'墓穴屍兵',title:'古墓地窖 · 死去的衛兵',kind:'sword',health:92,size:.99,force:.74,tempo:1.03,
  skin:0xa29677,cloth:0x584331,guard:.38,raise:.06,circle:.28,range:1.64,
  moves:[8,5,8,1],hold:.66,rest:1.18,
  tell:'退到劍尖距離，壓低劍身直刺。每隔一刀就再刺一次。',counter:'看到直刺就側閃，或向左右格擋，再貼身反砍。'},
 {id:'goblin',name:'哥布林斥候',title:'廢礦坑 · 坑道伏兵',kind:'sword',health:78,size:.88,force:.68,tempo:.89,
  skin:0x858056,cloth:0x544535,guard:.29,raise:.46,circle:.82,range:1.33,
  moves:[0,4,3,7],hold:.44,rest:1.35,
  tell:'橫向繞行，左右兩刀緊接而來。第二刀後會停下。',counter:'留精力連擋兩刀，等牠收劍再重擊。'},
 {id:'ogre',name:'食人魔',title:'採石場 · 破門手',kind:'mace',health:148,size:1.04,force:1.12,tempo:1.32,
  skin:0xa98161,cloth:0x45352a,guard:.23,raise:.66,circle:.12,range:1.14,
  moves:[2,1,2,3],hold:.94,rest:1.58,
  tell:'抬高錘頭，長時間蓄力後踏步重砸。',counter:'等錘頭開始落下再側閃，趁牠收錘打腿。'},
 {id:'outlaw',name:'蒙面劫匪',title:'舊王道 · 逃兵',kind:'axe',health:106,size:.92,force:.86,tempo:1.07,
  skin:0x714730,cloth:0x444331,guard:.43,raise:-.36,circle:.5,range:1.35,
  moves:[1,0,3,4],hold:.64,rest:1.03,
  tell:'低垂斧刃，佯攻上身。每組第一刀會在蓄力途中換到對角。',counter:'等方向變化後再抬手，或趁牠換招時打斷。'},
 {id:'knight',name:'黑騎士',title:'首領 · 北門守將',kind:'sword',health:168,size:1.01,force:.98,tempo:1.02,
  skin:0x382e27,cloth:0x56231f,guard:.72,raise:.52,circle:.45,range:1.43,
  moves:[2,4,8,0],hold:.68,rest:1.03,
  tell:'上劈、橫砍與直刺交替。半血後轉入死戰，改用高速雙斬。',counter:'先踢開守勢，死戰時等第二刀落下再反攻。'}
];
export const weaponNames={axe:'戰斧',sword:'長劍',mace:'鋼錘'};
export function lastStand(fighter,hp){
 return fighter.species?.id==='knight'&&hp<=fighter.species.health/2;
}
export function opening(spec,index,enraged){
 const pair=spec.id==='goblin'||enraged;
 const moves=enraged?[0,4,3,7,1,5]:spec.moves;
 const way=moves[index%moves.length],first=index%2===0;
 return {way,hold:enraged?.46:spec.hold,rest:pair&&first?.12:spec.rest,
  feint:spec.id==='outlaw'&&first?{way:(way+4)%8}:null};
}
