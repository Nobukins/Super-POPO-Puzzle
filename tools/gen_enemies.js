const L=require('../js/logic.js');
const SP={
 fuwa:{w:8,h:8,c:'Fooxx',len:[7,14],foe:2},
 nemu:{w:8,h:8,c:'Noox',len:[7,14],foe:2,ev:['wake']},
 mane:{w:8,h:8,c:'Mooxx',len:[8,15],foe:3},
 bomu:{w:8,h:8,c:'Oox',len:[7,15],need:['boom']},
 kabu:{w:8,h:8,c:'KBoox',len:[8,17],foe:2,box:'K'},
 mixA:{w:9,h:9,c:'FOooxx',len:[10,19],need:['boom'],foe:0},
 mixB:{w:9,h:9,c:'MNkDoox',len:[11,21],need:['open'],foe:2,ev:['wake']},
 mixC:{w:9,h:9,c:'KYBEooxx',len:[11,21],foe:3,box:'K'},
 mixD:{w:9,h:9,c:'FOMkDooox',len:[13,24],need:['open','boom']},
 last:{w:9,h:9,c:'FNOooxkD',len:[9,20],need:['open'],spin:1}};
const name=process.argv[2],sp=SP[name];let seed=+process.argv[3];const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},ri=n=>Math.floor(R()*n);
const SEQ=sp.spin?[...Array(8)].map(()=>[...Array(12)].map(()=>'<>'[ri(2)]).join('')):[''];
const foes=/[EYFNMOK]/g,best=[],T=Date.now()+(+process.argv[4])*1000,{w,h}=sp;
while(Date.now()<T){
 const g=[...Array(h)].map((_,y)=>[...Array(w)].map((_,x)=>(!x||!y||x==w-1||y==h-1)?'#':R()<(sp.spin?.22:sp.need&&sp.need.includes('boom')?.4:.31)?'#':'.'));
 if(sp.spin){for(let y=3;y<6;y++)for(let x=3;x<6;x++)g[y][x]='#';g[4][4]='R'}
 // つながりは しらべるが、ボムリンで あける 小部屋は のこす
 const free=[];g.forEach((r,y)=>r.forEach((c,x)=>c=='.'&&free.push([y,x])));if(!free.length)continue;
 const st=[free[ri(free.length)]],vis=new Set([st[0]+'']);while(st.length){const [y,x]=st.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[y+a,x+b];if(g[k[0]][k[1]]=='.'&&!vis.has(k+'')){vis.add(k+'');st.push(k)}}}
 const bm=sp.need&&sp.need.includes('boom');
 if(vis.size<(w-2)*(h-2)*(bm?.3:.5))continue;
 if(!bm)g.forEach((r,y)=>r.forEach((c,x)=>{if(c=='.'&&!vis.has(y+','+x))g[y][x]='#'}));
 const put=c=>{for(let i=0;i<40;i++){const x=1+ri(w-2),y=1+ri(h-2);if(g[y][x]!='.')continue;if(/[PEYNMOKB]/.test(c)&&g[y+1][x]!='#')continue;if(c=='F'&&g[y-1][x]!='#')continue;g[y][x]=c;return 1}return 0};
 if(![...'PG'+sp.c].every(put))continue;
 const map=g.map(r=>r.join(''));if(!L.isSettled(L.parse({map})))continue;
 let sum=0,ok=1,info=null,sc=0;
 for(const q of SEQ){
  const s=L.parse({map},q),a=L.solve(s,{limit:5000});if(!a||a.path.length<sp.len[0]-(sp.spin?2:1)||a.path.length>sp.len[1]){ok=0;break}
  if((!sp.spin||!info)&&sp.need&&!sp.need.every(n=>a.evs.some(e=>e.k==n)&&!L.solve(s,{ban:[n],limit:5000}))){ok=0;break}
  let nf=0;if(sp.foe){const f=L.solve(L.parse({map:map.map(r=>r.replace(foes,'.'))}),{limit:5000});nf=f?f.path.length:99;if(a.path.length-nf<sp.foe){ok=0;break}}
  const b=L.solve(s,{all:1,limit:sp.spin?9000:15000});if(!b||b.path.length>sp.len[1]+3){ok=0;break}
  if(sp.ev&&!sp.ev.every(n=>b.evs.some(e=>e.k==n))){ok=0;break}
  if(sp.box&&!b.evs.some(e=>e.k=='squash'&&e.by=='B'&&e.who==sp.box)){ok=0;break}
  sum+=b.path.length;const k=b.evs.filter(e=>!['step','rotate','clear','spin'].includes(e.k)).map(e=>e.k+(e.who?e.by+e.who:''));
  sc+=b.path.length+new Set(k).size*2+(nf?a.path.length-nf:0);
  info=info||{min:a.path,par:b.path,nf,ev:k.join()};
 }
 if(!ok)continue;best.push({sc:sc/SEQ.length,map,...info});best.sort((a,b)=>b.sc-a.sc);best.length=Math.min(best.length,2);
}
require('fs').writeFileSync(__dirname+'/out/'+name+'.json',JSON.stringify(best));
console.log('== '+name);best.forEach(b=>console.log(b.map.join('\n')+'\n',b.sc,b.min.length,b.par.length,b.par,'nf',b.nf,b.ev));
