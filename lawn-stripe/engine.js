'use strict';
const lawns = [
 ['.....','.###.','.###.','.###.','S....'],
 ["..#...","......","......",".#.##.","S#...."],
 ["...#..#","#..#...",".......","...#...","......#","S.#...."],
 ["......","..##..","#.##..","....##","......","S.#..."],
 ["..#....",".......","#......",".#####.",".......","S...#.."],
 ["......#",".......",".###...","#....##","#..#...",".......","S..#..."]
];
const vectors={up:[-1,0],right:[0,1],down:[1,0],left:[0,-1]};
function garden(rows){
 const width=rows[0].length, cells=rows.join('').split('');
 const start=cells.indexOf('S');
 let goal=0n;
 cells.forEach((tile,i)=>{if(tile!=='#')goal|=1n<<BigInt(i)});
 return {width,height:rows.length,cells,start,goal};
}
function walk(level,position,direction){
 const [dr,dc]=vectors[direction], route=[];
 let r=Math.floor(position/level.width)+dr,c=position%level.width+dc;
 while(r>=0&&r<level.height&&c>=0&&c<level.width&&level.cells[r*level.width+c]!=='#'){
  route.push(r*level.width+c);
  r+=dr;c+=dc;
 }
 return route;
}
function cut(mask,cell){return mask|(1n<<BigInt(cell))}
function shortest(level){
 const queue=[{position:level.start,mask:cut(0n,level.start),path:[]}];
 const seen=new Set();
 for(let i=0;i<queue.length;i++){
  const {position,mask,path}=queue[i];
  if(mask===level.goal)return path;
  for(const d of Object.keys(vectors)){
   const route=walk(level,position,d);
   if(!route.length)continue;
   const end=route.at(-1),grown=route.reduce(cut,mask), key=end+':'+grown;
   if(seen.has(key))continue;
   seen.add(key);
   queue.push({position:end,mask:grown,path:[...path,d]});
  }
 }
 return null;
}
if(typeof module!=='undefined')module.exports={lawns,vectors,garden,walk,shortest,cut};
