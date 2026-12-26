/* FOUR HOUSES. What if families of car makers had been clans, and made armoured masks?
   Four masks, one 16-second loop: each one is pushed into the shape of the next while it spins.
   Modelled, lit and drawn in code: no video, no textures, no 3D files. */
{
const T=THREE,V3=(x,y,z)=>new T.Vector3(x,y,z),$=i=>document.getElementById(i);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v);};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 1. sculpting: solid shapes as distance fields ---------- */
const len=Math.hypot;
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{const X=(x-cx)/a,Y=(y-cy)/b,Z=(z-cz)/c,k=len(X,Y,Z);return (k-1)*k/Math.max(1e-6,len(X/a,Y/b,Z/c));};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
const smax=(a,b,k)=>-smin(-a,-b,k);
const visorCore=(x,y,z)=>{const ax=Math.abs(x),zz=z-.28+.2*x*x;
  const ry=.655+.085*ss(.15,.8,ax)-.05*ss(.95,1.25,ax),rx=1.24,rz=.6;
  const k=Math.pow(Math.pow(ax/rx,2.7)+Math.pow(Math.abs(y)/ry,2.7)+Math.pow(Math.abs(zz)/rz,2.7),1/2.7);
  let d=(k-1)*.62;
  d=smax(d,-(len(x*.95,(y+.86)*1,(z-.75)*.6)-.36),.22);  /* room for the nose */
  return d;};
const march=(fn,x,y,z0=1.6)=>{let z=z0;for(let i=0;i<60;i++){const d=fn(x,y,z);if(d<.002)return z;z-=Math.max(.004,d*.8);if(z<-2)return null;}return z;};
/* sensor dimples dotted round the edge of the visor */
const DIM=[[1.0,-.2],[.6,-.5],[.95,.36]].flatMap(([x,y])=>[[x,y],[-x,y]]).map(([x,y])=>[x,y,(march(visorCore,x,y)??.3)+.062]);
const visor=(x,y,z)=>{let d=visorCore(x,y,z);if(d>.3)return d;for(const p of DIM)d=smax(d,-(len(x-p[0],y-p[1],z-p[2])-.095),.05);return d;};
const faceSolid=(x,y,z)=>{const ax=Math.abs(x);
  let d=ell(x,y,z,0,-.5,-.12,.98,.98,.98);
  d=smin(d,ell(x,y,z,0,-1.2,.1,.86,.66,.8),.34);
  d=smin(d,ell(ax,y,z,.58,-.84,.42,.38,.32,.36),.26);      /* cheekbones */
  d=smin(d,ell(x,y,z,0,-.82,.68,.42,.3,.3),.24);          /* upper lip */
  d=smin(d,ell(x,y,z,0,-1.62,.46,.5,.3,.38),.3);        /* chin */
  return d;};
const grin=(x,z)=>{const a=Math.abs(Math.atan2(x,z+.25));return[a,-1.27+.34*a*a,.15*Math.pow(Math.max(0,1-(a/1.2)**2),.6)+.03*Math.exp(-(((a-.72)/.3)**2))];};
const face=(x,y,z)=>{const o=faceSolid(x,y,z);if(o>.25)return o;let d=Math.max(o,-(o+.075));
  const[a,c,h]=grin(x,z);const m=Math.max((Math.abs(y-c)-h)*.9,(a-1.2)*.7,-(z+.25));d=smax(d,-m,.055);
  d=smax(d,-(z+.72),.05);d=smax(d,y-.42,.05);
  d=smax(d,-(len(x*1.1,(y+.05)*1.1,z-.9)-.78),.08);        /* open behind the visor */
  return d;};

/* surface nets: turns a distance field into a smooth mesh */
function net(fn,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[nx,ny,nz]=n,id=(i,j,k)=>i+nx*(j+ny*k),G=new Float32Array(nx*ny*nz);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)G[id(i,j,k)]=fn(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
  const at=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let x=0,y=0,z=0,c=0,m=0;const v=[];for(let b=0;b<8;b++){const g=G[id(i+(b&1),j+(b>>1&1),k+(b>>2))];v.push(g);if(g<0)m|=1<<b;}
    if(m===0||m===255)continue;for(let a=0;a<8;a++)for(let s=0;s<3;s++){const b=a|1<<s;if(b===a||(m>>a&1)===(m>>b&1))continue;const t=v[a]/(v[a]-v[b]);x+=(a&1)+(s===0?t:0);y+=(a>>1&1)+(s===1?t:0);z+=(a>>2)+(s===2?t:0);c++;}
    at[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*h,lo[1]+(j+y/c)*h,lo[2]+(k+z/c)*h);}
  const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
    if(s!==G[id(i+1,j,k)]<0)quad(at[id(i,j-1,k-1)],at[id(i,j,k-1)],at[id(i,j,k)],at[id(i,j-1,k)],s);
    if(s!==G[id(i,j+1,k)]<0)quad(at[id(i-1,j,k-1)],at[id(i-1,j,k)],at[id(i,j,k)],at[id(i,j,k-1)],s);
    if(s!==G[id(i,j,k+1)]<0)quad(at[id(i-1,j-1,k)],at[id(i,j-1,k)],at[id(i,j,k)],at[id(i-1,j,k)],s);}
  const g=new T.BufferGeometry(),N=new Float32Array(P.length),e=h*.6;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],a=fn(x+e,y,z)-fn(x-e,y,z),b=fn(x,y+e,z)-fn(x,y-e,z),c=fn(x,y,z+e)-fn(x,y,z-e),l=len(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l;}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setIndex(I);return g;}
