'use strict';
const stages = [
 {n:4, trees:[2,13], rows:[1,0,0,1], cols:[0,1,1,0]},
 {n:5, trees:[13,11,5], rows:[1,1,0,1,0], cols:[1,1,0,1,0]},
 {n:6, trees:[14,7,23,20,10], rows:[1,1,2,0,1,0], cols:[0,2,1,1,0,1]},
 {n:5, trees:[6,8,22,24], rows:[0,2,0,0,2], cols:[1,1,0,1,1]},
 {n:6, trees:[12,14,24,26,34], rows:[0,0,2,0,0,3], cols:[1,1,1,1,0,1]},
 {n:6, trees:[11,15,21,24,33], rows:[1,0,1,1,1,1], cols:[0,1,1,0,2,1]},
 {n:6, trees:[3,11,16,17,27,32], rows:[2,0,1,1,0,2], cols:[0,1,1,2,0,2]},
 {n:7, trees:[13,24,29,34,38,42], rows:[1,0,0,2,0,3,0], cols:[1,1,1,0,1,0,2]},
 {n:7, trees:[2,7,12,15,24,36,38], rows:[1,2,1,1,0,1,1], cols:[2,1,2,0,1,0,1]},
 {n:6, trees:[1,4,10,21,25,27], rows:[2,1,1,0,0,2], cols:[1,1,0,3,0,1]},
 {n:7, trees:[1,11,18,21,27,36,48], rows:[1,1,1,1,1,1,1], cols:[3,0,0,1,1,1,1]},
 {n:6, trees:[2,6,8,18,27,29,34], rows:[1,1,1,2,1,1], cols:[2,1,0,2,0,2]},
 {n:7, trees:[1,11,21,25,37,39,47], rows:[1,1,1,1,1,0,2], cols:[2,0,1,0,1,2,1]},
 {n:7, trees:[5,6,8,10,32,33,36,44], rows:[1,3,0,1,1,0,2], cols:[1,1,1,2,1,1,1]},
 {n:7, trees:[14,19,23,26,29,39,40,45], rows:[0,1,1,1,2,1,2], cols:[1,1,2,0,1,1,2]},
 {n:7, trees:[2,5,8,16,29,33,37,40], rows:[2,1,1,2,0,2,0], cols:[1,2,0,2,1,1,1]},
 {n:7, trees:[2,5,10,18,20,31,36,39,47], rows:[3,0,1,1,1,1,2], cols:[0,1,1,2,2,0,3]},
 {n:7, trees:[2,7,12,14,24,25,27,40,43], rows:[1,2,1,1,2,1,1], cols:[2,1,1,1,1,1,2]}
];
function distances(a,b,n){
 return [Math.abs(Math.floor(a/n)-Math.floor(b/n)),Math.abs(a%n-b%n)];
}
function adjacent(a,b,n){
 const [r,c]=distances(a,b,n);
 return r+c===1;
}
function touching(a,b,n){
 return a!==b&&Math.max(...distances(a,b,n))===1;
}
function pairing(trees,tents,n){
 const owners=new Map();
 function assign(tree,seen){
  for(const tent of tents){
   if(seen.has(tent)||!adjacent(tree,tent,n))continue;
   seen.add(tent);
   if(!owners.has(tent)||assign(owners.get(tent),seen)){
    owners.set(tent,tree);
    return true;
   }
  }
  return false;
 }
 return trees.every(tree=>assign(tree,new Set()));
}
function totals(stage,tents){
 const rows=Array(stage.n).fill(0),cols=[...rows];
 for(const p of tents){rows[Math.floor(p/stage.n)]++;cols[p%stage.n]++}
 return [rows,cols];
}
function inspect(stage,tents){
 const [rows,cols]=totals(stage,tents);
 const conflicts=tents.filter(p=>!stage.trees.some(t=>adjacent(p,t,stage.n))||tents.some(q=>touching(p,q,stage.n)));
 const counts=rows.every((v,i)=>v===stage.rows[i])&&cols.every((v,i)=>v===stage.cols[i]);
 const pairs=counts&&pairing(stage.trees,tents,stage.n);
 return {rows,cols,conflicts,counts,pairs,complete:pairs&&!conflicts.length};
}
function solve(stage){
 const {n,trees,rows,cols}=stage,results=[],placed=[],used=Array(n).fill(0);
 function row(r){
  if(r===n){if(inspect(stage,placed).complete)results.push([...placed]);return}
  function select(c,left){
   if(!left){row(r+1);return}
   for(let j=c;j<=n-left;j++){
    const p=r*n+j;
    if(used[j]>=cols[j]||trees.includes(p)||!trees.some(t=>adjacent(p,t,n))||placed.some(q=>touching(p,q,n)))continue;
    placed.push(p);used[j]++;
    select(j+1,left-1);
    placed.pop();used[j]--;
   }
  }
  select(0,rows[r]);
 }
 row(0);
 return results;
}
if(typeof module!=='undefined')module.exports={stages,adjacent,touching,pairing,inspect,solve};
