import {CONFIG} from './config';
import {BOARD_COLUMNS,BOARD_ROWS} from './layout-fit';
export {CONFIG} from './config';
export type Resource='hint'|'undo'|'shuffle';
export type Tile={key:number,x:number,y:number,z:number,pair:number,half:'a'|'b',hidden?:boolean};
// Keep replaced artwork separate from older files in the PWA cache.
const revisedPairs20261125 = new Set([28, 42, 46, 50]);
const revisedPairs20261226 = new Set([5, 6, 15, 19, 20, 21, 23, 24, 25, 27, 29, 30, 34, 36, 37, 44, 55, 77, 79, 80, 81, 82, 83, 84, 85, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 104]);
export const manifest = Array.from({length:CONFIG.librarySize}, (_, i) => {
 const id = i + 1;
 const base = `/images/pairs/pair-${String(id).padStart(2, '0')}`;
 const revision = revisedPairs20261226.has(id) ? '?v=20261226' : revisedPairs20261125.has(id) ? '?v=20261125' : '';
 return {id, a:`${base}-a.webp${revision}`, b:`${base}-b.webp${revision}`, reveal:`${base}-reveal.webp${revision}`};
});
// Each tile occupies one board unit. Render offsets only show depth.
export function covers(upper:Tile,lower:Tile){
 return upper.z>lower.z&&Math.abs(upper.x-lower.x)<1&&Math.abs(upper.y-lower.y)<1;
}
export function uncovered(t:Tile,board:Tile[]){return !board.some(b=>covers(b,t))}
// Only a higher tile sharing part of this board position can block it from above.
export function free(t:Tile,board:Tile[]){
 if(!uncovered(t,board))return false;
 const row=board.filter(b=>b.z===t.z&&b.y===t.y);
 return !row.some(b=>b.x===t.x-1)||!row.some(b=>b.x===t.x+1);
}
function random<T>(a:T[]){const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function order(board:Tile[]){let left=[...board];const seq:Tile[]=[];while(left.length){const t=random(left.filter(t=>free(t,left)))[0];if(!t)throw Error('Invalid geometry');seq.push(t);left=left.filter(b=>b.key!==t.key)}return seq}
export function geometry():Tile[]{
 const layers=[[BOARD_COLUMNS,BOARD_ROWS],[5,5],[3,3],[3,1]];
 const tiles:Tile[]=[];
 for(const [z,[width,height]] of layers.entries()){
  const left=(BOARD_COLUMNS-width)/2,top=(BOARD_ROWS-height)/2;
  for(let y=0;y<height;y++){
   for(let x=0;x<width;x++)tiles.push({key:tiles.length,x:x+left,y:y+top,z,pair:0,half:'a'});
  }
 }
 return tiles;
}
// Deal from a legal removal sequence: both halves of each pair must be free
// before either is picked. Backtrack if an earlier choice leaves a lone free tile.
function pairOrder(board:Tile[],dead=new Set<string>()):Tile[]|null{
 if(!board.length)return [];
 const signature=board.map(t=>t.key).join(',');
 if(dead.has(signature))return null;
 const playable=random(board.filter(t=>free(t,board)));
 for(let i=0;i<playable.length;i++){
  for(let j=i+1;j<playable.length;j++){
   const a=playable[i],b=playable[j];
   const rest=pairOrder(board.filter(t=>t.key!==a.key&&t.key!==b.key),dead);
   if(rest)return [a,b,...rest];
  }
 }
 dead.add(signature);
 return null;
}
export function deal(){
 const ids=random(manifest.filter(p=>!CONFIG.unavailablePairIds.includes(p.id)).slice(0,CONFIG.availablePairCount).map(p=>p.id)).slice(0,CONFIG.pairCount);
 const sequence=pairOrder(geometry());
 if(!sequence||sequence.length!==ids.length*2)throw Error('Invalid pair layout');
 return sequence.map((t,i)=>({...t,pair:ids[Math.floor(i/2)],half:(i%2?'b':'a') as Tile['half']}));
}
export function redistribute(board:Tile[],rack:Tile[]){const seq=order(board);const identities=board.map(t=>({pair:t.pair,half:t.half}));const assigned:typeof identities=[];for(const r of rack){const i=identities.findIndex(t=>t.pair===r.pair);if(i>=0)assigned.push(...identities.splice(i,1))}const ids=random([...new Set(identities.map(t=>t.pair))]);for(const id of ids)assigned.push(...random(identities.filter(t=>t.pair===id)));return seq.map((t,i)=>({...t,...assigned[i]}))}
export type Game={level:number,board:Tile[],rack:Tile[],completed:number,streak:number,bestStreak:number,elapsed:number,started:boolean,reveal:number|null,status:'playing'|'won',resources:Record<Resource,number>,highlight:number[],message:string};
export function levelDeal(level:number){const board=deal();const ratio=CONFIG.hiddenTileRatios[Math.min(level-1,CONFIG.hiddenTileRatios.length-1)];const candidates=random(board.filter(t=>!free(t,board)));const hidden=new Set(candidates.slice(0,Math.round(board.length*ratio)).map(t=>t.key));return board.map(t=>({...t,hidden:hidden.has(t.key)}))}
export function exposePlayable(board:Tile[]){return board.map(t=>t.hidden&&free(t,board)?{...t,hidden:false}:t)}
export function newGame(bonus:Partial<Record<Resource,number>>={},level=1):Game{return {level,board:levelDeal(level),rack:[],completed:0,streak:0,bestStreak:0,elapsed:0,started:false,reveal:null,status:'playing',resources:{hint:CONFIG.initialResources+(bonus.hint||0),undo:CONFIG.initialResources+(bonus.undo||0),shuffle:CONFIG.initialResources+(bonus.shuffle||0)},highlight:[],message:'Tap a gold-bordered tile to begin.'}}
export function select(g:Game,key:number):Game{const t=g.board.find(t=>t.key===key);if(!t||g.reveal||g.status!=='playing'||!free(t,g.board))return g;const match=g.rack.find(r=>r.pair===t.pair);if(g.rack.length>=CONFIG.rackCapacity&&!match)return {...g,message:'Rack full. Undo, or shuffle and select a matching half.'};const board=exposePlayable(g.board.filter(b=>b.key!==key));if(match){const streak=g.streak+1,reward=CONFIG.streakRewards[streak as keyof typeof CONFIG.streakRewards] as {hint?:number,shuffle?:number}|undefined;return {...g,board,rack:g.rack.filter(r=>r.key!==match.key),completed:g.completed+1,streak,bestStreak:Math.max(g.bestStreak,streak),resources:{...g.resources,hint:g.resources.hint+(reward?.hint||0),shuffle:g.resources.shuffle+(reward?.shuffle||0)},started:true,reveal:t.pair,highlight:[],message:reward?`Streak bonus: ${reward.hint?'+1 Hint':'+1 Shuffle'}`:'A perfect pair.'}}return {...g,board,rack:[...g.rack,t],started:true,streak:g.rack.length?0:g.streak,highlight:[],message:g.rack.length===3?'Rack full. Undo or shuffle to recover.':'Find its other half.'}}
export function use(g:Game,r:Resource):Game{if(g.resources[r]<=0||g.status!=='playing'||g.reveal)return g;if(r==='undo'){if(!g.rack.length)return {...g,message:'No unmatched tile to undo.'};return {...g,board:exposePlayable([...g.board,g.rack[g.rack.length-1]]),rack:g.rack.slice(0,-1),resources:{...g.resources,undo:g.resources.undo-1},highlight:[],message:'Last tile restored.'}}if(r==='shuffle')return {...g,board:exposePlayable(redistribute(g.board,g.rack)),resources:{...g.resources,shuffle:g.resources.shuffle-1},highlight:[],message:'Fresh arrangement. Rack halves have priority.'};const playable=g.board.filter(t=>free(t,g.board));const mate=playable.find(t=>g.rack.some(r=>r.pair===t.pair));const pair=playable.find(t=>playable.some(b=>b.key!==t.key&&b.pair===t.pair));const highlight=mate?[mate.key]:pair?playable.filter(t=>t.pair===pair.pair).map(t=>t.key):[];return highlight.length?{...g,highlight,resources:{...g.resources,hint:g.resources.hint-1},message:'Follow the gold glow.'}:{...g,message:'No free match. Try undo or shuffle.',highlight:[]}}
export function tick(g:Game,seconds=1):Game{if(!g.started||g.reveal||g.status!=='playing')return g;return {...g,elapsed:g.elapsed+Math.max(0,seconds)}}
export function completionReward(elapsed:number){return CONFIG.completionRewards.find(t=>elapsed<=t.maxSeconds)!}
export function continueGame(g:Game):Game{return {...g,reveal:null,status:g.completed===CONFIG.pairCount?'won':g.status}}
