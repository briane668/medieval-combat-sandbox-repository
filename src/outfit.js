import {SUITS,suitOf} from './suits.js';
import {read} from './items.js';
// What somebody looks like in the pieces they really wear: the harness of one suit, the helm of another, and bare hands if there are no gauntlets.
const METAL=new Set(['steel','black']),FIST=/^(gauntlet|knuckles)/,at={
 head:p=>p.i===2,hands:p=>FIST.test(p.key),feet:p=>p.i>12,
 body:p=>p.i!==2&&!FIST.test(p.key)&&p.i<=12
};
/** Parts of one suit that belong to a slot. Each keeps the colour of the workshop it came from. */
export function pieces(id,slot){const s=suitOf(id);return s.parts.filter(at[slot]).map(p=>({...p,color:p.color??(METAL.has(p.kind)?s.steel:p.kind==='mail'?s.mail:p.kind==='wool'?s.cloth:undefined)}))}
export function dressed(gear){
 const suit=slot=>gear[slot]?read(gear[slot]).base.suit:null,body=suit('body');
 return {id:body??'bare',name:'自己的裝備',year:body?SUITS.find(s=>s.id===body).year:0,cloth:body?suitOf(body).cloth:0x6b5a45,steel:0xb4b8b6,parts:['body','head','hands','feet'].flatMap(slot=>suit(slot)?pieces(suit(slot),slot):[])};
}
