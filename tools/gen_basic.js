// ランダムに めいろを つくり、ソルバーで「しかけが ほんとうに 必要な」ものだけ のこす
const L=require('../js/logic.js');
let seed=+process.argv[3]||1;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const ri=n=>Math.floor(R()*n);
const SPEC={
 chase:{w:7,h:7,E:1,o:1,len:[4,8],needFoe:1,ban:['squash']},
 wait:{w:7,h:7,E:1,o:1,x:1,len:[5,11],noW:1},
 squash:{w:8,h:8,E:1,o:1,x:1,len:[6,12],need:['squash']},
 pyon:{w:8,h:8,Y:1,o:2,x:2,len:[7,14],needFoe:2},
 key:{w:8,h:8,E:1,k:1,D:1,o:1,x:2,len:[9,17],need:['open'],needFoe:1},
 fuse:{w:9,h:8,E:1,Y:1,o:2,x:1,len:[7,16],want:'fuse',needFoe:1},
 box:{w:9,h:9,B:1,E:1,Y:1,o:2,x:2,len:[9,19],want:'boxsquash',needFoe:1},
 all:{w:9,h:9,B:1,E:1,Y:1,k:1,D:1,o:3,x:3,len:[13,30],need:['open'],want:'fuse',needFoe:2}};
const name=process.argv[2],sp=SPEC[name],T=Date.now()+(+process.argv[4]||60)*1000;
const best=[];
while(Date.now()<T){
  const {w,h}=sp,g=[...Array(h)].map((_,y)=>[...Array(w)].map((_,x)=>(!x||!y||x==w-1||y==h-1)?'#':R()<.34?'#':'.'));
  // つながった 1 部屋だけ のこす
  const free=[];g.forEach((r,y)=>r.forEach((c,x)=>c=='.'&&free.push([x,y])));if(free.length<12)continue;
  const st=[free[ri(free.length)]],vis=new Set([st[0]+'']);
  while(st.length){const [x,y]=st.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[x+a,y+b];if(g[k[1]][k[0]]=='.'&&!vis.has(k+'')){vis.add(k+'');st.push(k)}}}
  if(vis.size<(w-2)*(h-2)*.5)continue;
  g.forEach((r,y)=>r.forEach((c,x)=>{if(c=='.'&&!vis.has(x+','+y))g[y][x]='#'}));
  const put=(c,floor)=>{for(let i=0;i<40;i++){const x=1+ri(w-2),y=1+ri(h-2);if(g[y][x]=='.'&&(!floor||g[y+1][x]=='#')){g[y][x]=c;return}}};
  put('P',1);put('G');for(const c of 'EYB')for(let i=0;i<(sp[c]||0);i++)put(c,1);
  for(const c of 'Dkxo')for(let i=0;i<(sp[c]||0);i++)put(c);
  const map=g.map(r=>r.join(''));const J=map.join('');
  if(!/P/.test(J)||!/G/.test(J)||[...'EYBkDxo'].some(c=>J.split(c).length-1!=(sp[c]||0)))continue;
  const s=L.parse({map});if(!L.isSettled(s))continue;
  const lim={limit:9000};
  const a=L.solve(s,lim);if(!a||a.path.length<sp.len[0]-1||a.path.length>sp.len[1])continue;
  if(sp.need&&!sp.need.every(n=>a.evs.some(e=>e.k==n)&&!L.solve(s,{ban:[n],...lim})))continue;
  if(sp.noW&&(!a.path.includes('W')))continue;
  const noFoe=L.solve(L.parse({map:map.map(r=>r.replace(/[EY]/g,'.'))}),lim);
  const nf=noFoe?noFoe.path.length:99;
  if(sp.needFoe&&a.path.length-nf<sp.needFoe)continue;
  if(sp.want=='fuse'&&!a.evs.some(e=>e.k=='fuse'))continue;
  if(sp.want=='boxsquash'&&!a.evs.some(e=>e.k=='squash'&&e.by=='B'))continue;
  const b=L.solve(s,{all:1,limit:40000});if(!b||b.path.length>sp.len[1]+3)continue;
  const nw=sp.noW?L.solve(s,{acts:'LR<>',...lim}):null;
  let sc=a.path.length+(b.path.length-a.path.length)*.5+(a.path.length-nf)*1.5+new Set(a.path).size;
  if(sp.noW)sc+=nw?(nw.path.length-a.path.length):6;
  if(sp.want=='fuse'&&!L.solve(s,{ban:['fuse'],...lim}))sc+=5;
  best.push({sc,map,min:a.path,par:b.path,nf,ev:b.evs.filter(e=>!['step','rotate','clear'].includes(e.k)).map(e=>e.k+(e.by||'')).join(',')});
  best.sort((x,y)=>y.sc-x.sc);best.length=Math.min(best.length,3);
}
require('fs').writeFileSync(__dirname+'/out/'+name+'.json',JSON.stringify(best));
console.log('== '+name+' '+best.length);best.forEach(b=>console.log(b.map.join('\n')+'\n',b.sc,'min',b.min.length,b.min,'par',b.par.length,b.par,'noFoe',b.nf,b.ev));
