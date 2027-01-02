// Each pattern is a sequence of openings, not guaranteed hits. All attacks
// still travel through Strike, the weapon collider and directional guards.
// chain: blows in a row before it rests. feint: the first blow of a chain changes side.
// hold: seconds of winding up, a list for one that never keeps the same time. rage: what changes when it is nearly beaten.
// stoop: how far it bends its knees and back to reach smaller folk.
// reach: how far from its opponent it plants itself to strike.
// poise: blows charged less than this do not stop an attack that has begun (.25 for everybody else).
// tough: how much more its limbs take before they come off.
// voice: pitch of its grunts. weapon: its own make of the weapon (hostgear.js), with the reach of the plain one.
export const HOSTS=[{id:'border',name:'邊境亡命之徒'},{id:'shadow',name:'暗影軍團'},{id:'pit',name:'焚獄魔族'}];
export const monsters=[
 {id:'orc',host:'border',voice:1,name:'荒原獸人',title:'練習對手',kind:'axe',health:100,size:.95,force:.82,tempo:1.15,
  tell:'擋下你的刀後，常會從上方反砍。',counter:'換邊虛晃，或在牠架斧時踢開防守。'},
 {id:'revenant',host:'border',voice:.85,name:'墓穴屍兵',title:'古墓地窖 · 死去的衛兵',kind:'sword',health:92,size:.99,force:.74,tempo:1.03,
  skin:0xa29677,cloth:0x584331,guard:.38,raise:.06,circle:.28,range:1.64,
  moves:[8,5,8,1],hold:.66,rest:1.18,
  tell:'退到劍尖距離，壓低劍身直刺。每隔一刀就再刺一次。',counter:'看到直刺就側閃，或向左右格擋，再貼身反砍。'},
 {id:'goblin',host:'border',voice:1.38,chain:2,name:'哥布林斥候',title:'廢礦坑 · 坑道伏兵',kind:'sword',health:78,size:.88,force:.68,tempo:.89,
  skin:0x858056,cloth:0x544535,guard:.29,raise:.46,circle:.82,range:1.33,
  moves:[0,4,3,7],hold:.44,rest:1.35,
  tell:'橫向繞行，左右兩刀緊接而來。第二刀後會停下。',counter:'留精力連擋兩刀，等牠收劍再重擊。'},
 {id:'ogre',host:'border',voice:.72,name:'食人魔',title:'採石場 · 破門手',kind:'mace',health:148,size:1.04,force:1.12,tempo:1.32,
  skin:0xa98161,cloth:0x45352a,guard:.23,raise:.66,circle:.12,range:1.14,
  moves:[2,1,2,3],hold:.94,rest:1.58,
  tell:'抬高錘頭，長時間蓄力後踏步重砸。',counter:'等錘頭開始落下再側閃，趁牠收錘打腿。'},
 {id:'outlaw',host:'border',voice:1.18,feint:true,name:'蒙面劫匪',title:'舊王道 · 逃兵',kind:'axe',health:106,size:.92,force:.86,tempo:1.07,
  skin:0x714730,cloth:0x444331,guard:.43,raise:-.36,circle:.5,range:1.35,
  moves:[1,0,3,4],hold:.64,rest:1.03,
  tell:'低垂斧刃，佯攻上身。每組第一刀會在蓄力途中換到對角。',counter:'等方向變化後再抬手，或趁牠換招時打斷。'},
 {id:'knight',host:'border',voice:.8,rage:{at:.5,name:'死戰',moves:[0,4,3,7,1,5],hold:.46,chain:2},name:'黑騎士',title:'首領 · 北門守將',kind:'sword',health:168,size:1.01,force:.98,tempo:1.02,
  skin:0x382e27,cloth:0x56231f,guard:.72,raise:.52,circle:.45,range:1.43,
  moves:[2,4,8,0],hold:.68,rest:1.03,
  tell:'上劈、橫砍與直刺交替。半血後轉入死戰，改用高速雙斬。',counter:'先踢開守勢，死戰時等第二刀落下再反攻。'},
 {id:'warorc',host:'shadow',voice:.9,name:'鐵顎戰獸人',title:'暗影軍團 · 先鋒百夫長',kind:'sword',weapon:'swordCleaver',health:134,size:1,force:.86,tempo:1.10,
  skin:0x4d4a36,cloth:0x2d2521,guard:.56,raise:.36,circle:.2,range:1.36,chain:3,
  moves:[1,4,2,3,0,2],hold:.56,rest:1.5,
  tell:'連出三刀，左右夾擊後一定接上劈。前兩刀幾乎不停頓。',counter:'擋住前兩刀別急著還手，第三刀落空後牠要喘氣，這時踢擊接重砍。'},
 {id:'wolf',host:'shadow',voice:1.12,name:'狼首掠食者',title:'暗影軍團 · 夜獵者',kind:'axe',weapon:'axeFang',health:106,size:.97,poise:.6,tough:1.5,force:.76,tempo:.86,
  skin:0x574e46,cloth:0x3a322c,guard:.26,raise:.12,circle:.95,range:1.56,chain:2,
  moves:[7,3,5,1],hold:.40,rest:.95,rage:{at:.4,name:'嗜血',moves:[3,7,1,5],hold:.36,chain:3},
  tell:'繞著你快跑，撲近後從低處往上撩砍，再從對角劈回來。生命剩四成時嗜血，改為三連擊。',counter:'牠不太格擋。用低架跟上步伐，擋住兩刀後再還手，或先砍腿讓牠跑不動。'},
 {id:'wight',host:'shadow',voice:.62,name:'無面王魂',title:'暗影軍團 · 亡國的君主',kind:'sword',weapon:'swordPale',health:138,size:1.04,force:.84,tempo:1.02,
  skin:0x14151a,cloth:0x1b1c20,guard:.60,raise:.58,circle:.34,range:1.5,
  moves:[2,8,0,4,8],hold:[.42,1.16,.62,1.34],rest:1.1,
  tell:'沒有臉，也沒有固定節奏。同一個架勢，有時立刻落下，有時停住等你先動。',counter:'別照拍子擋，看劍真的動了再舉。牠蓄力拖得久時，直接踢斷。'},
 {id:'troll',host:'shadow',voice:.5,name:'岩皮巨魔',title:'暗影軍團 · 攻城獸',kind:'mace',weapon:'maceStone',health:224,size:1.16,stoop:.15,reach:1.22,poise:.9,tough:2.1,force:1.06,tempo:1.34,
  skin:0x666b58,cloth:0x4a4136,guard:.07,raise:.68,circle:.06,range:1.2,
  moves:[2,0,2,4],hold:.86,rest:1.3,
  tell:'石錘舉過頭頂後會停很久。出手途中挨了輕砍也不會停，只管把錘砸下來。',counter:'別貪刀。用踢擊或蓄滿的重砍才打得斷牠。等錘頭落下往側邊墊步，專砍同一條腿。'},
 {id:'tyrant',host:'shadow',voice:.56,name:'灰燼暴君',title:'首領 · 暗影之主',kind:'mace',weapon:'maceEmber',health:236,size:1.09,poise:.6,tough:1.7,force:1.02,tempo:1.16,
  skin:0x17110f,cloth:0x4a1410,guard:.60,raise:.50,circle:.28,range:1.36,chain:2,feint:true,
  moves:[2,0,3,4,1],hold:[.74,.60,1.0],rest:1.35,rage:{at:.5,name:'焚怒',moves:[1,3,2,0,4,2],hold:.52,chain:3},
  tell:'起手第一擊會在途中換到對角，緊接第二擊。半血後進入焚怒，不再佯攻，改用三連重擊。',counter:'前半場等牠換邊後再格擋。輕砍打不斷牠的攻勢。焚怒時保留精力，第三擊後才有空檔。'},
 {id:'imp',host:'pit',voice:1.62,name:'赤皮小鬼',title:'焚獄魔族 · 坑口嘍囉',kind:'sword',weapon:'swordImp',health:58,size:.78,reach:.94,force:.62,tempo:.80,
  skin:0x9a3526,cloth:0x3f2a1f,guard:.12,raise:.62,circle:1.05,range:1.52,chain:2,feint:true,
  moves:[1,5,3,7],hold:.34,rest:.95,
  tell:'又小又吵，繞圈亂竄。第一刀常在半路換邊，緊接著補第二刀。',counter:'牠很脆，又不太會擋。看準牠停下的瞬間，一記重砍就能了結。'},
 {id:'goat',host:'pit',voice:.78,name:'羊首戰酋',title:'焚獄魔族 · 血角氏族',kind:'axe',weapon:'axeCrescent',health:146,size:1.04,force:.86,tempo:1.12,poise:.4,tough:1.3,
  skin:0x6d4a38,cloth:0x3a2620,guard:.46,raise:.54,circle:.34,range:1.42,chain:2,
  moves:[2,0,1,4,3,0],hold:[.66,.44],rest:1.25,
  tell:'新月斧先從上方劈下，再順勢橫掃。第一擊慢，第二擊快。',counter:'擋住上劈後別急著放手，立刻改擋側面。橫掃結束才是空檔。'},
 {id:'butcher',host:'pit',voice:.58,name:'縫屍屠夫',title:'焚獄魔族 · 剝皮工坊',kind:'axe',weapon:'axeButcher',health:194,size:1.09,stoop:.08,reach:1.14,force:1.0,tempo:1.26,poise:.7,tough:1.8,
  skin:0xa07a68,cloth:0x4a2a22,guard:.10,raise:.30,circle:.10,range:1.22,
  moves:[1,3,0,2],hold:.66,rest:1.2,rage:{at:.5,name:'血宴',moves:[1,3,0,4,2],hold:.46,chain:3},
  tell:'直直走過來就剁，不管你怎麼砍。半血後進入血宴，連剁三刀。',counter:'前半場靠側移打牠的手。血宴時後退墊步，等第三刀剁空再踢。'},
 {id:'fiend',host:'pit',voice:.44,name:'熔獄魔君',title:'最終首領 · 焚獄之主',kind:'sword',weapon:'swordInfernal',health:258,size:1.15,stoop:.13,reach:1.18,force:.98,tempo:1.14,poise:.6,tough:1.9,
  skin:0x5a1c16,cloth:0x241413,guard:.52,raise:.56,circle:.24,range:1.46,chain:2,
  moves:[2,0,8,3,1,4],hold:[.80,.50,.64,1.05],rest:1.3,rage:{at:.5,name:'煉獄',moves:[1,3,8,2,0,4],hold:.46,chain:3},
  tell:'巨角、骨刺和燒裂的胸口。兩擊一組，快慢交錯，中間夾著直刺。半血後進入煉獄，改為三連擊。',counter:'直刺用側閃，其他招擋完第二擊再還手。煉獄時省下精力，用踢擊打斷第三擊。'}
];
export const weaponNames={axe:'戰斧',sword:'長劍',mace:'鋼錘'};
/** Nearly beaten, and fighting differently because of it. */
export function lastStand(fighter,hp){
 const spec=fighter.species;
 return !!spec?.rage&&hp<=spec.health*spec.rage.at;
}
export function opening(spec,index,enraged){
 const {moves,hold,chain=1}=enraged?spec.rage:spec,part=index%chain;
 const way=moves[index%moves.length];
 return {way,hold:Array.isArray(hold)?hold[index%hold.length]:hold,rest:part<chain-1?.12:spec.rest,
  feint:!enraged&&spec.feint&&index%2===0?{way:(way+4)%8}:null};
}
