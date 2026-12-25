/* Carta PE, the out-of-home boards, redrawn. Units: the wide board is 1600 x 900, the tall one 540 x 960.
   Everything sits on a true isometric grid, so the boxes are real boxes with real rotations. */
function PEBoards(A){ /* A: {sans, serif, logo, qr} */
 const E1=[.8660,-.5],E3=[.8660,.5],CW=214.77,CH=94.9,CD=97.2,DX=186,DY=107.39,X0=832,Y0=496, OR='#F0845F', LN=A.ln||'#cfcfcf', cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
 /* smooth reading of measured keyframes */
 const tab=K=>{ const n=K.length,d=[],m=[]; for(let i=0;i<n-1;i++) d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0])); for(let i=0;i<n;i++) m.push(i===0||i===n-1||d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])); return t=>{ if(t<=K[0][0]) return K[0][1]; if(t>=K[n-1][0]) return K[n-1][1]; let i=0; while(t>K[i+1][0]) i++; const h=K[i+1][0]-K[i][0],u=(t-K[i][0])/h,v=1-u; return K[i][1]*(1+2*u)*v*v+m[i]*h*u*v*v+K[i+1][1]*u*u*(3-2*u)-m[i+1]*h*u*u*v; }; };
 const multi=K=>{ const f=K[0].slice(1).map((_,j)=>tab(K.map(k=>[k[0],k[j+1]]))); return t=>f.map(g=>g(t)); };
 /* columns closing over their gaps, in px */
 const fall={ C:tab([[2.2,0],[2.4,3],[2.6,9.5],[2.8,18],[3,29],[3.2,38],[3.4,48],[3.6,57],[3.8,67],[4,74],[4.2,81],[4.4,86],[4.6,91],[4.8,93],[5.1,94.9]]),
  B:tab([[3.05,0],[3.4,2],[3.6,7],[3.8,15],[4,24],[4.2,35],[4.4,45],[4.6,55],[4.8,63],[5,72],[5.3,81],[5.6,90],[5.9,93],[6.3,94.9]]),
  D4:tab([[2.95,0],[3.2,5],[3.4,14],[3.6,24],[3.8,35],[4,45],[4.2,56],[4.4,65],[4.6,75],[4.8,83],[5,89],[5.3,93.5],[5.6,94.9]]),
  D2:tab([[3.35,0],[3.6,8],[3.8,17],[4,26],[4.2,34],[4.4,42],[4.6,50],[4.8,56],[5,64],[5.3,73],[5.6,81],[5.9,86],[6.2,89],[6.9,94.9]]) };
 const up=tab([[0,1],[.05,.87],[.15,.465],[.25,.21],[.35,.085],[.55,.02],[.8,0]]), upD=tab([[7.08,2],[7.2,1.89],[7.3,1.52],[7.4,.945],[7.6,.32],[7.8,.055],[8.05,0]]);
 const COL=[{h:[]},{h:[3],s:7.05,g:4,l:.1},{h:[2],s:7.12,g:3,l:.1},{h:[2,4],s:7.37,g:5,l:.155},{h:[]}], CELLS=9, BK=A.bk||'#000'; let LW=1; /* line weight, for small sizes */
 const shift=(i,j,t)=>{ /* how far cell j of column i sits below its place */ const c=COL[i]; if(!c.h.length) return 0;
  if(t<7){ if(i===1) return j<3?fall.B(t):0; if(i===2) return j<2?fall.C(t):0; return j<2?fall.D4(t)+fall.D2(t):j<4?fall.D4(t):0; }
  if(i===3&&j<3) return upD(t)*CH; if(j<c.g) return up(t-c.s)*CH; return up(t-c.s-(j-c.g+1)*c.l)*CH; };
 /* error cells: when they light, when they leave */
 const ERR=[{k:'SUD',i:3,j:2,s:'#SUM!',on:tab([[.98,0],[1.01,.12],[1.14,1]]),go:3.45},{k:'VAL',i:3,j:4,s:'#VALUE!',on:tab([[.85,0],[.88,.14],[1.01,1]]),go:2.82},{k:'REF',i:2,j:2,s:'#REF!',on:tab([[.3,0],[.36,.12],[.49,.7],[.62,.74],[.7,1]]),tx:.55,go:.66},{k:'SUB',i:1,j:3,s:'#SUM!',on:tab([[.85,0],[.88,.14],[1.01,.7],[1.14,.74],[1.24,1]]),go:3.24}];
 const grow={SUB:tab([[.88,.55],[1.01,.74],[1.27,1]]),VAL:tab([[.88,.6],[1.01,.82],[1.16,1]]),SUD:tab([[1.01,.6],[1.14,.8],[1.3,1]]),REF:tab([[.55,.75],[.68,1]])};
 const pop=tab([[.55,0],[.62,-14],[.66,0],[.75,43.5],[.88,57],[1.01,66],[1.14,72],[1.27,77],[1.4,81],[1.53,84],[1.7,84],[1.79,81],[1.92,30],[2,-28.5],[2.08,-42],[2.18,-43],[2.23,-34],[2.27,0],[2.3,36]]);
 const rec={SUB:tab([[2.95,0],[3.15,-7],[3.2,-7],[3.24,0]]),SUD:tab([[3.15,0],[3.38,-7],[3.42,-7],[3.45,0]]),VAL:tab([[2.55,0],[2.74,-7],[2.78,-7],[2.82,0]])};
 const POSE={
  REF:multi([[2.3,1286.2,458.7,0,0,0],[2.4,1388,526,.02,-.03,.02],[2.6,1419.6,550.3,.04,-.07,.05],[2.8,1428.7,581.7,.04,-.13,.1],[3,1437,619.3,.02,-.17,.14],[3.2,1444.5,666.5,.015,-.2,.21],[3.4,1452,716.6,.01,-.24,.27],[3.6,1459,767.4,-.01,-.285,.325],[3.8,1465,820,-.035,-.32,.39],[4,1468,872,-.07,-.355,.435],[4.2,1472,924,-.1,-.39,.48],[4.5,1477,1003,-.14,-.43,.54],[4.9,1482,1110,-.18,-.47,.6]]),
  SUB:multi([[3.24,1069,642.9,0,0,0],[3.3,1131.8,679,0,-.03,0],[3.36,1167,700,.03,-.08,-.005],[3.47,1177.9,706,.045,-.14,-.035],[3.6,1187,717.6,.07,-.21,-.08],[3.8,1197,739.5,.1,-.26,-.12],[4,1202.5,769,.11,-.305,-.16],[4.2,1208.5,809,.125,-.34,-.19],[4.4,1212,853,.13,-.375,-.225],[4.6,1215.5,900,.14,-.40,-.25],[4.8,1219,948,.145,-.425,-.275],[5,1222,998,.15,-.45,-.30],[5.4,1228,1100,.16,-.48,-.33]]),
  SUD:multi([[3.45,1441,333.3,0,0,0],[3.5,1488,361,.015,.025,.02],[3.6,1527,387.5,.08,.11,.14],[3.73,1533,393,.13,.17,.21],[3.86,1537,402.5,.18,.19,.265],[4,1540.5,417.5,.215,.22,.315],[4.2,1544,447,.265,.25,.38],[4.4,1545,484,.3,.275,.44],[4.6,1547,523,.32,.295,.49],[4.8,1547,570.5,.355,.32,.55],[5,1547,617.6,.37,.33,.61],[5.3,1547.5,687.5,.385,.335,.67],[5.6,1546.5,758,.4,.345,.745],[5.9,1545.5,860,.41,.35,.82],[6.2,1545,985,.42,.355,.88],[6.4,1545,1080,.42,.36,.92]]),
  VAL:multi([[2.82,1441,522.7,0,0,0],[2.9,1488,549.5,0,.035,.02],[3,1515,567.5,.005,.13,.10],[3.15,1525,579,.005,.24,.2],[3.3,1528.5,589,0,.33,.285],[3.47,1531,603,-.03,.38,.335],[3.6,1533,622,-.055,.41,.38],[3.8,1535.5,658,-.09,.45,.44],[4,1538.5,692,-.125,.465,.47],[4.2,1542,737.5,-.155,.47,.51],[4.4,1545,787,-.175,.47,.57],[4.6,1548,838,-.185,.46,.63],[4.8,1552,895,-.18,.43,.70],[5,1556,950,-.185,.40,.76],[5.4,1562,1045,-.2,.36,.85]]) };
 /* rotation vector to matrix */
 const rot=(x,y,z)=>{ const a=Math.hypot(x,y,z)||1e-9,c=Math.cos(a),s=Math.sin(a),C=1-c; x/=a;y/=a;z/=a; return [c+x*x*C,x*y*C-z*s,x*z*C+y*s,y*x*C+z*s,c+y*y*C,y*z*C-x*s,z*x*C-y*s,z*y*C+x*s,c+z*z*C]; };
 const pj=(x,y,z)=>[x*E1[0]+z*E3[0],x*E1[1]+y+z*E3[1]];
 const FC=[{n:[0,0,-1],u:[-1,0,0],v:[0,1,0],c:OR},{n:[1,0,0],u:[0,0,-1],v:[0,1,0],c:BK},{n:[0,1,0],u:[1,0,0],v:[0,0,-1],c:BK},{n:[0,-1,0],u:[1,0,0],v:[0,0,1],c:BK},{n:[-1,0,0],u:[0,0,1],v:[0,1,0],c:'#fff'},{n:[0,0,1],u:[1,0,0],v:[0,1,0],c:OR,t:1}];
 const poly=(c,p)=>{ c.beginPath(); p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.closePath(); };
 const label=(c,s,o,u,v,size,al=1)=>{ /* type lying on a face: u along, v down */ c.save(); c.transform(u[0],u[1],v[0],v[1],o[0],o[1]); c.font=`400 ${size}px ${A.sans}`; c.fillStyle='#0d0d0d'; c.globalAlpha*=al; c.textAlign='center'; c.textBaseline='alphabetic'; c.letterSpacing='0px'; c.fillText(s,size*.11,size*.40); c.restore(); };
 function box(c,x,y,r,s,k=1,lw=2.3){ const R=rot(...r), ap=v=>[R[0]*v[0]+R[1]*v[1]+R[2]*v[2],R[3]*v[0]+R[4]*v[1]+R[5]*v[2],R[6]*v[0]+R[7]*v[1]+R[8]*v[2]], H=[CW/2*k,CH/2*k,CD/2*k], P=v=>{ const q=ap([v[0]*H[0],v[1]*H[1],v[2]*H[2]]), z=pj(...q); return [x+z[0],y+z[1]]; };
  c.lineJoin='round'; FC.forEach(f=>{ const n=ap(f.n); if(-n[0]-n[1]+n[2]<=1e-4) return; const q=(a,b)=>P([f.n[0]+f.u[0]*a+f.v[0]*b,f.n[1]+f.u[1]*a+f.v[1]*b,f.n[2]+f.u[2]*a+f.v[2]*b]); poly(c,[q(-1,-1),q(1,-1),q(1,1),q(-1,1)]); c.fillStyle=f.c; c.fill(); c.strokeStyle='#fff'; c.lineWidth=lw*LW; c.globalAlpha=f.c===BK?.72:.95; c.stroke(); c.globalAlpha=1; if(f.t){ const U=pj(...ap(f.u)),V=pj(...ap(f.v)); label(c,s,q(0,0),U,V,37.5*k); } }); }
 const line=(c,a,b)=>{ c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
 /* type set to the widths measured off the board */
 function fit(c,s,font,x0,x1,y,size,col){ c.save(); c.font=font.replace('$',size); c.textBaseline='alphabetic'; c.letterSpacing='0px'; const m=c.measureText(s), w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight, k=(x1-x0)/w; const ls=(x1-x0-w)/(s.length-1); c.letterSpacing=ls.toFixed(3)+'px'; const m2=c.measureText(s); c.fillStyle=col; c.fillText(s,x0+m2.actualBoundingBoxLeft,y); c.restore(); }
 function lockup(c,x,y,stack){ c.lineJoin='miter'; c.strokeStyle='#fff'; c.lineWidth=10*LW; c.strokeRect(x+5,y+5,372,157); if(A.logo) c.drawImage(A.logo,x+44,y+29,295,100); const tx=stack?x+12:x+436, ty=stack?y+246:y+68; fit(c,'The New Standard',`600 $px ${A.sans}`,tx,tx+361,ty,42.6,'#fff'); c.fillStyle='#E2704B'; c.fillRect(tx,ty+15,360,3.2); fit(c,'in Private Equity',`400 $px ${A.serif}`,tx+6,tx+361,ty+62.5,43,'#c9c9c9'); }
 /* the sheet itself. M: which of the five measured columns stands at each place, left to right */
 function sheet(c,t,M,BOT,rows,names){
  c.lineCap='butt'; c.lineJoin='miter';
  for(let p=M.length-1;p>=0;p--){ const i=M[p], x=X0+DX*p, y=Y0-DY*p, sh=shift(i,0,t), F=(j,u,v,s)=>[x+DX*u,y-DY*u+CH*(j+v)+s];
   c.strokeStyle=LN; c.lineWidth=2.3*LW; const tl=[x,y+sh], tr=[x+DX,y-DY+sh], b=p=>[p[0]-CD*E3[0],p[1]-CD*E3[1]];
   poly(c,[tl,b(tl),[b(tl)[0],BOT],[x,BOT]]); c.fillStyle=BK; c.fill(); poly(c,[tl,tr,b(tr),b(tl)]); c.fill(); poly(c,[tl,tr,[x+DX,BOT],[x,BOT]]); c.fill();
   const cells=Array.from({length:rows},(_,j)=>({j,s:shift(i,j,t)}));
   /* gaps first: the floor inside, hatched */
   const H=COL[i].h; if(t<7) H.forEach(h=>{ const e=ERR.find(q=>q.i===i&&q.j===h), pushed=e.k==='REF'?(t<2.3?pop(t):1):(t<e.go?rec[e.k](t):1); const gone=e.k==='REF'?t>=2.27:t>=e.go; if(!(gone||pushed<-.5)) return; const top=h-1, st=shift(i,top,t), sb=shift(i,h+1,t); const p=[F(top,0,1,st),F(top,1,1,st),F(h+1,1,0,sb),F(h+1,0,0,sb)]; if(p[3][1]-p[0][1]<.8) return; c.save(); poly(c,p); c.clip(); c.fillStyle=BK; c.fill(); const f0=F(h+1,0,0,sb), f1=F(h+1,1,0,sb); c.lineWidth=2*LW; for(let k=0;k<7;k++){ const q=k*13.45, dx=q*.866, dy=q*.5; line(c,[f0[0]-dx,f0[1]-dy],[f1[0]-dx,f1[1]-dy]); } line(c,f1,[f1[0]-CD*E3[0],f1[1]-CD*E3[1]]);
    if(!gone){ /* pushed back into the wall */ const z=pushed*.866, zy=pushed*.5, d=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{ const m=F(h,.5+u,.5+v,sb&&st?st:st); return [m[0]+z,m[1]+zy]; }); poly(c,d); c.fillStyle=OR; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.6*LW; c.globalAlpha=.8; c.stroke(); c.globalAlpha=1; label(c,e.s,[(d[0][0]+d[2][0])/2,(d[0][1]+d[2][1])/2],E1,[0,1],37.5); }
    c.restore(); });
   /* cells */
   c.strokeStyle=LN; c.lineWidth=2.1*LW; cells.forEach(({j,s})=>{ const miss=t<7&&H.includes(j); if(j===0){ poly(c,[F(0,0,0,s),F(0,1,0,s),F(0,1,1,s),F(0,0,1,s)]); c.fillStyle='#fff'; c.fill(); if(names[p]) label(c,names[p],F(0,.5,.5,s),E1,[0,1],35); c.lineWidth=1.6*LW; c.stroke(); c.lineWidth=2.1*LW; }
    else if(!miss){ line(c,F(j,0,0,s),F(j,1,0,s)); line(c,F(j,0,1,s),F(j,1,1,s)); }
    else { const e=ERR.find(q=>q.i===i&&q.j===j), st=e.k==='REF'; const here=st?t<.66:t<e.go&&rec[e.k](t)>-.5; const al=e.on(t); if(st?t<2.27:t<e.go){ line(c,F(j,0,0,s),F(j,1,0,s)); line(c,F(j,0,1,shift(i,j+1,t)),F(j,1,1,shift(i,j+1,t))); } if(here&&al>0){ const so=shift(i,j,t); poly(c,[F(j,0,0,so),F(j,1,0,so),F(j,1,1,so),F(j,0,1,so)]); c.globalAlpha=al; c.fillStyle=OR; c.fill(); c.globalAlpha=1; c.lineWidth=1.6*LW; c.stroke(); c.lineWidth=2.1*LW; if(!(e.tx&&t<e.tx)) label(c,e.s,F(j,.5,.5,so),E1,[0,1],37.5*grow[e.k](t),al<.5?.6:1); } } });
   if(t<7||!H.length){ line(c,tl,[x,BOT]); line(c,tr,[x+DX,BOT]); } else cells.forEach(({j,s})=>{ line(c,F(j,0,0,s),F(j,0,1,s)); line(c,F(j,1,0,s),F(j,1,1,s)); }); poly(c,[tl,tr,b(tr),b(tl)]); c.stroke(); line(c,b(tl),[b(tl)[0],BOT]);
  }
  const by=(k,fn)=>{ const e=ERR.find(q=>q.k===k), n=M.indexOf(e.i)-e.i; c.save(); c.translate(DX*n,-DY*n); fn(e,BOT+DY*n+CW); c.restore(); };
  if(t>=.66&&t<2.3&&pop(t)>0) by('REF',()=>depthBox(c,1297,465,pop(t),'#REF!'));
  [['SUD',3.45,6.4],['VAL',2.82,5.4],['REF',2.3,4.9],['SUB',3.24,5.4]].forEach(([k,a,b])=>{ if(t<a) return; by(k,(e,floor)=>{ let p; if(t<=b-.35) p=POSE[k](t); else { /* past the measured frames it simply keeps falling */ const q=b-.35, u=t-q, P=POSE[k](q), O=POSE[k](q-.15); p=P.map((v,i)=>v+(v-O[i])/.15*u*(i>1?Math.exp(-u*.25):1)+(i===1?260*u*u:0)); if(p[1]>floor) return; } emerge(c,k,t,p,e); }); });
 }
 function big(c,t){ c.save(); c.beginPath(); c.rect(0,0,1600,900); c.clip(); c.fillStyle=BK; c.fillRect(0,0,1600,900); LW=1; sheet(c,t,[0,1,2,3,4],1000,CELLS,'ABCD');
  lockup(c,51,61,false); fit(c,'Pull fund data',`600 $px ${A.sans}`,57,681,412,98,'#fff'); fit(c,'without',`400 $px ${A.serif}`,54,424,523,103,'#c9c9c9'); fit(c,'pulling teeth',`400 $px ${A.serif}`,54,653,633,103,'#c9c9c9'); if(A.qr) c.drawImage(A.qr,50,788,70,72); c.restore(); }
 /* the sheet on its own, as a backdrop: s px per unit, x and y where the front corner of column A goes, h how far down it runs */
 function wall(c,t,M,s,x,y,h,lw){ c.save(); c.translate(x-X0*s,y-Y0*s); c.scale(s,s); LW=lw||1; const B=Y0+(h-y)/s+20; sheet(c,t,M,B,Math.ceil((B-Y0)/CH)+M.length+1,'ABCDEFGH'); LW=1; c.restore(); }
 /* a box sliding straight out of its cell: only what has cleared the wall shows */
 function depthBox(c,x,y,z,s){ if(z<=0) return; const hw=CW/2,hh=CH/2, P=(a,b,d)=>{ const q=pj(a*hw,b*hh,d); return [x+q[0],y+q[1]]; }; c.lineJoin='round'; c.lineWidth=2.3*LW; c.strokeStyle='#fff'; [[[P(-1,-1,0),P(1,-1,0),P(1,-1,z),P(-1,-1,z)],BK,.6],[[P(-1,-1,0),P(-1,-1,z),P(-1,1,z),P(-1,1,0)],'#fff',.95],[[P(-1,-1,z),P(1,-1,z),P(1,1,z),P(-1,1,z)],OR,.95]].forEach(([p,f,al])=>{ poly(c,p); c.fillStyle=f; c.fill(); c.globalAlpha=al; c.stroke(); c.globalAlpha=1; }); label(c,s,P(0,0,z),E1,[0,1],37.5); }
 function emerge(c,k,t,p,e){ /* the pose is the centre of the front half: boxes are seated with their face on the wall */ const [x,y,a,b,g]=p, d=Math.hypot(a,b,g); const e0=C0[k], z=((x-e0[0]+42.1)*.866+(y-e0[1]+24.3)*.5); if(d<.05&&z<CD) return depthBox(c,e0[0],e0[1],z,e.s); box(c,x-CO[k](t)[0],y-CO[k](t)[1],[a,b,g],e.s); }
 const C0={REF:[1297,465],VAL:[1483,547],SUB:[1111,667.2],SUD:[1483,357.6]}, FRONT={}, zero=()=>[0,0], CO={REF:zero,VAL:zero,SUB:zero,SUD:zero};
 /* the tall board: the same boxes come down it, one fall curve, three start times */
 const drop=tab([[4.6,-560],[5.0,-236],[5.15,-140],[5.3,-76],[5.45,5],[5.6,86],[5.75,176],[6,340],[6.2,479],[6.4,614],[6.6,747],[6.8,872],[7,988],[7.2,1092],[7.5,1230]]);
 const SIDE=[{x:282.3,r:[.479,.279,.967],k:1.349,s:'#SUM!',d:0},{x:286.5,r:[.172,-.563,-.44],k:1.328,s:'#SUM!',d:.85},{x:282.4,r:[-.145,-.472,.587],k:1.285,s:'#REF!',d:1.9,yo:7},{x:292,r:[-.518,-.547,.53],k:1.345,s:'#VALUE!',d:2.95}];
 function side(c,t){ c.save(); c.beginPath(); c.rect(0,0,540,960); c.clip(); c.fillStyle=BK; c.fillRect(0,0,540,960); if(A.qr) c.drawImage(A.qr,80,817,70,72); SIDE.forEach(b=>{ const u=t-b.d; if(u>4.6&&u<7.5) box(c,b.x,drop(u)+(b.yo||0),b.r,b.s,b.k,2.4); }); lockup(c,83,82,true); c.restore(); }
 return {big,side,wall,DX,DY,CH,LEN:12.88,_:{POSE,C0}};
}
