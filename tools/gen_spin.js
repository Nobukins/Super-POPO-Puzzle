const L=require('../js/logic.js');let seed=+process.argv[2];const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},ri=n=>Math.floor(R()*n);
const SEQ=[...Array(14)].map(()=>[...Array(12)].map(()=>'<>'[ri(2)]).join(''));
const w=9,h=9,best=[],T=Date.now()+30000;
while(Date.now()<T){
 const g=[...Array(h)].map((_,y)=>[...Array(w)].map((_,x)=>(!x||!y||x==8||y==8)?'#':R()<.24?'#':'.'));
 for(let y=3;y<6;y++)for(let x=3;x<6;x++)g[y][x]='#';g[4][4]='R';if(g[4][2]!='.')continue;
 const st=[[4,2]],vis=new Set(['4,2']);while(st.length){const [y,x]=st.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const Y=y+a,X=x+b;if(g[Y][X]=='.'&&!vis.has(Y+','+X)){vis.add(Y+','+X);st.push([Y,X])}}}
 if(vis.size<27)continue;g.forEach((r,y)=>r.forEach((c,x)=>{if(c=='.'&&!vis.has(y+','+x))g[y][x]='#'}));
 const put=(c,f)=>{for(let i=0;i<40;i++){const x=1+ri(7),y=1+ri(7);if(g[y][x]=='.'&&(!f||g[y+1][x]=='#')){g[y][x]=c;return 1}}return 0};
 if(!(put('P',1)&&put('G')&&put('E',1)&&put('B',1)&&put('o')&&put('o')&&put('x')))continue;
 const map=g.map(r=>r.join(''));if(!L.isSettled(L.parse({map})))continue;
 let ok=1,sum=0,spins=0,mn=99,mx=0,kill=0;const ps=new Set;
 for(const q of SEQ){const s=L.parse({map},q),a=L.solve(s,{limit:4000});if(!a||a.path.length<6){ok=0;break}
  const b=L.solve(s,{all:1,limit:12000});if(!b||b.path.length>22){ok=0;break}
  const n=b.path.length;sum+=n;mn=Math.min(mn,n);mx=Math.max(mx,n);ps.add(b.path);spins+=b.evs.filter(e=>e.k=='spin').length;kill+=b.evs.some(e=>e.who=='R')}
 if(!ok)continue;const sc=sum/14+spins/14*2+ps.size*.5+(kill>0&&kill<14?3:0);best.push({sc,map,mn,mx,spins:spins/14,kill,v:ps.size});best.sort((a,b)=>b.sc-a.sc);best.length=Math.min(best.length,2)}
require('fs').writeFileSync(__dirname+'/out/spin'+process.argv[2]+'.json',JSON.stringify(best));best.forEach(b=>console.log(b.map.join('\n'),JSON.stringify({...b,map:0})));
