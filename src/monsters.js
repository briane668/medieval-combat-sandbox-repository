// Each pattern is a sequence of openings, not guaranteed hits. All attacks
// still travel through Strike, the weapon collider and directional guards.
// chain: blows in a row before it rests. feint: the first blow of a chain changes side.
// hold: seconds of winding up, a list for one that never keeps the same time. rage: what changes when it is nearly beaten.
// stoop: how far it bends its knees and back to reach smaller folk.
// reach: how far from its opponent it plants itself to strike.
// poise: blows charged less than this do not stop an attack that has begun (.25 for everybody else).
// tough: how much more its limbs take before they come off.
// leap: m/s it jumps in with the blow, and out again after it. close: what it does when the other one is inside its reach.
// boot: kicks (or shoves with its shield) whoever keeps too close. flow: its weapon comes straight back within a chain.
// shield: its guard covers every side. dodge: how often it jumps out of a cut. riposte: strikes at once after parrying.
// blast: how far ahead fire bursts out where a blow from above ends. hook: throws a hook on a chain at whoever keeps away.
// arm: what the weapon is called, if not by its kind.
// voice: pitch of its grunts. weapon: its own make of the weapon (hostgear.js), with the reach of its kind (physics.js).
export const HOSTS=[{id:'border',name:'邊境亡命之徒'},{id:'shadow',name:'暗影軍團'},{id:'pit',name:'焚獄魔族'}];
export const monsters=[
 {id:'orc',host:'border',voice:1,name:'荒原獸人',title:'練習對手',kind:'axe',health:100,size:.95,force:.82,tempo:1.15,
  guard:.64,raise:.24,circle:.38,range:1.70,leap:3.4,moves:[2,0,1,4],hold:[.72,.56],rest:1.25,
  tell:'隔著兩步就舉斧跳過來劈。擋下你的刀後常會馬上反砍。',counter:'牠起跳後方向就定了，往側邊讓開再砍。牠架斧時用踢的。'},
 {id:'revenant',host:'border',voice:.85,name:'墓穴屍兵',title:'古墓地窖 · 死去的衛兵',kind:'spear',weapon:'spearRust',health:110,size:.99,force:.98,tempo:1.03,
  skin:0xa29677,cloth:0x584331,guard:.38,raise:.06,circle:.34,range:2.02,reach:1.74,close:0,
  moves:[8,8,8],chain:2,hold:[.62,.40],rest:1.5,
  tell:'拿一桿鏽矛，站在你的劍搆不到的地方連刺兩下。被貼近就拿矛桿掃人。',counter:'別站在矛尖前。側閃或向左右撥開第二刺，趁牠收矛衝進去，貼身牠就施展不開。'},
 {id:'goblin',host:'border',voice:1.38,chain:2,name:'哥布林斥候',title:'廢礦坑 · 坑道伏兵',kind:'dagger',weapon:'daggerBone',health:78,size:.88,force:.68,tempo:.89,
  skin:0x858056,cloth:0x544535,guard:.29,raise:.46,circle:.82,range:1.62,reach:.92,leap:5.2,
  moves:[0,4,3,7],hold:.44,rest:1.35,
  tell:'短刀搆不遠，所以繞著你跑，突然撲進來劃兩刀，再往後跳開。',counter:'牠撲進來才砍得到你。先蓄好力，等牠跳進來的那一刻迎面砍下去。'},
 {id:'ogre',host:'border',voice:.72,name:'食人魔',title:'採石場 · 破門手',kind:'maul',weapon:'maulIron',boot:true,health:148,size:1.04,force:.76,tempo:1.06,poise:.8,
  skin:0xa98161,cloth:0x45352a,guard:.23,raise:.66,circle:.12,range:1.72,reach:1.46,
  moves:[2,1,0,2,3],hold:1.18,rest:2.1,
  tell:'巨錘舉得慢，但格擋會被砸穿。砸空時錘頭會陷進地裡。貼太近會被踹開。',counter:'別擋，往側邊墊步。錘頭落地的那一刻衝上去砍，這時傷害更高、牠也無法還手，砍兩三刀就退開。'},
 {id:'outlaw',host:'border',voice:1.18,feint:true,name:'蒙面劫匪',title:'舊王道 · 逃兵',kind:'sword',arm:'彎刀',weapon:'swordSaber',dodge:.72,health:106,size:.92,force:.86,tempo:1.07,
  skin:0x714730,cloth:0x444331,guard:.10,raise:-.36,circle:.72,range:1.35,
  moves:[1,0,3,4],hold:.64,rest:1.03,
  tell:'幾乎不格擋。你一出刀牠就跳開，然後馬上補一刀。起手還會中途換邊。',counter:'砍擊會被牠跳開，用直刺追得上。或先用輕刀騙牠跳，再補第二刀。'},
 {id:'knight',host:'border',voice:.8,rage:{at:.5,name:'死戰',moves:[0,4,3,7,1,5],hold:.46,chain:2},name:'黑騎士',title:'首領 · 北門守將',kind:'great',arm:'黑鐵大劍',weapon:'greatBlack',riposte:true,flow:true,health:168,size:1.01,force:.98,tempo:1.02,
  skin:0x382e27,cloth:0x56231f,guard:.72,raise:.52,circle:.45,range:1.66,reach:1.28,
  moves:[2,4,8,0],hold:.68,rest:1.03,
  tell:'雙手大劍又長又重。一旦擋下你的劍，立刻反擊，幾乎不用蓄力。半血後改用連續雙斬。',counter:'別砍牠的架勢，先踢開。牠砍空後收劍要半秒，那時進攻最安全。'},
 {id:'warorc',host:'shadow',voice:.9,name:'鐵顎戰獸人',title:'暗影軍團 · 先鋒百夫長',kind:'sword',arm:'砍刀與鐵盾',weapon:'swordCleaver',shield:true,boot:true,health:134,size:1,force:.86,tempo:1.10,
  skin:0x4d4a36,cloth:0x2d2521,guard:.56,raise:.36,circle:.2,range:1.36,chain:3,
  moves:[1,4,2,3,0,2],hold:.56,rest:1.5,
  tell:'舉起鐵盾時，哪個方向都砍不進去。貼太久會被盾牌撞開。放下盾就是連續三刀。',counter:'踢盾牌，牠會失去架勢。或等三刀砍完喘氣時再上。砍斷左手，盾就沒用了。'},
 {id:'wolf',host:'shadow',voice:1.12,name:'狼首掠食者',title:'暗影軍團 · 夜獵者',kind:'dagger',arm:'雙手鐵爪',weapon:'daggerClaw',health:106,size:.97,poise:.6,tough:1.5,force:.80,tempo:.86,
  skin:0x574e46,cloth:0x3a322c,guard:.26,raise:.12,circle:.95,range:1.74,leap:4.6,chain:4,
  moves:[7,3,0,4],hold:[.42,.20,.20,.26],rest:1.7,rage:{at:.4,name:'嗜血',moves:[3,7,1,5,0,4],hold:.20,chain:6},
  tell:'繞著你快跑，撲上來連抓四下，再跳開。生命剩四成時嗜血，一口氣抓六下。',counter:'爪子很短，往後墊步就抓空。撲上來之前先蓄好力，迎面一刀可以打斷整串。'},
 {id:'wight',host:'shadow',voice:.62,name:'無面王魂',title:'暗影軍團 · 亡國的君主',kind:'scythe',arm:'亡者鐮刀',weapon:'scythePale',health:138,size:1.04,force:.84,tempo:1.02,
  skin:0x14151a,cloth:0x1b1c20,guard:.60,raise:.58,circle:.34,range:1.72,reach:1.24,
  moves:[2,4,0,1,4],hold:[.50,1.16,.66,1.34],rest:1.1,
  tell:'鐮刀會從旁邊鉤進來：格擋方向差一格就擋不住。出手有時很快，有時停很久。',counter:'格擋要對準來刀的方向，或乾脆後退。牠蓄力拖得久時，直接踢斷。'},
 {id:'troll',host:'shadow',voice:.5,name:'岩皮巨魔',title:'暗影軍團 · 攻城獸',kind:'maul',weapon:'maulStone',boot:true,health:224,size:1.16,stoop:.15,reach:1.56,poise:.9,tough:2.1,force:.82,tempo:1.16,
  skin:0x666b58,cloth:0x4a4136,guard:.07,raise:.68,circle:.06,range:1.85,
  moves:[2,0,2,4],hold:1.14,rest:2.2,
  tell:'整塊岩石綁成的巨錘。直砸會陷進地裡，橫掃範圍很大。出手途中挨了輕砍也不會停。',counter:'直砸往側邊閃，橫掃往後退。錘頭落地就上前專砍同一條腿，牠一拔錘就離開。'},
 {id:'tyrant',host:'shadow',voice:.56,name:'灰燼暴君',title:'首領 · 暗影之主',kind:'mace',arm:'餘燼權杖',blast:1.75,weapon:'maceEmber',health:236,size:1.09,poise:.6,tough:1.7,force:1.02,tempo:1.16,
  skin:0x17110f,cloth:0x4a1410,guard:.60,raise:.50,circle:.28,range:1.36,chain:2,feint:true,
  moves:[2,0,3,4,1],hold:[.74,.60,1.0],rest:1.35,rage:{at:.5,name:'焚怒',moves:[1,3,2,0,4,2],hold:.52,chain:3},
  tell:'從上方砸下時，地面會噴出一圈火，只退半步還是會燒到。第一擊常在途中換邊。半血後改為三連重擊。',counter:'上方來的砸擊要格擋，或用墊步穿出去。輕砍打不斷牠。焚怒時等第三擊後再進攻。'},
 {id:'imp',host:'pit',voice:1.62,name:'赤皮小鬼',title:'焚獄魔族 · 坑口嘍囉',kind:'dagger',weapon:'daggerImp',health:58,size:.78,reach:.90,leap:5.8,force:.62,tempo:.80,
  skin:0x9a3526,cloth:0x3f2a1f,guard:.12,raise:.62,circle:1.05,range:1.66,chain:2,feint:true,
  moves:[1,5,3,7],hold:.34,rest:.95,
  tell:'又小又吵，繞圈亂竄。第一刀常在半路換邊，緊接著補第二刀。',counter:'牠很脆，又不太會擋。牠一定得撲進來才砍得到你，那一刻一記重砍就能了結。'},
 {id:'goat',host:'pit',voice:.78,name:'羊首戰酋',title:'焚獄魔族 · 血角氏族',kind:'halberd',arm:'新月長戟',weapon:'halberdGoat',close:8,flow:true,health:146,size:1.04,force:.86,tempo:1.12,poise:.4,tough:1.3,
  skin:0x6d4a38,cloth:0x3a2620,guard:.46,raise:.54,circle:.34,range:1.92,reach:1.52,chain:2,
  moves:[2,0,1,4,3,0],hold:[.66,.44],rest:1.25,
  tell:'長戟先從上方劈下，再順勢橫掃，離很遠就打得到。被貼近會用戟尖頂你。',counter:'劈完一定接橫掃，先擋完兩下。橫掃結束收戟要半秒多，這時衝進去貼身打。'},
 {id:'butcher',host:'pit',voice:.58,name:'縫屍屠夫',title:'焚獄魔族 · 剝皮工坊',kind:'axe',arm:'剁刀與鉤鏈',weapon:'axeButcher',hook:true,health:194,size:1.09,stoop:.08,reach:1.14,force:1.0,tempo:1.26,poise:.7,tough:1.8,
  skin:0xa07a68,cloth:0x4a2a22,guard:.10,raise:.30,circle:.10,range:1.22,
  moves:[1,3,0,2],hold:.66,rest:1.2,rage:{at:.5,name:'血宴',moves:[1,3,0,4,2],hold:.46,chain:3},
  tell:'你一離遠，牠就甩出鉤鏈把你拖回來，接著剁下去。半血後連剁三刀。',counter:'左手往後拉就是要甩鉤，往旁邊墊步。砍傷左手就甩不出來。血宴時等第三刀剁空再踢。'},
 {id:'fiend',host:'pit',voice:.44,name:'熔獄魔君',title:'最終首領 · 焚獄之主',kind:'great',arm:'熔裂大劍',weapon:'greatInfernal',blast:2.1,flow:true,health:258,size:1.15,stoop:.13,reach:1.34,force:.98,tempo:1.14,poise:.6,tough:1.9,
  skin:0x5a1c16,cloth:0x241413,guard:.52,raise:.56,circle:.24,range:1.72,chain:2,
  moves:[2,0,8,3,1,4],hold:[.80,.50,.64,1.05],rest:1.3,rage:{at:.5,name:'煉獄',moves:[1,3,8,2,0,4],hold:.46,chain:3},
  tell:'巨大的熔裂大劍。從上方劈下會讓地面噴火，接著橫掃，中間夾著直刺。半血後改為三連擊。',counter:'上劈用擋的才不會被火燒到，直刺用側閃。每組最後一擊收劍慢，就是空檔。'}
];
export const weaponNames={axe:'戰斧',sword:'長劍',mace:'鋼錘',maul:'雙手巨錘',spear:'長矛',dagger:'短刀',great:'雙手大劍',halberd:'長戟',scythe:'鐮刀'};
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
