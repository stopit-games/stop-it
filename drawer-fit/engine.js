'use strict';
const tools = {
 ruler:{names:['定規','Ruler'],icon:'📏',color:'#e6ad51',cells:[[0,0],[1,0],[2,0],[3,0]]},
 scissors:{names:['ハサミ','Scissors'],icon:'✂️',color:'#b64b4c',cells:[[0,0],[1,0],[2,0],[0,1]]},
 eraser:{names:['消しゴム','Eraser'],icon:'▰',color:'#e5e0d8',cells:[[0,0],[1,0]]},
 tape:{names:['テープ','Tape'],icon:'◉',color:'#72aaa1',cells:[[0,0],[1,0],[0,1],[1,1]]},
 pen:{names:['ペン','Pen'],icon:'🖊',color:'#567da4',cells:[[0,0],[1,0],[2,0]]},
 clip:{names:['クリップ','Clip'],icon:'📎',color:'#b79bcd',cells:[[0,0]]},
 stapler:{names:['ホチキス','Stapler'],icon:'▰',color:'#64916b',cells:[[0,0],[1,0],[2,0],[1,1]]}
};
const levels=[
 {w:6,h:4,ids:['ruler','scissors','tape','eraser'],walls:[]},
 {w:3,h:6,ids:['ruler','scissors','pen','tape','eraser'],walls:[]},
 {w:6,h:5,ids:['ruler','scissors','pen','tape','eraser','stapler','clip'],walls:[[2,0],[2,1],[2,2],[2,3],[3,3],[4,3]]},
 {w:3,h:5,ids:['ruler','scissors','pen','eraser','clip'],walls:[]},
 {w:6,h:4,ids:['ruler','scissors','pen','tape','eraser','clip'],walls:[[2,0],[2,1],[2,2],[2,3],[0,0]]},
 {w:5,h:5,ids:['ruler','scissors','pen','tape','eraser','stapler','clip'],walls:[[2,0],[2,1],[2,2]]},
 {w:6,h:5,ids:['tape','stapler','scissors','eraser','pen','clip'],walls:[[2,0],[2,1],[2,2],[5,2],[0,3],[1,3],[2,3],[2,4],[3,4],[4,4],[5,4]],saveId:'drawer-7-v2'},
 {w:6,h:4,ids:['ruler','scissors','tape','pen','eraser','stapler'],walls:[[0,1],[1,1]]},
 {w:6,h:4,ids:['ruler','scissors','pen','eraser','stapler','clip'],walls:[[1,1],[4,1],[1,2],[4,2]]},
 {w:4,h:5,ids:['ruler','scissors','tape','pen','eraser'],walls:[[1,2],[2,2]]},
 {w:5,h:5,ids:['ruler','scissors','tape','pen','stapler','eraser'],walls:[[2,1],[2,2],[3,2]]},
 {w:4,h:6,ids:['tape','stapler','scissors','eraser','pen','clip'],walls:[[2,1],[0,2],[1,2],[2,2],[1,5]],saveId:'drawer-12-v2'},
 {w:6,h:5,ids:['ruler','tape','stapler','scissors','pen','clip'],walls:[[2,1],[3,1],[2,2],[3,2],[1,3],[2,3],[1,4],[2,4]],saveId:'drawer-13-v2'},
 {w:4,h:6,ids:['ruler','scissors','tape','pen','stapler','eraser','clip'],walls:[[1,1],[2,5]]},
 {w:5,h:5,ids:['ruler','scissors','tape','pen','stapler','eraser','clip'],walls:[[0,1],[4,1],[0,3]]},
 {w:5,h:4,ids:['ruler','scissors','tape','pen','eraser','clip'],walls:[[1,1],[3,1]]},
 {w:6,h:4,ids:['ruler','scissors','tape','pen','stapler','clip'],walls:[[2,1],[3,1],[2,2],[3,2]]},
 {w:6,h:5,ids:['ruler','scissors','tape','pen','stapler','eraser','clip'],walls:[[1,1],[2,1],[3,1],[1,2],[1,3],[3,3],[1,4],[2,4]],saveId:'drawer-18-v2'}
];
function shape(id,angle){
 let cells=tools[id].cells;
 for(let a=0;a<angle;a++){
  const bottom=Math.max(...cells.map(p=>p[1]));
  cells=cells.map(([x,y])=>[bottom-y,x]);
 }
 return cells;
}
function placementCells(level,state,id,placement){
 const walls=new Set(level.walls.map(String));
 const occupied=new Set();
 for(const [other,p] of Object.entries(state)){
  if(other===id||p.x==null)continue;
  for(const [x,y] of shape(other,p.a))occupied.add([p.x+x,p.y+y].toString());
 }
 return shape(id,placement.a).map(([x,y])=>{
  x+=placement.x;y+=placement.y;
  const key=[x,y].toString();
  let obstacle=null;
  if(x<0||y<0||x>=level.w||y>=level.h)obstacle='edge';
  else if(walls.has(key))obstacle='wall';
  else if(occupied.has(key))obstacle='tool';
  return {x,y,obstacle};
 });
}
function fits(level,state,id,placement){
 return placementCells(level,state,id,placement).every(cell=>!cell.obstacle);
}
function solve(level,turns=true,start={}){
 const order=level.ids.filter(id=>start[id]?.x==null).sort((a,b)=>tools[b].cells.length-tools[a].cells.length);
 const state={...start};
 function place(index){
  if(index===order.length)return {...state};
  const id=order[index];
  for(let a=0;a<(turns?4:1);a++)for(let y=0;y<level.h;y++)for(let x=0;x<level.w;x++){
   const p={x,y,a};
   if(!fits(level,state,id,p))continue;
   state[id]=p;
   const solved=place(index+1);
   if(solved)return solved;
   delete state[id];
  }
  return null;
 }
 return place(0);
}
if(typeof module!=='undefined')module.exports={tools,levels,shape,fits,solve,placementCells};