const merge=L=>{const P=[],N=[],I=[];L.forEach(g=>{const o=P.length/3;for(const v of g.attributes.position.array)P.push(v);for(const v of g.attributes.normal.array)N.push(v);if(g.index)for(const v of g.index.array)I.push(v+o);else for(let i=0;i<g.attributes.position.count;i++)I.push(o+i);});const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(P,3));r.setAttribute('normal',new T.Float32BufferAttribute(N,3));r.setIndex(I);return r;};
/* flat band swept along a curve; side(t) gives the width direction */
function band(pts,wide,thick,side,seg=70,closed=false){const c=new T.CatmullRomCurve3(pts.map(p=>V3(...p)),closed,'centripetal'),R=20,P=[],I=[],p=V3(),t=V3(),s=V3(),n=V3();
  for(let i=0;i<=seg;i++){const u=i/seg;c.getPointAt(u,p);c.getTangentAt(u,t);s.set(...side(u,p));s.addScaledVector(t,-s.dot(t)).normalize();n.crossVectors(t,s);const w=typeof wide==='function'?wide(u):wide;
    for(let j=0;j<R;j++){const a=j/R*2*Math.PI,ca=Math.cos(a),sa=Math.sin(a),x=Math.sign(ca)*Math.pow(Math.abs(ca),.35)*w/2,y=Math.sign(sa)*Math.pow(Math.abs(sa),.6)*thick/2;P.push(p.x+s.x*x+n.x*y,p.y+s.y*x+n.y*y,p.z+s.z*x+n.z*y);}}
  for(let i=0;i<seg;i++)for(let j=0;j<R;j++){const a=i*R+j,b=i*R+(j+1)%R;I.push(a,b,a+R,b,b+R,a+R);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;}
const rbox=(w,h,d,r,p,rx=0)=>{const g=net((x,y,z)=>{const a=Math.max(Math.abs(x)-w/2+r,0),b=Math.max(Math.abs(y)-h/2+r,0),c=Math.max(Math.abs(z)-d/2+r,0);return len(a,b,c)-r;},[-w/2-.05,-h/2-.05,-d/2-.05],[w/2+.05,h/2+.05,d/2+.05],.028);g.rotateX(rx);g.translate(...p);return g;};

/* nose: a tube that can be pulled longer. aT runs 0 at the face to 1 at the tip */
const NOSE={y0:-.5,z0:.62,L:1.42};
const noseAt=t=>V3(0,NOSE.y0+.2*t+.16*t*t,NOSE.z0+NOSE.L*t);
function noseGeo(){const A=84,B=44,P=[],I=[],Q=[];for(let i=0;i<=A;i++){const t=i/A,c=noseAt(t),q=noseAt(t+.01).sub(noseAt(t-.01)).normalize(),up=V3(0,q.z,-q.y);const tip=(t-.89)/.11;let r=.205+.17*Math.exp(-t*11)+.012*Math.sin(t*5);if(tip>0)r*=Math.sqrt(Math.max(0,1-tip*tip));for(let j=0;j<B;j++){const a=j/B*2*Math.PI;P.push(c.x+Math.cos(a)*r,c.y+up.y*Math.sin(a)*r,c.z+up.z*Math.sin(a)*r);Q.push(t);}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*B+j,b=i*B+(j+1)%B;I.push(a,b,a+B,b,b+B,a+B);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aT',new T.Float32BufferAttribute(Q,1));g.setIndex(I);g.computeVertexNormals();return g;}
function teethGeo(){const L=[];const tooth=(a,up,w,h)=>{const dx=Math.sin(a),dz=Math.cos(a);const c=-1.27+.34*a*a,yy=c+(up?.15:-.15)*Math.pow(1-(a/1.2)**2,.6);let r=1.6;for(let i=0;i<60;i++){const d=faceSolid(dx*r,yy,-.25+dz*r);if(d<.01)break;r-=Math.max(.004,d*.7);}
    const g=new T.SphereGeometry(1,14,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=y<0?1-.62*y*y:1;p.setXYZ(i,p.getX(i)*w*k,y*h,p.getZ(i)*w*.7*k);}g.computeVertexNormals();if(!up)g.rotateZ(Math.PI);g.rotateY(a);g.translate(dx*(r-.045),yy+(up?-h*.35:h*.35),-.25+dz*(r-.045));L.push(g);};
  for(let i=-4;i<=4;i++){const a=i*.14;tooth(a,true,Math.abs(i)===3?.058:.05,Math.abs(i)===3?.165:.085-.004*Math.abs(i));}
  for(let i=-4;i<4;i++){const a=(i+.5)*.142;tooth(a,false,i===-4||i===3?.054:.046,i===-4||i===3?.14:.075);}return merge(L);}
function strapGeo(){const L=[];const up=()=>[0,1,.0],X=()=>[1,0,0];
  for(const s of[-1,1]){L.push(band([[s*1.02,-.02,-.02],[s*1.2,.0,-.42],[s*1.18,.02,-1.0],[s*.86,.05,-1.62],[s*.36,.07,-1.96],[0,.08,-2.04]],u=>.4+.16*Math.sin(u*Math.PI),.06,up));
    const h=new T.CylinderGeometry(.25,.27,.13,40,1);h.rotateZ(Math.PI/2);h.translate(s*1.2,-.02,-.34);L.push(h);const k=new T.CylinderGeometry(.15,.15,.18,32,1);k.rotateZ(Math.PI/2);k.translate(s*1.21,-.02,-.34);L.push(k);
}
  L.push(band([[0,.62,.12],[0,.92,-.1],[0,1.08,-.62],[0,.98,-1.25],[0,.62,-1.78],[0,.1,-2.04]],u=>.5+.26*Math.sin(u*Math.PI),.055,X));
  const H=[];for(let i=0;i<10;i++){const a=i/10*2*Math.PI;H.push([Math.cos(a)*.62,.3+Math.sin(a)*.56,-1.72-.14*Math.cos(a*2)]);}L.push(band(H,.2,.05,()=>[0,.15,1],90,true));
  L.push(rbox(.5,.2,.34,.05,[0,.72,.06],-.35),rbox(.4,.3,.12,.03,[0,.93,-.06],-.35));return merge(L);}


/* ----- Oni: wraparound visor, copper face, jaw pipes ----- */
const cap=(x,y,z,a,b,r0,r1)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));return len(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-mix(r0,r1,t);};
const oniVisor=(x,y,z)=>{const k=Math.pow(Math.pow(Math.abs(x)/1.2,2.6)+Math.pow(Math.abs(z+.2)/1.12,2.6),1/2.6);let d=(k-1)*1.05;const low=-.5+.24*Math.exp(-((x/.27)**2))-.07*ss(.35,.95,Math.abs(x)),top=.56-.03*x*x;d=smax(d,y-top,.1);d=smax(d,low-y,.08);d=smax(d,-((k-.86)*1.05),.04);return smax(d,-(z+.62),.06);};
const oniFace=(x,y,z)=>{const ax=Math.abs(x);let o=ell(x,y,z,0,-.62,-.15,.9,1.1,.9);o=smin(o,ell(x,y,z,0,-1.42,.3,.5,.36,.46),.32);o=smin(o,ell(ax,y,z,.5,-.62,.46,.26,.2,.24),.2);
  if(o>.4)return o;let d=Math.max(o,-(o+.085));
  d=smin(d,Math.max(cap(x,y,z,[0,-.3,.66],[0,-1.0,.98],.07,.13),-(z-.5)),.07);d=smin(d,cap(ax,y,z,[.02,-.98,.9],[.17,-.93,.74],.07,.05),.05);
  /* cheek windows, then the open mouth */const hx=(ax-.36)*.96+(y+.8)*.25,hy=(y+.8)*.96-(ax-.36)*.2;d=smax(d,-Math.max(Math.abs(hx)-.12,Math.abs(hy)-.14,.35-z),.035);
  const my=y+1.17-.16*x*x*2.4;d=smax(d,-Math.max(Math.abs(my)-.115+.05*ss(.2,.42,ax),ax-.41+my*.35,.2-z),.04);
  d=smax(d,-(z+.42),.05);return smax(d,y-.25,.05);};
function pipes(){const L=[];for(const s of[-1,1])for(const[o,r]of[[0,.042],[.1,.034]]){const c=new T.CatmullRomCurve3([[.99,-.5,-.12],[1.03+o,-.86,-.02],[.92+o,-1.2,.14],[.66+o*.8,-1.55,.36],[.3,-1.84-o*.3,.6],[.05,-1.9-o*.3,.68]].map(p=>V3(p[0]*s,p[1],p[2])));L.push(new T.TubeGeometry(c,60,r,12,false));}
  for(const s of[-1,1]){const a=new T.TorusGeometry(.13,.045,12,30);a.rotateY(Math.PI/2);a.translate(s*.97,-.5,-.12);L.push(a);const b=new T.SphereGeometry(.09,20,14);b.translate(s*1.02,-.5,-.12);L.push(b);
    for(const[r,w,x]of[[.42,.12,1.2],[.33,.2,1.2],[.12,.27,1.2]]){const h=new T.CylinderGeometry(r,r*1.03,w,48,1);h.rotateZ(Math.PI/2);h.translate(s*x,.05,-.36);L.push(h);}}
  const k=new T.SphereGeometry(.07,18,12);k.translate(0,-1.93,.69);L.push(k);return merge(L);}

/* ----- Noh: porcelain face in three pieces, black panel, tongue ----- */
const nohSolid=(x,y,z)=>{const ax=Math.abs(x);let d=ell(x,y,z,0,-.1,-.15,1.0,1.28,.95);d=smin(d,ell(x,y,z,0,-1.08,.2,.5,.46,.54),.36);d=smin(d,ell(ax,y,z,.42,-.46,.46,.34,.32,.32),.26);
  if(d>.3||z<.2)return d;
  d=smax(d,-ell(ax,y,z,.36,.0,.94,.25,.13,.17),.14);d=smin(d,ell(ax,y,z,.36,-.06,.665,.2,.085,.125),.05);
  d=smin(d,cap(x,y,z,[0,.12,.7],[0,-.46,.92],.05,.085),.12);d=smin(d,len(x,y+.47,z-.92)-.1,.06);d=smin(d,len(ax-.1,y+.5,z-.84)-.066,.05);d=smax(d,-(len(ax-.05,(y+.57)*1.4,z-.9)-.034),.03);
  d=smin(d,ell(x,y,z,0,-.755,.72,.2,.055,.12),.05);d=smin(d,ell(x,y,z,0,-.875,.71,.16,.065,.12),.05);d=smax(d,-ell(x,y,z,0,-.812,.86,.15,.016,.12),.02);return d;};
const nohShell=(x,y,z)=>{const o=nohSolid(x,y,z);let d=Math.max(o,-(o+.07));d=smax(d,-(z+.3),.04);const a=len((Math.abs(x)-.36)/.15,(y+.03-.02*Math.abs(x))/.03)-1;return x>0?smax(d,-Math.max(a*.03,.4-z),.015):d;};
const R1=(x,y)=>x-(.1+.17*y),R2=(x,y)=>x+.54+.05*y,LOW=x=>-.34+.42*(x+.25);
const nohBase=(x,y,z)=>{let d=nohShell(x,y,z);const hole=Math.max(R1(x,y)-.012,LOW(x)-.012-y);d=smax(d,-hole,.02);return smax(d,y-(.52+.34*Math.pow(Math.abs(x-.38),1.6)),.05);};
const nohPanel=(x,y,z)=>{const d=nohShell(x,y,z),t=.62+.55*Math.exp(-(((x+.45)/.3)**2));return smax(smax(d,Math.max(R1(x,y)+.01,-R2(x,y)+.01,LOW(x)-y),.02),y-t,.05);};
const nohChip=(x,y,z)=>{const d=nohShell(x,y,z);return smax(smax(d,Math.max(R2(x,y)+.01,-.4-y),.03),y-(.98+1.3*(x+.62)),.06);};
function tongue(){const A=30,B=20,P=[],I=[],Q=[];for(let i=0;i<=A;i++){const t=i/A,z=.74+.24*t,y=-.82-.03*t-.13*t*t,w=.095*(t>.8?Math.sqrt(Math.max(0,1-((t-.8)/.2)**2)):1),h=.032*(t>.9?Math.sqrt(Math.max(0,1-((t-.9)/.1)**2)):1);for(let j=0;j<B;j++){const a=j/B*2*Math.PI;P.push(Math.cos(a)*w,y+Math.sin(a)*h-.012*Math.exp(-((Math.cos(a)*3)**2)),z);Q.push(t);}}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*B+j,b=i*B+(j+1)%B;I.push(a,b,a+B,b,b+B,a+B);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aT',new T.Float32BufferAttribute(Q,1));g.setIndex(I);g.computeVertexNormals();return g;}

/* ----- HaoHao: black cyborg skull, one red eye ----- */
const BUMP=[[.12,.62,.66,.1],[-.2,.55,.68,.09],[.38,.5,.6,.11],[-.46,.42,.58,.1],[.02,.36,.78,.08],[.24,.28,.76,.07],[-.3,.24,.74,.08],[.56,.22,.52,.09],[.0,.88,.42,.1],[.3,.82,.42,.09],[-.34,.8,.4,.09]];
const haoSkull=(x,y,z)=>{const ax=Math.abs(x);let d=ell(x,y,z,0,.26,-.36,1.02,.98,1.14);d=smin(d,ell(x,y,z,0,-.45,.1,.72,.92,.72),.42);d=smin(d,ell(x,y,z,0,-1.3,.34,.3,.3,.34),.32);if(d>.35)return d;
  d=smin(d,ell(ax,y,z,.32,.03,.68,.3,.09,.17),.12);d=smin(d,ell(ax,y,z,.48,-.42,.52,.2,.15,.2),.12);
  for(const b of BUMP)d=smin(d,len(x-b[0],y-b[1],z-b[2])-b[3],.07);
  d-=.010*Math.sin(x*8+1.5*Math.sin(y*4))*Math.sin(y*8+z*4)*ss(.05,.3,y)*ss(.1,.5,z);
  d=smax(d,-(len(ax-.33,y+.17,z-.86)-.2),.07);d=smax(d,-ell(x,y,z,0,-.46,.88,.085,.17,.14),.05);
  d=smax(d,-ell(ax-.1*(y+.9),y,z,.3,-.92,.66,.065,.27,.2),.045);d=smax(d,-ell(ax,y,z,.62,-.72,.36,.03,.22,.16),.03);
  for(let i=0;i<4;i++)d=smax(d,-(Math.max(len(y+.98+i*.055,z-.72)-.012,ax-.2)),.015);
  return smax(d,-(Math.abs(len(ax>.5?y-.02:9,z+.15)-.3)-.012),.02);};
/* ---------- 2. material: smoked glass under studio lights ---------- */
/* While two masks trade places, uMorph pushes every point from its own silhouette (uSelf) to the other one's
   (uNext). Both maps hold "how far out is the surface in this direction", so any mask can become any other. */
const CORE=V3(0,-.35,-.2);
const VS=`attribute float aT;uniform float uPull,uTime,uMorph;uniform vec3 uAxis,uCore;uniform mat4 uFrame,uUnframe;uniform sampler2D uSelf,uNext;varying vec3 vN,vW,vO,vM,vP;varying float vT;
float far(sampler2D m,vec3 d){return texture2D(m,vec2(atan(d.x,d.z)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.1415927)).r;}
void main(){vM=normal;vec3 p=position;vT=aT;if(uPull!=0.){float k=smoothstep(.12,1.,aT);p+=uAxis*uPull*k;}
 vO=p;vec4 w=modelMatrix*vec4(p,1.);vec3 q=(uUnframe*w).xyz;
 if(uMorph>.001){vec3 v=q-uCore;float l=max(length(v),.001);vec3 d=v/l;float a=far(uSelf,d),b=far(uNext,d);float k=clamp(b/max(a,.2),.3,2.4);
  /* anything sticking out past its own silhouette (a nose, a strap) is reeled in on the way */float over=max(l-a*1.06,0.);float to=(l-over)*k+over*.12;q=uCore+d*mix(l,to,uMorph);w=uFrame*vec4(q,1.);}
 vP=q;vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`precision highp float;uniform float uRole,uScan,uMorph;uniform vec3 uEdge;varying vec3 vM,vP;varying vec3 vN,vW,vO;varying float vT;uniform vec3 uCam,uTint;uniform float uKind,uBack,uX,uTime,uHot,uBand,uCharge,uBlue;uniform vec3 uCol,uNeon;uniform sampler2D uT;
float box(vec3 r,vec3 d,vec3 up,vec2 s,float soft){vec3 x=normalize(cross(up,d)),y=cross(d,x);float k=dot(r,d);if(k<=0.)return 0.;vec2 p=abs(vec2(dot(r,x),dot(r,y))/k)-s;return smoothstep(soft,-soft*.2,max(p.x,p.y));}
vec3 studio(vec3 r){vec3 c=vec3(0.);
 c+=vec3(1.)*box(r,normalize(vec3(.05,.62,.78)),vec3(0.,1.,0.),vec2(.2,.022),.02)*2.6;
 c+=vec3(.95,1.,1.)*box(r,normalize(vec3(-.72,.5,.5)),vec3(0.,1.,0.),vec2(.075,.05),.06)*2.4;
 c+=vec3(1.)*box(r,normalize(vec3(.86,-.08,.55)),vec3(0.,1.,0.),vec2(.04,.05),.05)*2.4;
 c+=vec3(.75,1.,.96)*box(r,normalize(vec3(-.92,-.35,.2)),normalize(vec3(.3,1.,0.)),vec2(.03,.42),.05)*1.5;
 c+=vec3(.8,.9,1.)*box(r,normalize(vec3(.95,.45,-.2)),vec3(0.,1.,0.),vec2(.05,.35),.06)*1.3;
 c+=vec3(.7)*box(r,normalize(vec3(.1,1.,-.25)),vec3(0.,0.,1.),vec2(.55,.12),.12)*.8;
 c+=vec3(.5,.62,.66)*box(r,normalize(vec3(.1,-.8,.7)),vec3(0.,1.,0.),vec2(.5,.05),.1)*.55;
 c+=vec3(.09,.1,.11)*smoothstep(-.2,1.,r.y)+vec3(.03,.035,.04)*smoothstep(.2,-1.,r.y);return c;}
float dots(vec2 p,float r){vec2 g=vec2(p.x+.5*mod(floor(p.y),2.),p.y);vec2 f=fract(g)-.5;return smoothstep(r,r*.45,length(f));}
float lines(vec2 p,float w){vec2 f=abs(fract(p)-.5);vec2 d=fwidth(p);vec2 l=smoothstep(d*w,vec2(0.),.5-f);float q=abs(fract(p.x+p.y)-.5);float dq=fwidth(p.x+p.y);return max(max(l.x,l.y),smoothstep(dq*w,0.,.5-q));}
void shade(){vec3 N=normalize(vN);if(uMorph>.01){vec3 G=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(G,uCam-vW)<0.)G=-G;if(uBack<.5)N=normalize(mix(N,G,.75*smoothstep(0.,.3,uMorph)));}if(uBack>.5)N=-N;vec3 V=normalize(uCam-vW);float nv=abs(dot(N,V));float F=pow(1.-nv,3.);vec3 R=reflect(-V,N);
 vec3 L=studio(R);vec3 col;float al;
 float ff=vO.z;vec2 q=vO.xy;
 if(uKind>5.5){float an=atan(vO.x,vO.z+.2);al=1.;
  if(uKind<6.5){/* teal wrap visor */float ptc=.5+.5*sin(vO.x*3.1+1.4)*cos(vO.y*4.2-.6);float mid=smoothstep(.55,.0,length(vec2(vO.x*1.1,vO.y+.18)));vec2 uv=vec2(an*30.,vO.y*30.);float p=dots(uv,.34)*smoothstep(1.4,.3,fwidth(uv.y)*2.);vec3 teal=mix(vec3(.008,.02,.025),vec3(.03,.36,.40),ptc*(1.-mid));col=teal*(.55+.4*max(N.y+.3,0.))+teal*p*.9+vec3(.3,.8,.85)*p*.10+L*(.10+.9*F)*1.5+vec3(.5,.85,.9)*F*.5;al=.93;}
  else if(uKind<7.5){/* copper */vec3 c=vec3(.93,.60,.47);float h=smoothstep(-.35,.95,R.y),s=smoothstep(.02,.2,R.y)*smoothstep(.62,.25,R.y),w=lines(vec2(an*7.,vO.y*7.),1.2)*smoothstep(.25,.6,vO.x)*step(-1.6,vO.y)*step(vO.x,.93);col=c*(.035+.20*h*h+.42*s*(.55+.45*R.x)+L*1.9)+c*.13*pow(max(dot(N,normalize(vec3(-.35,.4,.85))),0.),3.)+vec3(1.,.82,.72)*F*.5+vec3(.7,.9,.9)*w*.22;}
  else if(uKind<8.5){/* porcelain, with painted skin and marks */float front=smoothstep(.15,.3,ff);float ax=abs(q.x);
   float skin=smoothstep(1.03,.985,length(vec2((q.x-.02)/.66,(q.y+.5)/.68)))*smoothstep(-1.0,-.94,q.y+.10*ax)*front;
   vec3 a=mix(vec3(.80,.79,.80),vec3(.63,.36,.36),skin);
   vec2 t=vec2(ax-.33,q.y-.40);float tear=step(length(vec2(t.x,min(t.y,0.)+max(t.y,0.)*.45))+max(t.y,0.)*.28,.058);
   vec2 g=vec2(ax-.40,q.y+.17);float tri=step(abs(g.x),(.24+g.y)*.17)*step(g.y,0.)*step(-.24,g.y);a=mix(a,vec3(.52,.07,.09),clamp(tear+tri,0.,1.)*front*.9);
   float e=length(vec2((ax-.36)/.23,(q.y+.03)/.085));a=mix(a,vec3(.55,.08,.12),smoothstep(1.5,.8,e)*.8*front);
   a=mix(a,vec3(.55,.15,.18),smoothstep(1.15,.85,length(vec2(q.x/.2,(q.y+.815)/.115)))*front*.75);
   float ck=min(abs(q.y+.62+.35*(ax-.75)+.03*sin(ax*30.)),abs(ax-.74-.12*q.y));a*=1.-.45*smoothstep(.012,.0,ck)*step(.42,ax)*step(q.y,.1)*front;
   float dl=.24+.76*pow(clamp(dot(N,normalize(vec3(.25,.55,.8)))*.5+.5,0.,1.),1.6);float fill=max(dot(N,normalize(vec3(-.9,.1,.2))),0.)*.25;
   col=a*(dl+fill)*.74+L*(.10+.5*F)*.9+vec3(.55,.62,1.)*F*.55;}
  else if(uKind<9.5){/* the panel: black glass or signal blue, code running down it */vec2 uv=vec2((q.x+.72)/.95,(q.y+.62)/1.9);vec3 c=texture2D(uT,uv).rgb*step(.0,ff);vec3 b=mix(vec3(.012,.014,.018),vec3(.03,.06,.85),uBlue);col=b+c*mix(vec3(.55,.62,1.),vec3(.85,.9,1.),uBlue)+L*(.10+.9*F)*1.2+vec3(.3,.4,1.)*F*.8;}
  else if(uKind<10.5){/* skull, and the light that crawls round it */col=vec3(.010,.011,.013)+L*(.22+1.0*F)*1.7+vec3(.5,.55,.57)*(F*.55+pow(1.-nv,1.8)*.10);
   float top=smoothstep(1.25,.75,vO.y),w1=an-uBand,w2=an-uBand+.62;w1=atan(sin(w1),cos(w1));w2=atan(sin(w2),cos(w2));float wide=.075+.05*smoothstep(-1.2,.6,vO.y);
   float n=smoothstep(wide,wide*.55,abs(w1))+smoothstep(wide*.8,wide*.4,abs(w2))*.85;float halo=exp(-w1*w1*14.)*.34+exp(-w2*w2*14.)*.25;float zone=smoothstep(1.4,1.0,abs(w1+.3));
   float r=an*17.;float rib=smoothstep(.30,.12,abs(fract(r)-.5))*top;float rh=.10*top;
   col+=uNeon*mix((n+halo)*smoothstep(1.3,1.05,vO.y),rib*1.05+rh,uCharge);}
  else{col=uCol*(.55+.45*max(dot(N,normalize(vec3(.2,.5,.85))),0.))+L*.35+vec3(1.)*F*.25;}
  float wx=lines(vec2(an*5.,vO.y*6.),1.1);vec3 xc=vec3(.08,.85,.75)*wx*.34+vec3(.55,.8,.8)*F*.5+(uKind>10.5?uCol*.7:vec3(0.));col=mix(col,xc,uX);al=mix(al,0.,uX);
  if(uBack>.5){float p=dots(vec2(an*22.,vO.y*24.),.28);vec3 inn=vec3(.02,.022,.026)+vec3(.35,.38,.42)*p*.35+L*.12;if(uKind>7.5&&uKind<9.5){vec2 uv=vec2(.98-(q.x+.9)/1.9,(q.y+1.3)/2.3);inn+=texture2D(uT,uv).rgb*vec3(.75,.78,.4)*.7;}else if(uKind>6.5&&uKind<7.5)inn=vec3(.16,.06,.045)+L*vec3(.5,.3,.22)*.4;col=mix(inn,xc*.4,uX);}
  gl_FragColor=vec4(col,al);return;}
 if(uKind>2.5&&uKind<3.5){vec3 g=vec3(1.,.72,.2);col=g*(L*1.5+.2+.3*max(N.y,0.))+g*pow(max(dot(N,normalize(vec3(-.4,.5,.75))),0.),8.)*.7+vec3(.3,.18,.03)*F;al=1.;}
 else{
  float an=atan(vO.x,vO.z+.25);vec2 uv=uKind<.5?vO.xy*vec2(5.,5.):uKind<1.5?vec2(an*24.,vO.y*26.):uKind<2.5?vec2((abs(vN.x)>.7?vO.z:vO.x)*22.,(abs(vN.y)>.6?vO.z:vO.y)*22.):vec2(atan(vM.x,vM.y)*4.14,vT*40.);
  float pat=0.;if(uKind>.5&&uKind<2.5)pat=dots(uv,.3);if(uKind>4.5)pat=dots(uv,.32);
  float fade=smoothstep(1.4,.3,fwidth(uv.y)*2.);pat*=fade;
  float ww=lines(uKind<.5?vec2(vO.x*4.+vO.z*3.,vO.y*6.-vO.z*2.):vec2(an*5.,vO.y*6.),1.1);
  float gloss=uKind<.5?1.:uKind>3.5&&uKind<4.5?.9:.72;
  col=vec3(.010,.012,.014)+L*(.07+1.05*F+.2*gloss)*gloss*1.5+vec3(.60,.64,.65)*(F*.8+pow(1.-nv,1.6)*(uKind<.5?.05:.2));
  col+=vec3(.42,.47,.48)*pat*(.10+.5*F+.6*dot(L,vec3(.33)));
  col+=vec3(.05,.42,.38)*ww*(uKind<.5?.13:.10)*(1.-F);
  if(uKind>3.5&&uKind<4.5)col+=vec3(.10,.11,.11)*max(N.y*.5+.5,0.);
  al=mix(.80,1.,F);if(uKind>3.5&&uKind<4.5)al=.9;
  float x=uX;vec3 xc=(vec3(.08,.85,.75)*ww*.30+vec3(.55,.8,.8)*F*.5+vec3(.2,.6,.55)*pat*.12);col=mix(col,xc,x);al=mix(al,.0,x);
 }
 col+=uTint*uHot;
 if(uBack>.5){col*=.42;al=0.;}
 gl_FragColor=vec4(col,al);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){float d=9.;if(uRole>.5){/* the scan line: old mask above it is gone, new mask is there */float an=atan(vP.x,vP.z+.2);float edge=mix(1.75,-2.6,uScan)+(hs(vec2(floor(an*7.),floor(uTime*18.)))-.5)*.34*step(.45,hs(vec2(floor(an*7.),3.)));d=vP.y-edge;if(uRole<1.5?d>0.:d<0.)discard;d=abs(d);}
 shade();
 if(uRole>.5){float an=atan(vP.x,vP.z+.2);vec2 g=vec2(an*9.,vP.y*9.);float w=lines(g,1.2),n=exp(-d*3.2),b=exp(-d*26.);gl_FragColor.rgb=mix(gl_FragColor.rgb,uEdge*w*.8+gl_FragColor.rgb*.3,n*.8)+uEdge*b*1.2;gl_FragColor.a=max(gl_FragColor.a*(uBack>.5?0.:1.),b);}
}`;
const U={uCam:{value:V3()},uPull:{value:0},uAxis:{value:V3()},uX:{value:0},uTime:{value:0},uTint:{value:new T.Color('#ff2a3a')},uHot:{value:0},uShake:{value:0},uBand:{value:-1.1},uCharge:{value:0},uBlue:{value:0},uNeon:{value:new T.Color(.30,1.,.98)},uT:{value:null},uFrame:{value:new T.Matrix4()},uUnframe:{value:new T.Matrix4()},uCore:{value:CORE},uScan:{value:0},uEdge:{value:new T.Color()}};
/* each mask carries its own copy of the morph dials */
const dials=()=>({uMorph:{value:0},uRole:{value:0},uSelf:{value:null},uNext:{value:null},uPull:{value:0}});let D=null,AXIS=V3();
const solid=k=>k>6&&k<12;
const mat=(kind,back,col)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{...U,...D,uAxis:{value:AXIS},uPull:kind===5||kind===11?D.uPull:{value:0},uCol:{value:new T.Color(col||'#fff')},uKind:{value:kind},uBack:{value:back?1:0}},side:back?T.BackSide:T.FrontSide,transparent:true,depthWrite:!back||solid(kind),blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,extensions:{derivatives:true}});

const scene=new T.Scene(),rig=new T.Group();scene.add(rig);let mask=null,parts={},cur=null;
const add=(name,g,kind,parent=mask,col)=>{if(!g.attributes.aT)g.setAttribute('aT',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1));const o=new T.Group();if(kind!==3){const b=new T.Mesh(g,mat(kind,true,col));b.renderOrder=1;o.add(b);}const m=new T.Mesh(g,mat(kind,false,col));m.userData.part=name;o.add(m);parent.add(o);parts[name]=m;return o;};
const sc=document.createElement('canvas');sc.width=640;sc.height=320;const sx=sc.getContext('2d');const st=new T.CanvasTexture(sc);st.colorSpace=T.NoColorSpace;U.uT.value=st;
const S={mode:'eye',t0:0,ex:0,ey:0,tx:0,ty:0,blink:1,until:0,open:0,vo:0,openT:0};
/* a lit film sitting on a curved surface: at(u,v) returns a point */
const sheet=(A,B,at,gain=1)=>{const P=[],Q=[],I=[];for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){P.push(...at(i/A,j/B));Q.push(i/A,j/B);}for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i;I.push(a,a+1,a+A+1,a+1,a+A+2,a+A+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(I);
  return new T.Mesh(g,new T.ShaderMaterial({uniforms:{t:{value:st},g:{value:gain},role:D.uRole},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D t;uniform float g,role;varying vec2 u;void main(){if(role>.5)discard;vec4 c=texture2D(t,u);float a=smoothstep(.35,.9,c.r)*smoothstep(.4,.1,c.g);gl_FragColor=vec4(c.rgb*g*(gl_FrontFacing?1.:.5),a*.85*(gl_FrontFacing?1.:0.));}',side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));};

/* ---------- 3. the four houses ---------- */
/* crests are invented, drawn in a 300-unit circle */
const CREST=[
 x=>{/* Honda: a tengu's feather fan inside a ring */x.beginPath();x.arc(0,0,300,0,7);x.arc(0,0,274,7,0,true);x.fill();for(let i=-4;i<=4;i++){x.save();x.translate(0,64);x.rotate(i*.37);const L=i%2?292:310;for(const s of[-1,1]){x.beginPath();x.moveTo(s*3.5,-50);x.quadraticCurveTo(s*52,-L*.62,s*36,-L+42);x.quadraticCurveTo(s*24,-L+12,s*3.5,-L);x.closePath();x.fill();}x.restore();}x.fillRect(-11,60,22,196);x.beginPath();x.arc(0,64,32,0,7);x.fill();},
 x=>{/* Mitsuishi: three cut stones between a pair of horns */const hx=(a,b,r)=>{x.beginPath();for(let i=0;i<6;i++){const t=i*Math.PI/3+Math.PI/6;x.lineTo(a+r*Math.cos(t),b+r*Math.sin(t));}x.closePath();x.fill();};hx(0,-196,86);hx(-214,150,104);hx(214,150,104);for(const s of[-1,1]){x.beginPath();x.moveTo(s*120,-6);x.bezierCurveTo(s*330,10,s*372,-190,s*214,-318);x.bezierCurveTo(s*262,-190,s*214,-110,s*112,-100);x.closePath();x.fill();}},
 x=>{/* Toyoda: two ears of rice, bowed into a circle */for(const s of[-1,1]){x.save();x.scale(s,1);x.lineWidth=13;x.beginPath();x.arc(0,0,262,Math.PI*.47,-Math.PI*.42,true);x.stroke();for(let i=0;i<13;i++){const a=Math.PI*.30-i*.165,r=262;for(const k of[-1,1]){x.save();x.translate(Math.cos(a)*(r+k*26),Math.sin(a)*(r+k*26));x.rotate(a-Math.PI/2+k*.5);x.beginPath();x.ellipse(0,0,37,14.5,0,0,7);x.fill();x.restore();}}x.beginPath();x.moveTo(20,262);x.quadraticCurveTo(110,210,130,96);x.quadraticCurveTo(44,150,20,262);x.fill();x.restore();}x.beginPath();x.arc(0,-196,34,0,7);x.fill();},
 x=>{/* Akura: a wheel of arrow feathers */for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);for(const s of[-1,1]){x.beginPath();x.moveTo(s*6,-92);x.lineTo(s*62,-150);x.lineTo(s*62,-306);x.lineTo(s*6,-250);x.closePath();x.fill();x.save();x.globalCompositeOperation='destination-out';x.fillRect(s>0?6:-62,-214,56,9);x.restore();}x.restore();}x.beginPath();x.arc(0,0,64,0,7);x.arc(0,0,36,7,0,true);x.fill();}];
const front=(fn,x,y,off=.012,z0=1.6)=>[x,y,(march(fn,x,y,z0)??0)+off];
const HOUSE=[
 {id:'tengu',fam:'HONDA',kj:'本田家',mask:'TENGUMASK',jp:'天狗',no:'2-25',yl:'YL-ML/HB',side:'6JP/VR-TENGU_0N\u00a0 XX45',act:'Destroy',hint:'Drag to spin. Pull the nose. Tap the visor. Flick the ring.',home:-.06,roll:.235,lag:0,bloom:0,floor:1,my:0,size:1,
  pal:['#2a12ff','#4b33ff','#2f5cff','#3f7dff','#6fa4ff','#6a12ff','#1a0ac0'],word:['#1c1cff','#2f86ff'],chip:'linear-gradient(#2b10e0 0 30%,#3520ff 30% 42%,#2408c8 42% 78%,#4a10c8 78%)',
  build(){add('strap',strapGeo(),2);add('face',net(face,[-1.16,-2.05,-.85],[1.16,.52,1.16],.036),1);add('teeth',teethGeo(),4);add('visor',net(visor,[-1.36,-.86,-.5],[1.36,.86,1.02],.034),0);add('nose',noseGeo(),5);
   const p=new T.Group();p.position.set(0,-.66,1.0);mask.add(p);const g=new T.TorusGeometry(.33,.031,18,90);g.translate(0,-.25,0);add('ring',g,3,p);
   const m=sheet(48,24,(u,v)=>front(visorCore,(u-.5)*1.7,(v-.5)*.86+.03));m.renderOrder=3;mask.add(m);
   return{mid:{strap:V3(0,.2,-1.2),face:V3(0,-.9,.1),teeth:V3(0,-1.2,.62),visor:V3(0,0,.35),nose:V3(0,-.3,1.5),ring:V3(0,-.95,1.0)},film:[m,'visor'],ring:p,pull:{at:noseAt,axis:noseAt(1).sub(noseAt(.8)).normalize(),from:3,grab:50,part:'nose'}};}},
 {id:'oni',fam:'MITSUISHI',kj:'三石家',mask:'ONIMASK',jp:'鬼',no:'1408',yl:'HL-HE/M2',side:'6JP/VR-PANZER_0N\u00a0 XX019',act:'Hello',hint:'Drag to spin. Its eyes follow you. Tap the visor to say hello.',home:-.12,roll:.2,lag:1,bloom:.55,floor:.7,my:0,size:1,
  pal:['#ff2a22','#f7281f','#ff3327','#ff2a22','#ff2a22','#ff3cc4','#d81616'],word:['#ff2a22','#ff4a30'],chip:'linear-gradient(90deg,#e8221c 0 62%,#3a0705 62%)',
  build(){add('face',net(oniFace,[-1.05,-1.95,-.55],[1.05,.4,1.25],.03),7);add('pipes',pipes(),7);add('visor',net(oniVisor,[-1.34,-.72,-.78],[1.34,.7,1.06],.036),6);
   const wrap=(u,v)=>{const a=(u-.5)*3.5,s=Math.sin(a),c=Math.cos(a),k=Math.pow(Math.pow(Math.abs(s)/1.2,2.6)+Math.pow(Math.abs(c)/1.12,2.6),-1/2.6)+.012;return[s*k,(v-.5)*.94+.03,c*k-.2];};const m=sheet(90,14,wrap,1.15);mask.add(m);
   const e=[];for(const s of[-1,1]){const g=new T.Group(),b=new T.SphereGeometry(.062,20,14);b.scale(1,1,.35);add('eye'+s,b,11,g,'#4dff86');const q=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length(u);float a=exp(-d*d*11.)*.9*smoothstep(1.,.6,d);gl_FragColor=vec4(vec3(.10,.95,.28)*a,0.);}',transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor}));q.position.z=.06;q.userData.glow=1;q.renderOrder=40;g.add(q);mask.add(g);e.push(g);}
   return{mid:{face:V3(0,-1,.2),pipes:V3(0,-1.1,.1),visor:V3(0,.05,.5),'eye-1':V3(-.17,-.2,1.05),eye1:V3(.17,-.2,1.05)},film:[m,'visor'],tick(){[-1,1].forEach((s,i)=>{const x=s*.17+S.ex*.26,y=-.2+Math.max(-.1,-S.ey*.2);e[i].position.set(x,y,(march(oniVisor,x,y)??.9)+.008);e[i].scale.y=S.mode==='word'?.12:Math.max(.08,S.blink);});}};}},
 {id:'noh',fam:'TOYODA',kj:'豊田家',mask:'NOHMASK',jp:'能面',no:'449',yl:'DDR-ONE',side:'1P/VR-ONNA_0N\u00a0 NM091',act:'Open',hint:'Drag to spin. Pull the tongue. Tap the face to split it open.',home:-.2,roll:.2,lag:1,bloom:.12,floor:.4,my:.28,size:1,
  pal:['#ff2f22','#ff2f22','#f6281e','#ff3a2a','#ff2f22','#ff5b34','#e02018'],word:['#ff2f22','#ff3cc4'],chip:'linear-gradient(90deg,#d8261c 0 66%,#33100a 66%)',
  build(){const lo=[-1.1,-1.66,-.4],hi=[1.1,1.0,1.14];add('face',net(nohBase,lo,hi,.029),8);const a=new T.Group(),b=new T.Group();mask.add(a,b);add('panel',net(nohPanel,[-.75,-.6,-.4],[.4,1.25,1.1],.03),9,a);add('chip',net(nohChip,[-1.1,-.5,-.4],[-.5,1.2,1.0],.03),8,b);add('tongue',tongue(),11,mask,'#a3303a');
   return{mid:{face:V3(.3,-.6,.45),panel:V3(-.25,.3,.7),chip:V3(-.95,.3,.3),tongue:V3(0,-.9,1)},pull:{at:t=>V3(0,-.82-.16*t,.74+.24*t),axis:V3(0,-.5,.87).normalize(),from:7,grab:34,part:'tongue'},tick(){const o=S.open;a.position.set(-.05*o,.10*o,.03+.42*o);a.rotation.set(-.12*o,-.16*o,.05*o);b.position.set(-.2-.5*o,.08+.16*o,.04+.05*o);b.rotation.set(0,.22-.6*o,.12+.26*o);U.uBlue.value=ss(.35,.8,o);}};}},
 {id:'haohao',fam:'AKURA',kj:'阿久良家',mask:'HAOHAO',jp:'好好',no:'H25',yl:'CH-AAOHAO',side:'AKUR-HAOTECHA02S-0034',act:'Charge',hint:'Drag to spin. Move across it to steer the light. Tap to charge it.',home:.62,roll:-.04,lag:0,bloom:1,floor:1,my:.16,size:1,
  pal:['#f6c3e6','#fbd6ef','#fff6d8','#fffbe6','#f2b8e4','#e53be0','#c9c4f5'],word:['#f6d8ee','#4a2cff'],chip:'linear-gradient(90deg,#f2bfe4 0 64%,#6a2a86 64%)',
  build(){add('skull',net(haoSkull,[-1.16,-1.72,-1.62],[1.16,1.36,1.1],.036),10);const L=[];for(const s of[-1,1]){const g=new T.CylinderGeometry(.17,.19,.07,40);g.rotateZ(Math.PI/2);g.translate(s*1.0,.02,-.15);L.push(g);}add('hubs',merge(L),10);
   const e=new T.CylinderGeometry(.185,.185,.09,44);e.rotateX(Math.PI/2);const g=new T.Group();g.position.set(.34,-.17,.8);g.rotation.set(-.05,.42,0);mask.add(g);add('eye',e,11,g,'#b8140e');
   return{mid:{skull:V3(0,0,0),hubs:V3(0,0,.1),eye:V3(.33,-.17,.95)},tick(dt,t){S.band=(S.band??-1.15)+((S.tx*1.25-.55-M.yaw*0)-(S.band??-1.15))*(1-Math.exp(-dt*4));U.uBand.value=S.band+(calm?0:.05*Math.sin(t*1.3));const k=S.mode==='word'?1:0;U.uCharge.value+=(k-U.uCharge.value)*(1-Math.exp(-dt*12));g.scale.y=1;}};}}];
const built=[];
/* outermost surface in every direction, 96 by 48, gaps grown over, then softened */
function silhouette(b){const A=96,B=48,m=new Float32Array(A*B),v=V3();b.g.updateMatrixWorld(true);const inv=b.g.matrixWorld.clone().invert();
  for(const n in b.parts){if(/strap|ring|pipes|eye/.test(n))continue;const o=b.parts[n],p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(CORE);const l=v.length();v.divideScalar(l);const x=Math.min(A-1,(Math.atan2(v.x,v.z)/(2*Math.PI)+.5)*A|0),y=Math.min(B-1,Math.acos(clamp(v.y,-1,1))/Math.PI*B|0);if(l>m[y*A+x])m[y*A+x]=Math.min(l,1.9);}}
  let q=m;for(let r=0;r<70;r++){const n=new Float32Array(q);let left=0;for(let y=0;y<B;y++)for(let x=0;x<A;x++){if(q[y*A+x]>0)continue;let s=0,c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const Y=y+j;if(Y<0||Y>=B)continue;const k=q[Y*A+(x+i+A)%A];if(k>0){s+=k;c++;}}if(c)n[y*A+x]=s/c;else left++;}q=n;if(!left)break;}
  for(let r=0;r<3;r++){const n=new Float32Array(A*B);for(let y=0;y<B;y++)for(let x=0;x<A;x++){let s=0,c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const Y=clamp(y+j,0,B-1),w=(i?1:2)*(j?1:2);s+=q[Y*A+(x+i+A)%A]*w;c+=w;}n[y*A+x]=s/c;}q=n;}
  const h=new Uint16Array(A*B);for(let i=0;i<h.length;i++)h[i]=T.DataUtils.toHalfFloat(q[i]);const t=new T.DataTexture(h,A,B,T.RedFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;return t;}
function ensure(i){if(built[i])return built[i];const pm=mask,pp=parts;mask=new T.Group();parts={};D=dials();AXIS=V3();const ax=AXIS;const b=HOUSE[i].build();b.g=mask;b.parts=parts;b.d=D;b.i=i;b.glows=[];b.g.traverse(o=>{if(o.userData.glow)b.glows.push(o);});b.map=silhouette(b);b.d.uSelf.value=b.map;b.d.uNext.value=b.map;if(b.pull)ax.copy(b.pull.axis);mask=pm;parts=pp;return built[i]=b;}
let hi=0,tick=1;
/* what each mask has on its screen */
const CODE=["<!DOCTYPE house>","<house name='$F'>","  <crest since='1546'>","    /* if car makers had been clans, */","    /* they would have made armour. */","  </crest>","  <mask id='$M'>","    eye.follow(pointer);","    yaw.friction = 2.1;","    grab(anywhere);","  </mask>","  // one colour runs late, so a fast spin tears","  $L.delay = 0.07;","  function signal() {","    screen.type('$A');","    break(0.6);","  }","  // nobody is touching it: next house","  idle(play);","</house>",""];let LINES=CODE;
function drawScreen(t){const w=640,h=320,x=sx,id=HOUSE[hi].id,dt=t-S.t0;x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,w,h);
 if(id==='tengu'){for(let y=22;y<h-14;y+=13)for(let X=60;X<w-50;X+=13){const e=((X-320)/270)**2+((y-160)/142)**2;if(e<1){x.globalAlpha=(e>.8?.95:.32)*(.6+.4*Math.sin(X*.05+y*.04+t*3));x.fillStyle=e>.8?'#39c9b8':'#8f9f9f';x.fillRect(X,y,2.4,2.4);}}x.globalAlpha=1;
  if(S.mode==='eye'){x.fillStyle='#d00c1c';x.beginPath();x.ellipse(320+S.ex*150,160+S.ey*62,55,55*Math.max(.04,S.blink),0,0,7);x.fill();}
  else type('DESTROY','#e0101f',118,dt,t);
  const p=(t*.42)%1,y=30+p*260,k=Math.sqrt(Math.max(0,1-((y-160)/145)**2))*265;x.fillStyle='#35d6c4';if(p<.55)x.fillRect(320-k,y,k*2,4.5);else for(let X=320-k;X<320+k;X+=22)x.fillRect(X,y,12+6*Math.sin(X),4);}
 else if(id==='oni'){const fast=Math.abs(M.vy)>1.2||P.s<.5,on=S.mode==='word';if(on||fast){const c=['#38ff2e','#2a3cff','#ff3020'];for(let i=0;i<3;i++){const y=40+((i*97+t*150)%250);x.fillStyle=c[(i+(t*6|0))%3];x.shadowColor=x.fillStyle;x.shadowBlur=14;x.fillRect(0,y,w,5);}x.shadowBlur=0;x.font="700 62px 'Dela Gothic One',sans-serif";x.textBaseline='middle';x.fillStyle='#5dff6e';x.shadowColor='#2cff6a';x.shadowBlur=12;const o=(t*150)%230;for(let k=-1;k<4;k++){if(on&&dt<.25&&Math.random()<.4)continue;x.save();x.translate(k*230+o,150);x.scale(.72,1);x.fillText('HELLO',0,0);x.restore();}x.shadowBlur=0;}}
 else if(id==='noh'){x.font="17px 'Liberation Sans',Arial,sans-serif";x.fillStyle='#c9d2ff';x.textBaseline='top';const o=(t*26)%21;for(let i=0;i<17;i++){const l=LINES[(i+(t*26/21|0))%LINES.length];x.save();x.translate(26,i*21-o);x.scale(1.5,1);x.fillText(l,0,0);x.restore();}if(S.open<.3){x.fillStyle='#ff2a18';x.beginPath();x.ellipse(250,140,16,12,0,0,7);x.fill();x.lineWidth=7;x.strokeStyle='#ff2a18';x.beginPath();x.moveTo(60,196);x.quadraticCurveTo(240,214,430,262);x.stroke();}}
 st.needsUpdate=true;}
function type(word,col,size,dt,t){const x=sx,n=Math.min(word.length,Math.floor(dt*22));let s='';for(let i=0;i<word.length;i++)s+=i<n?word[i]:'X7#/_%K'[(i+(t*30|0))%7];x.save();x.fillStyle=x.strokeStyle=col;x.font=size+"px Rationale,'Share Tech',monospace";x.textAlign='center';x.textBaseline='middle';x.lineWidth=5;x.translate(320,164);x.scale(1.18,1);const j=dt<.5||Math.sin(t*41)>.96?(Math.random()-.5)*26:0;x.fillText(s,j,0);x.strokeText(s,j,0);x.restore();x.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<320;y+=5)x.fillRect(0,y,640,1.6);}

/* ---------- 4. renderer: red runs a few frames behind cyan ---------- */
const gl=new T.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});gl.autoClear=true;gl.setClearColor(0,0);gl.outputColorSpace=T.LinearSRGBColorSpace;
const cam=new T.PerspectiveCamera(46,1,.1,40);let A,B;
const quadS=new T.Scene(),quadC=new T.OrthographicCamera(-1,1,1,-1,0,1);
const post=new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},px:{value:new T.Vector2()},floorY:{value:.2},split:{value:0},lag:{value:0},time:{value:0},hit:{value:0},alt:{value:0},bloom:{value:0},flr:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`precision highp float;varying vec2 u;uniform sampler2D a,b;uniform vec2 px;uniform float floorY,split,lag,time,hit,alt,bloom,flr;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 vec4 two(vec2 p){vec2 d=(p-.5)*split;vec4 c=texture2D(a,p-d),r=texture2D(b,p+d);return vec4(alt>.5?vec3(c.r,c.g,r.b):vec3(r.r,c.g,c.b),max(c.a,r.a*step(.001,lag)));}
 void main(){vec2 p=u;if(hit>.01){float row=floor(u.y*34.);p.x+=(h(vec2(row,floor(time*24.)))-.5)*.12*hit*step(.62,h(vec2(row*1.7,floor(time*18.))));}
  vec4 c=two(p);vec3 g=vec3(0.);g+=texture2D(a,p,3.).rgb*.13+texture2D(a,p,5.).rgb*.2;g.r=mix(g.r,texture2D(b,p,5.).r*.33,.6);c.rgb+=max(g-.012,0.);if(bloom>.01){vec3 b=max(texture2D(a,p,3.).rgb-.30,0.)*.35+max(texture2D(a,p,4.5).rgb-.2,0.)*.6+max(texture2D(a,p,6.).rgb-.1,0.)*.6;c.rgb+=b*bloom;}
  float under=floorY-u.y;if(under>0.){vec3 r=vec3(0.);float n=h(gl_FragCoord.xy);for(int i=0;i<18;i++){float f=(float(i)+n)/18.;vec2 q=vec2(u.x+(f-.5)*.012,floorY+under*(.5+f*1.6)+f*.16);r+=max(texture2D(a,q,3.).rgb*vec3(0.,1.,1.)+texture2D(b,q+vec2(.004,0.),3.).rgb*vec3(1.,0.,0.)-.05,0.)*(1.-f*.5);}
   c.rgb+=r*.0555*5.*(1.-hit*.4)*(1.-c.a)*smoothstep(0.,.03,under)*smoothstep(.36,.02,under)*flr;}
  gl_FragColor=vec4(c.rgb,clamp(c.a,0.,1.));}`,depthTest:false,depthWrite:false,transparent:true,blending:T.NoBlending});
quadS.add(new T.Mesh(new T.PlaneGeometry(2,2),post));

/* ---------- 5. backdrop, frame and code readout on one flat canvas ---------- */
const bg=$('bg'),bx=bg.getContext('2d');let quality=1,slow=0,seen=0,W=0,H=0,u=1,oy=0;
const BANDS=HOUSE.map(()=>[]);const reband=()=>BANDS.forEach((b,i)=>{b.length=0;const P=HOUSE[i].pal;let y=-380;while(y<400){const h=4+Math.random()*24;b.push([y,h,P[Math.min(P.length-1,Math.random()**1.6*P.length|0)],Math.random()<.1?(Math.random()-.5)*26:0]);y+=h;}});reband();
const noise=document.createElement('canvas');noise.width=90;noise.height=60;{const x=noise.getContext('2d'),d=x.createImageData(90,60);for(let i=0;i<d.data.length;i+=4){d.data[i]=Math.random()*255;d.data[i+1]=Math.random()*200;d.data[i+2]=255*Math.random();d.data[i+3]=Math.random()<.75?255:0;}x.putImageData(d,0,0);}
const LAY=[0,1].map(()=>{const c=document.createElement('canvas');c.width=860;c.height=900;return c;});
function banner(c,i,t){const h=HOUSE[i],z=c.getContext('2d');z.setTransform(1,0,0,1,0,0);z.globalCompositeOperation='source-over';z.clearRect(0,0,860,900);z.translate(430,360);z.fillStyle=z.strokeStyle='#fff';z.save();z.translate(0,-8);z.scale(1.1,1.1);CREST[i](z);z.restore();z.font="400 104px 'Dela Gothic One',sans-serif";z.textAlign='center';z.textBaseline='middle';z.save();z.translate(0,384);z.scale(Math.min(1.42,760/z.measureText(h.fam).width),1);z.fillText(h.fam,0,0);z.restore();
  z.globalCompositeOperation='source-atop';for(const b of BANDS[i]){z.fillStyle=b[2];z.fillRect(-430,b[0],860,b[1]+1);}z.fillStyle=h.word[0];z.fillRect(-430,326,860,140);z.fillStyle=h.word[1];z.fillRect(-430,334+((t*30|0)%5)*18,860,20);if(Math.sin(t*1.7)>.1){z.drawImage(noise,250,326,170,120);z.fillStyle=h.pal[5];z.fillRect(190,120,150,46);}}
function drawBg(t){const x=bx,go=P.scan>0&&P.scan<1;x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,bg.width,bg.height);const k=bg.width/W;banner(LAY[0],P.scan>=1?P.b:P.a,t);if(go)banner(LAY[1],P.b,t);
  x.save();x.scale(k,k);x.translate(W/2,oy);x.scale(u,u);const bs=BANDS[P.scan>=1?P.b:P.a];
  /* the crest changes in slices, just ahead of the mask */for(let i=0;i<30;i++){const yy=i*30,at=clamp(P.scan*1.5-i/30*.5-((i*7)%5)*.03),n=go&&at>.42,tear=go?Math.sin(clamp((at-.12)/.6)*Math.PI):0,o=(bs[i%bs.length]?.[3]||0)*(1+M.hit*5)+tear*(Math.random()-.5)*150;x.globalAlpha=.94;x.drawImage(LAY[n?1:0],0,yy,860,30.5,-430+o,S0.cy-360+yy,860,30.5);}
  x.globalAlpha=1;const fw=S0.fw,fh=S0.fh,fy=S0.fy;x.strokeStyle='#6d6d6d';x.lineWidth=1.2;const L=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();};for(const s of[-1,1]){for(const[a,b]of[[0,.14],[.28,.36],[.62,.7],[.86,1]])L(s*fw,fy+fh*a,s*fw,fy+fh*b);for(const yy of[0,1]){L(s*fw,fy+fh*yy,s*fw*.68,fy+fh*yy);x.strokeRect(s*(fw-11)-6,fy+(yy?fh-27:7),12,18);}}x.strokeStyle='#bbb';L(-70,fy,70,fy);L(-70,fy+fh,70,fy+fh);
  x.fillStyle='#cfcfcf';x.font="8.6px 'Liberation Sans',Arial,sans-serif";x.textBaseline='top';const n=codeN|0;for(let i=0;i<22;i++){const j=n-21+i;if(j<0)continue;x.fillText(LINES[j%LINES.length],-fw+20,fy+16+i*9.4);}x.restore();}
let codeN=8;const S0={cy:-58,fw:428,fh:760,fy:-410};

/* ---------- 6. the loop ---------- */
const SEG=4,LOOP=SEG*4,SPIN=2.05;/* four seconds a house; the turn starts 2.05 s in */
/* how far round it is after x seconds of turning: off the line fast, long settle */
const turn=x=>{if(x<=0)return 0;const k=3.6*x;return 1-Math.exp(-k)*(1+k+k*k/2+k*k*k/6);};
const M={yaw:0,vy:0,hit:0,x:0,swing:0,vs:0,sway:0,vsw:0,grab:0,vg:0,gp:0,vgp:0,push:0};
const P={a:0,b:1,scan:0,m:0,s:0};
const lerpH=k=>mix(HOUSE[P.a][k],HOUSE[P.b][k],P.m);
const EDGE=['#39e6d2','#39ff6a','#8ea0ff','#ff4a3c'];
function step(dt,t){const L=((t%LOOP)+LOOP)%LOOP,seg=Math.floor(L/SEG),s=L-seg*SEG;P.a=seg;P.b=(seg+1)%4;P.s=s;
  let y=HOUSE[seg].home;const dy=HOUSE[P.b].home-HOUSE[seg].home-2*Math.PI,pv=(seg+3)%4,py=HOUSE[seg].home-HOUSE[pv].home-2*Math.PI;y+=dy*turn(s-SPIN)-py*(1-turn(s+SEG-SPIN))+.07*Math.sin(L/LOOP*8*Math.PI);
  const old=M.yaw;M.yaw=y;let v=(y-old)/dt;if(Math.abs(y-old)>1)v=M.vy;const ay=clamp((v-M.vy)/dt,-60,60);M.vy=v;
  P.scan=clamp((s-SPIN-.32)/1.0);P.m=ss(0,1,clamp((s-SPIN-.22)/1.15));const id=HOUSE[P.a].id;
  if(!drag){M.vg+=(-26*M.grab-7*M.vg)*dt;M.vgp+=(-40*M.gp-9*M.vgp)*dt;M.grab+=M.vg*dt;M.gp+=M.vgp*dt;}
  M.vs+=(-34*Math.sin(M.swing)-M.vs*1.5+clamp(v*v*.5,0,24))*dt;M.swing=clamp(M.swing+M.vs*dt,-1.1,1.2);M.vsw+=(-34*Math.sin(M.sway)-M.vsw*1.3-ay*.42)*dt;M.sway=clamp(M.sway+M.vsw*dt,-1.1,1.1);
  for(const b of built)if(b?.ring)b.ring.rotation.set(-M.swing,M.sway*.25,M.sway);
  /* each house does its one trick while it faces you */const on=s>.75&&s<2.0;if(on&&S.mode!=='word'){S.mode='word';S.t0=t;if(id==='tengu'){M.hit=calm?0:.8;M.vs+=4;}if(id==='haohao'){S.red=!S.red;U.uNeon.value.setRGB(...(S.red?[1.,.16,.12]:[.30,1.,.98]));M.hit=calm?0:.3;}}if(!on)S.mode='eye';
  if(id==='haohao'&&s>2.1&&S.red){S.red=false;}
  if(id!=='haohao')U.uNeon.value.setRGB(.30,1.,.98);
  const open=id==='noh'&&on?1:0;S.vo+=((open-S.open)*120-S.vo*15)*dt;S.open+=S.vo*dt;
  /* nose and tongue: a small stretch, thrown by the turn */if(built[0])built[0].d.uPull.value=id==='tengu'?.28*ss(.8,1.1,s)*(1-ss(1.5,2.0,s)):0;if(built[2])built[2].d.uPull.value=id==='noh'?.75*ss(.95,1.2,s)*(1-ss(1.55,1.9,s)):0;
  const b4=t%4.7;S.blink=b4<.16?Math.abs(b4-.08)/.08:1;S.ex+=(Math.sin(t*.9)*.35-S.ex)*(1-Math.exp(-dt*5));S.ey=0;S.tx=Math.sin(t*1.1)*.5;
  M.hit*=Math.exp(-dt*5);U.uHot.value=M.hit*.05;M.push+=(clamp(Math.abs(v)/9)-M.push)*(1-Math.exp(-dt*5));for(const i of[P.a,P.b])built[i]?.tick?.(dt,t);codeN+=dt*(5+Math.abs(v)*3);
  const n=P.m>.5?P.b:P.a;if(n!==hi){hi=n;hud();}scramble(t);}
const tv=V3();
function cast(){const go=P.scan>0||P.m>0;built.forEach((b,i)=>{if(!b)return;const A=i===P.a,B=i===P.b&&go;b.g.visible=A||B;if(!b.g.visible)return;if(b.g.parent!==rig)rig.add(b.g);const mid=go&&P.scan<1;if(A&&P.scan>=1){b.g.visible=false;return;}b.d.uRole.value=mid?(A?1:2):0;for(const q of b.glows)q.visible=!mid&&P.m<.02||!A&&P.scan>.62;b.d.uMorph.value=go?(A?P.m:1-P.m):0;b.d.uNext.value=(built[A?P.b:P.a]||b).map;});
  U.uScan.value=P.scan;U.uEdge.value.set(EDGE[P.b]);}
function stand(yaw,pitch){rig.rotation.set(.13+pitch,0,-lerpH('roll')-.035,'XYZ');for(const b of built)if(b)b.g.rotation.y=yaw;rig.updateMatrixWorld(true);const g=(P.scan>=1&&built[P.b]||built[P.a]).g;U.uFrame.value.copy(g.matrixWorld);U.uUnframe.value.copy(g.matrixWorld).invert();
  let k=10;for(const b of[built[P.b],built[P.a]]){if(!b||!b.g.visible)continue;Object.keys(b.mid).map(n=>[n,tv.copy(b.mid[n]).applyMatrix4(b.g.matrixWorld).distanceTo(cam.position)]).sort((a,c)=>c[1]-a[1]).forEach(([n])=>{b.parts[n].renderOrder=k;k+=2;});if(b.film)b.film[0].renderOrder=b.parts[b.film[1]].renderOrder+1;}}
const hist=[],wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI;
function render(t){if(!built[P.a])return;cast();const vh=2*Math.tan(cam.fov*Math.PI/360),d=1/(192*u/H*vh)-M.push*.45;cam.position.set(0,0,d);cam.setViewOffset(W,H,-.022*Math.min(W,1300*u),-(oy+(-62-lerpH('my')*192)*u-H/2),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();U.uCam.value.copy(cam.position);U.uTime.value=t;
  let k=0;while(k<hist.length-1&&hist[k+1][0]<t-.07)k++;const p=hist[k]||[t,M.yaw+M.grab,M.gp],y=M.yaw+M.grab;let py=p[1];py=y+wrap(py-y);const lag=Math.abs(py-y)>.006||Math.abs(p[2]-M.gp)>.006;
  stand(y,M.gp);gl.setRenderTarget(A);gl.render(scene,cam);if(lag){stand(py,p[2]);gl.setRenderTarget(B);gl.render(scene,cam);}
  gl.setRenderTarget(null);const q=post.uniforms;q.a.value=A.texture;q.b.value=lag?B.texture:A.texture;q.lag.value=lag?1:0;q.alt.value=HOUSE[hi].lag;q.bloom.value=lerpH('bloom')+.5*Math.sin(P.scan*Math.PI);q.flr.value=lerpH('floor');q.split.value=.0022+M.hit*.02;q.time.value=t%100;q.hit.value=M.hit;q.floorY.value=1-(oy+345*u)/H;gl.render(quadS,quadC);}
/* labels break up and resolve into the next house's */
const F={no:'no',yl:'yl',kj:'kj',sub:'kj',s1:'side',s2:'side',tiny:'jp'};let sc0=-9;
function hud(){sc0=now;const h=HOUSE[hi];$('tag').style.background=h.chip;LINES=CODE.map(l=>l.replace('$F',h.fam.toLowerCase()).replace('$M',h.id).replace('$L',h.lag?'blue':'red').replace('$A',h.act.toUpperCase()));}
function scramble(t){const k=clamp((t-sc0)/.55),h=HOUSE[hi],mess=(s,g)=>k>=1?s:[...s].map((c,i)=>i/s.length<k||'[_] '.includes(c)?c:g[Math.random()*g.length|0]).join(''),put=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v;};for(const id in F){const s=h[F[id]];put(id,mess(s,/[a-z0-9]/i.test(s)?'X7#/%K0Z4N':'天鬼面好石田家'));}put('name','[__'+mess(h.mask,'X7#/%K0Z4N')+'__]');}

/* ---------- 7. layout ---------- */
function size(){W=innerWidth;H=innerHeight;const tall=H/W>1.15;u=tall?W/960:Math.min(W/1300,H/1130);oy=tall?H*.47:H*.475;S0.fw=tall?378:428;S0.fh=tall?860:760;S0.fy=tall?-450:-410;S0.cy=tall?-62:-58;
  const r=Math.min(devicePixelRatio||1,W<700?2:1.75)*quality;gl.setPixelRatio(r);gl.setSize(W,H,false);bg.width=W*Math.min(devicePixelRatio||1,2);bg.height=H*Math.min(devicePixelRatio||1,2);cam.aspect=W/H;
  const o={samples:4,type:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter};A?.dispose();B?.dispose();const rw=Math.floor(W*r),rh=Math.floor(H*r);A=new T.WebGLRenderTarget(rw,rh,o);B=new T.WebGLRenderTarget(rw,rh,o);
  const s=document.documentElement.style;s.setProperty('--u',u+'px');s.setProperty('--oy',oy+'px');s.setProperty('--hw',tall?448:clamp(W/u/2-64,612,820));document.body.classList.toggle('tall',tall);}
addEventListener('resize',size);

/* ---------- 8. you can still take hold of it; let go and it falls back into the loop ---------- */
const el=$('gl');let drag=null;
el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,now];document.body.classList.add('held');});
el.addEventListener('pointermove',e=>{if(!drag)return;const k=2.6/(400*Math.max(.55,u)),dt=Math.max(.008,now-drag[2]),dx=(e.clientX-drag[0])*k,dy=(e.clientY-drag[1])*k*.5;M.grab+=dx;M.gp=clamp(M.gp+dy,-.5,.6);M.vg=mix(M.vg,dx/dt,.4);M.vgp=0;drag=[e.clientX,e.clientY,now];});
const drop=()=>{drag=null;M.vg=clamp(M.vg,-12,12);document.body.classList.remove('held');};el.addEventListener('pointerup',drop);el.addEventListener('pointercancel',drop);
/* inside the portfolio's enlarged view, Esc should still close it */
addEventListener('keydown',e=>{if(e.key==='Escape'&&parent!==window)try{parent.document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));}catch(_){}});

/* ---------- 9. run ---------- */
let now=0,prev=0,clock=0;
function frame(ms){if(!window.__hold){const t=ms/1000,raw=t-prev,dt=Math.min(.05,Math.max(.001,raw));prev=t;/* drop resolution, not frames, on slower devices */if(raw<.5&&++seen>30){slow+=(raw-slow)*.06;if(slow>.03&&quality>.5&&seen>70){quality*=.78;seen=0;slow=0;size();}}
   if(!document.hidden){/* wait at the door if the next mask is still being sculpted */const s=clock%SEG;if(!(s+dt>SPIN&&s<=SPIN&&!built[(Math.floor(clock/SEG)+1)%4])&&!calm)clock+=dt;advance(dt,clock);}}requestAnimationFrame(frame);}
function advance(dt,t){now=t;for(let r=dt;r>1e-6;){const s=Math.min(r,.012);r-=s;step(s,t-r);}
  tick+=dt;if(tick>1/24-.002){tick=0;drawScreen(t);if(!calm&&Math.abs(t-glT)>.22){glT=t;if(Math.random()<.5||Math.abs(M.vy)>4)reband();}drawBg(t);$('tag').style.setProperty('--g',M.hit>.2||P.scan>0&&P.scan<1||Math.sin(t*2.3)>.93?((Math.random()-.5)*8).toFixed(1)+'px':'0px');}
  hist.push([t,M.yaw+M.grab,M.gp]);while(hist.length>2&&(hist[0][0]<t-.4||hist[0][0]>t))hist.shift();if(!window.__skip)render(t);}
let glT=0;size();ensure(0);hud();sc0=-9;scramble(9);drawScreen(0);drawBg(0);document.fonts?.ready.then(()=>drawBg(0));$('load').remove();
let k=1;const later=()=>{if(k<4){ensure(k++);setTimeout(later,120);}else if(parent!==window)requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage('masks-ready',location.origin)));};setTimeout(later,300);
/* the portfolio opens this page on top of a small recording of the same loop: tell it when to swap, then pick up at its frame */
addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&typeof e.data.masks==='number'){clock=((e.data.masks%LOOP)+LOOP)%LOOP;hist.length=0;for(const i of[0,1,2,3])ensure(i);const q=clock-Math.floor(clock/SEG)*SEG;const n=HOUSE[(Math.floor(clock/SEG)+(q>SPIN+.8?1:0))%4];hi=HOUSE.indexOf(n);hud();sc0=-9;}});
window.__loop={M,P,S,advance,ensure,LOOP,built};
requestAnimationFrame(frame);
}
