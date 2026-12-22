'use strict';
(() => {
// Paint each bloom in local space before terrain warping and wind.
const washes={
 lavender:['#42285f','#9871cb','#f2d4ff'],
 lilac:['#523477','#b498df','#ffdcfa'],
 ivory:['#977a9f','#f4e3de','#fffbcf'],
 cream:['#a582a1','#ffebca','#fffef2'],
 blue:['#20154f','#3d55be','#9edaff'],
 peach:['#863951','#ef957b','#ffe1b3'],
 gold:['#965023','#efb749','#fff5a2'],
 mauve:['#603d80','#b88ad7','#ffdbf5']
};
for(const name of Object.keys(washes)){
 washes[name]=washes[name].map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
}
function petal(m,x,y,z,rx,ry,rz,style,angle=0){
 const start=m.data.length,[shadow,body,light]=washes[style];
 const radial=style==='blue';
 const segments=WildwoodPerformance.mobile?6:10;
 const rings=WildwoodPerformance.mobile?4:6;
 m.ellipsoid(x,y,z,rx,ry,rz,'#ffffff',false,segments,rings);
 const c=Math.cos(angle),s=Math.sin(angle);
 for(let i=start;i<m.data.length;i+=9){
   const u=(m.data[i]-x)/rx,v=(m.data[i+1]-y)/ry,w=(m.data[i+2]-z)/rz;
   const outward=u*c+w*s,across=w*c-u*s;
   // Overlapping petals shade one another near the heart of the flower.
   const height=radial ? .48+.43*outward+.18*v : .5+.5*v;
   const fold=Math.cos((segments<10?3:5)*(Math.atan2(w,u)-angle)+v*.8)*(1-v*v);
   const wash=Math.max(0,Math.min(1,height+.105*fold));
   const shade=Math.min(1,wash*1.72),glaze=Math.max(0,(wash-.58)/.42);
   const streak=Math.max(0,1-Math.abs(across-.18*v)*4)*Math.max(0,outward)*.17;
   for(let k=0;k<3;k++){
     const tint=shadow[k]+(body[k]-shadow[k])*shade;
     m.data[i+6+k]=Math.min(1,tint+(light[k]-tint)*glaze+streak*light[k]);
   }
 }
}
// Stagger the whorls so the lower florets face out and the crown opens upward.
function lavenderSpike(m,x,h,z,yaw){
 const base=h-.064;
 m.link([x,base,z],[x,base+.258,z],.009,'#594275',.004);
 const counts=WildwoodPerformance.mobile?[4,4,3,3,1]:[5,5,4,3,1];
 for(let tier=0;tier<counts.length;tier++){
   const count=counts[tier],scale=1-.077*tier;
   for(let j=0;j<count;j++){
     const a=yaw+tier*2.399+j*2*Math.PI/count;
     const y=base+tier*(.076-.003*tier)+.005*Math.sin(a*3);
     const tilt=tier===4?Math.PI/2:.23+tier*.15;
     const c=Math.cos(a),s=Math.sin(a),up=Math.sin(tilt),out=Math.cos(tilt);
     // Local coordinates run along the tube, across the mouth and up its lip.
     const axis=[out*c,up,out*s],side=[-s,0,c],lift=[-up*c,out,-up*s];
     const [shadow,body,light]=washes[(tier+j)%3?'lavender':'lilac'];
     const vertex=(depth,r,angle,curve,tint)=>{
       const u=Math.cos(angle),v=Math.sin(angle),pos=[x,y,z],normal=[];
       for(let k=0;k<3;k++){
         const radial=side[k]*u+lift[k]*v;
         pos[k]+=scale*(axis[k]*depth+radial*r);
         normal.push(axis[k]+curve*radial);
       }
       const length=Math.hypot(...normal);
       return [...pos,...normal.map(n=>n/length),...tint];
     };
     const root=vertex(0,0,0,0,shadow);
     const throat=vertex(.047,0,0,0,shadow);
     const mid=body.map((v,k)=>.55*v+.45*shadow[k]);
     for(let i=0;i<5;i++){
       const angle=(i+.25)*2*Math.PI/5,half=Math.PI/5;
       const length=i<2 ? .045 : .039;
       const left=vertex(.045,.016,angle-half,.9,mid);
       const right=vertex(.045,.016,angle+half,.9,mid);
       const lobe=vertex(.066,length*.84,angle-.45,.38,body);
       const tip=vertex(.066,length,angle,.1,light);
       const edge=vertex(.066,length*.84,angle+.45,.38,body);
       m.data.push(...root,...left,...right,...throat,...right,...left,
                   ...left,...lobe,...tip,...left,...tip,...right,...right,...tip,...edge);
     }
   }
 }
}
// Two offset rings of three cupped petals share a base at the stem.
function tulipBloom(m,x,h,z,yaw){
 const columns=WildwoodPerformance.mobile?6:8,rows=WildwoodPerformance.mobile?4:6;
 for(let j=0;j<6;j++){
   const inner=j%2===1,axis=yaw+j*Math.PI/3;
   const [shadow,body,light]=washes[inner ? 'cream':'ivory'];
   const height=(inner ? .304 : .273)+.009*Math.sin(axis*4+yaw);
   const vertices=[];
   for(let row=0;row<=rows;row++){
     const t=row/rows,arch=Math.sin(Math.PI*t);
     for(let i=0;i<=columns;i++){
       const u=i*2/columns-1,edge=u*u;
       const angle=axis+u*(.87+.22*arch)+.09*t;
       const c=Math.cos(angle),s=Math.sin(angle);
       // Bulging sides tuck in toward the lip, then curl out at the corners.
       const radius=.012+(inner ? .089 : .122)*t+(inner ? .059 : .078)*arch
                    +.024*t**5*edge+.009*u*arch;
       const y=h-.04+height*t-(.064*edge+.016*edge**3)*t**3;
       const slope=.18-.68*Math.cos(Math.PI*t)+.21*edge;
       const inv=1/Math.hypot(1,slope);
       const wash=Math.min(1,t*1.65),rim=t**3;
       const grooves=.045*Math.cos(3*Math.PI*u)*arch;
       const colour=body.map((v,k)=>{
         const tint=shadow[k]+(v-shadow[k])*wash;
         return Math.min(1,(tint+(light[k]-tint)*rim)*(1-.18*edge*arch+grooves));
       });
       vertices.push([x+c*radius,y,z+s*radius,c*inv,slope*inv,s*inv,...colour]);
     }
   }
   for(let row=0;row<rows;row++)for(let i=0;i<columns;i++){
     const a=row*(columns+1)+i,b=a+columns+1;
     m.data.push(...vertices[a],...vertices[b],...vertices[a+1],
                 ...vertices[a+1],...vertices[b],...vertices[b+1]);
   }
 }
 m.ellipsoid(x,h+.07,z,.065,.055,.065,'#e6ce80',false,6,3);
}
function bell(m,top,p,q,k){
 // Bluebells have a dark throat and alternating lilac folds at the lip.
 const start=m.data.length;
 m.triangle(top,p,q,'#37276e');
 const rims=[[.41,.46,.88],[.74,.78,1]];
 m.data.splice(start+15,3,...rims[k%2]);
 m.data.splice(start+24,3,...rims[1-k%2]);
}
window.FlowerPaint={petal,bell};
const palette=['#648751','#789854','#8da962','#a1b773','#557a52'];
// A compact second vertex stream keeps leaf coordinates attached to the
// folded faces through terrain warping, wind and falling-leaf rotation.
function blade(m,outline,mid,color,width,seed){
 let offset=m.data.length/9*4;
 const end=offset+outline.length*12;
 if(!m.bladeData||m.bladeData.length<end){
   const next=new Int8Array(Math.max(4096,end*2));
   if(m.bladeData)next.set(m.bladeData);
   m.bladeData=next;
 }
 for(let j=0;j<outline.length;j++){
   const a=outline[j],b=outline[(j+1)%outline.length];
   m.triangle(a.point,b.point,mid.point,color);
   for(const v of [a,b,mid]){
     m.bladeData[offset++]=Math.round(v.u*127);
     m.bladeData[offset++]=Math.round(v.w*127);
     // The sign flags the centre so the shader can trace the leaf margin.
     m.bladeData[offset++]=(v===mid?-1:1)*Math.round(width*127);
     m.bladeData[offset++]=1+Math.floor(Math.abs(Math.sin(seed*318.7))*125);
   }
 }
}
function bladeStream(m){
 const length=m.data.length/9*4;
 if(m.bladeData?.length>=length)return m.bladeData.subarray(0,length);
 const out=new Int8Array(length);
 if(m.bladeData)out.set(m.bladeData);
 return out;
}
function leaf(m,x,y,z,size,yaw,tilt,color,seed=x+z){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const p=(u,v,w)=>({u,w,point:[x+(u*c-w*s)*size,y+(v+u*tilt)*size,z+(u*s+w*c)*size]});
 blade(m,[p(-.65,0,0),p(0,0,.3),p(.65,0,0),p(0,0,-.3)],p(0,.12,0),color,.3,seed);
}
class WoodlandFoliage{
 constructor(){this.mesh=new MythicMesh.Mesh();this.trees=[];this.colliders=[];this.shrubs=0;this.individualLeaves=0;this.mossPatches=0;this.flowers={lavender:0,whiteTulips:0};this.seed=39187;this.time=0;this.wind=1;this.leaves=[];this.limit=WildwoodPerformance.mobile?36:72;}
 random(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
 treeLeaf(x,y,z,size,yaw,tilt,type){const m=this.mesh,r=()=>this.random(),c=Math.cos(yaw),sn=Math.sin(yaw),width=(type==='willow'||type==='spruce'?.11:.25)+r()*.09,skew=(r()-.5)*.16,fold=.05+r()*.13,co=type==='flowering'&&r()<.24?[.91+r()*.08,.62+r()*.18,.69+r()*.18]:type==='spruce'?[.22+r()*.12,.39+r()*.13,.29+r()*.1]:[.28+r()*.22,.42+r()*.23,.22+r()*.16];
  const pt=(u,w,v=0)=>({u,w,point:[x+(u*c-w*sn)*size,y+(u*tilt+v)*size,z+(u*sn+w*c)*size]}),outline=[pt(-.62,0)];const steps=type==='oak'?4:type==='willow'||type==='spruce'?1:2;for(let side=0;side<2;side++)for(let j=1;j<=steps;j++){const t=j/(steps+1),u=side===0?-.62+t*1.3:.68-t*1.3,profile=Math.sin(t*Math.PI)*(type==='oak'?(j%2?.82:1.18):1),w=(side===0?1:-1)*width*profile+skew*t;outline.push(pt(u,w,(r()-.5)*.035));if(side===0&&j===steps)outline.push(pt(.68,0));}const mid=pt(skew,0,fold);blade(m,outline,mid,co,width,x+y+z);this.individualLeaves++;}
 tree(x,z,size=1,type){const m=this.mesh,r=()=>this.random();type=type||['willow','dead','deciduous','oak','spruce','flowering'][this.trees.length%6];const h=(size>=3?7+r()*2.2:13+r()*5)*size,bark=type==='dead'?'#80705c':type==='flowering'?'#92745f':'#80674c';const hash=Math.sin(x*12.9898+z*78.233)*43758.5453,thickness=size>=3?1:.7+(hash-Math.floor(hash))*.9,radius=(type==='oak'?.64:type==='spruce'?.42:.53)*size*thickness;this.trees.push({x,z,h,size,type,radius,thickness});
  const lean=(r()-.5)*.45*size;this.barkTrunk(x,z,h*(type==='spruce'?.96:.78),radius,lean,bark);
  if(type==='spruce'){for(let tier=0;tier<9;tier++){const y=h*(.22+tier*.075),reach=(2.3-tier*.22)*size;for(let arm=0;arm<5;arm++){const a=arm*1.257+tier*.58+r()*.25,end=[x+Math.cos(a)*reach,y-.22,z+Math.sin(a)*reach];m.link([x,y+.15,z],end,.06*size,bark,.012);const n=WildwoodPerformance.mobile?4:6;for(let j=0;j<n;j++){const t=(j+.2)/n;for(const side of [-1,1])this.treeLeaf(x+(end[0]-x)*t,y-.22*t,z+(end[2]-z)*t,(.45+(1-t)*.35)*size,a+side*.85,-.16,'spruce');}}}}
  else{const arms=type==='oak'?9:7;for(let i=0;i<arms;i++){const a=i*2.399+r()*.5,reach=(type==='oak'?2.7:type==='willow'?2.3:1.9)*size*(.65+r()*.35),y=h*(.48+r()*.3),joint=[x+Math.cos(a)*reach*.5,y,z+Math.sin(a)*reach*.5],tip=[x+Math.cos(a)*reach,y+(.6+r()*.8)*size,z+Math.sin(a)*reach];m.link([x+lean*.5,h*.4,z],joint,.13*size,bark,.07);m.link(joint,tip,.07*size,bark,.018);
   if(type==='dead'){for(let k=0;k<3;k++)m.link(tip,[tip[0]+(r()-.5)*.8,tip[1]+.3+r()*.7,tip[2]+(r()-.5)*.8],.025,bark,.003);continue;}
   if(type==='willow'){for(let strand=0;strand<2;strand++){const sx=tip[0]+(r()-.5)*.9,sz=tip[2]+(r()-.5)*.9,drop=(1.7+r()*1.7)*size;let previous=[sx,tip[1],sz];for(let j=1;j<=7;j++){const q=[sx+Math.sin(j*.4+a)*.25,tip[1]-drop*j/7,sz+Math.cos(j*.35+a)*.2];m.link(previous,q,.012,'#7a8856',.009);for(const side of [-1,1])this.treeLeaf(q[0],q[1],q[2],(.48+r()*.2)*size,a+side*.7,-.9-r()*.5,'willow');previous=q;}}}
   else{const count=WildwoodPerformance.mobile?22:32;for(let j=0;j<count;j++){const t=r(),u=r()*6.283,spread=Math.sqrt(r())*(type==='oak'?1.25:1)*size;this.treeLeaf(joint[0]+(tip[0]-joint[0])*t+Math.cos(u)*spread,joint[1]+(tip[1]-joint[1])*t+(r()-.4)*1.3*size,joint[2]+(tip[2]-joint[2])*t+Math.sin(u)*spread,(.55+r()*.45)*size,u,(r()-.5)*1.2,type);}}
  }}
  if(size<3)this.rootSystem(x,z,radius,size,bark);this.moss(x,z,h*.78,radius,lean);
 }
 barkTrunk(x,z,height,radius,lean,bark){const m=this.mesh,co=[1,3,5].map(k=>parseInt(bark.slice(k,k+2),16)/255),segments=WildwoodPerformance.mobile?12:18,rings=9;const pt=(a,y)=>{const t=y/height,rr=radius*(1-.62*t)*(1+.13*Math.sin(a*7+y*.7)+.05*Math.sin(a*13-y));return [x+Math.cos(a)*rr+lean*t,y,z+Math.sin(a)*rr-.12*t];};for(let i=0;i<segments;i++){const a=i*6.283/segments,b=(i+1)*6.283/segments;for(let j=0;j<rings;j++){const y=j*height/rings,yy=(j+1)*height/rings,points=[pt(a,y),pt(b,y),pt(b,yy),pt(a,yy)],shade=.88+(i%4)*.04;for(const k of [0,1,2,0,2,3]){const p=points[k],angle=k===0||k===3?a:b;m.data.push(...p,Math.cos(angle),.04,Math.sin(angle),...co.map(v=>v*shade));}}if(i%3===0)for(let j=0;j<5;j++)m.link(pt(a,j*height/5),pt(a+.025,(j+1)*height/5),.03*radius,bark,.018*radius);}}
 moss(x,z,height,radius,lean=0,ancient=false){const m=this.mesh;for(let patch=0;patch<6;patch++){const a=2.1+patch*.7+(this.random()-.5)*.5,base=.1+this.random()*2.8,spread=.3+this.random()*.35,tall=.45+this.random()*.85,pt=(u,v)=>{const y=base+v*tall,angle=a+u*spread,t=y/height,rr=(ancient?radius-y*.034+Math.sin(angle*7+y*.4)*.1:radius*(1-.62*t)*(1+.13*Math.sin(angle*7+y*.7)+.05*Math.sin(angle*13-y)))+.026;return [x+Math.cos(angle)*rr+lean*t,y,z+Math.sin(angle)*rr-.12*t];};for(let i=0;i<3;i++)for(let j=0;j<4;j++){if((i===0||i===2)&&this.random()<.35)continue;const u=i/3-.5,v=j/4,co=['#486740','#5b7945','#6d864c','#3e5d3c'][(i+j+patch)%4];m.triangle(pt(u,v),pt(u+1/3,v),pt(u+1/3,v+.25),co);m.triangle(pt(u,v),pt(u+1/3,v+.25),pt(u,v+.25),co);}this.mossPatches++;}}
 rootSystem(x,z,radius,size,bark){const m=this.mesh,count=5+Math.floor(this.random()*3);for(let i=0;i<count;i++){const a=i*6.283/count+this.random()*.22,length=(1.5+this.random()*.8)*size,side=i%2?1:-1,points=[[radius*.65,.35,0],[radius+.28,.3,side*.12],[radius+length*.55,.12,-side*.08],[radius+length*.82,-.10,side*.1],[radius+length,-.28,0]].map(([r,y,k])=>[x+Math.cos(a)*r-Math.sin(a)*k,y,z+Math.sin(a)*r+Math.cos(a)*k]);for(let j=0;j<4;j++){m.link(points[j],points[j+1],radius*(.36-j*.065),bark,radius*(.29-j*.065));this.colliders.push({shape:'capsule',kind:'root',ax:points[j][0],az:points[j][2],bx:points[j+1][0],bz:points[j+1][2],r:radius*(.36-j*.065),top:Math.max(points[j][1],points[j+1][1])+radius*(.36-j*.065)});}if(i%2===0)m.link(points[2],[points[2][0]+Math.cos(a+.65)*size*.65,-.2,points[2][2]+Math.sin(a+.65)*size*.65],radius*.12,bark,.012);}}
 giantOak(x,z){this.tree(x,z,3.3,'oak');this.giant={x,z,door:'boarded',height:this.trees.at(-1).h,radius:2.7,front:z+2.74};const m=this.mesh;
  // Tapered, irregular bark strips with raised ridges and alternating deep fissures.
  const bark=['#70553c','#816044','#8d6c4d','#604936','#977557'];
  for(let i=0;i<28;i++){const angle=i*6.283/28,next=(i+1)*6.283/28;const point=(a,y)=>{const radius=2.65-y*.034+Math.sin(a*7+y*.4)*.1;return [x+Math.cos(a)*radius,y,z+Math.sin(a)*radius];};for(let j=0;j<12;j++){const y=j*1.1,aa=point(angle,y),bb=point(next,y),cc=point(next,y+1.1),dd=point(angle,y+1.1);m.triangle(aa,bb,cc,bark[i%5]);m.triangle(aa,cc,dd,bark[(i+j%3)%5]);}if(i%2===0)for(let j=0;j<8;j++)m.link(point(angle,j*1.55),point(angle+.012,(j+1)*1.55),.045,bark[i%5],.025);}
  for(let i=0;i<9;i++){const a=i*.698,side=i%2?1:-1,points=[[1.8,.68,0],[2.65,.46,side*.16],[3.3,.18,-side*.12],[3.95,-.14,side*.22],[4.6,-.26,0]].map(([r,y,k])=>[x+Math.cos(a)*r-Math.sin(a)*k,y,z+Math.sin(a)*r+Math.cos(a)*k]);for(let j=0;j<points.length-1;j++){m.link(points[j],points[j+1],.38-j*.075,'#796149',.30-j*.072);this.colliders.push({shape:'capsule',kind:'root',ax:points[j][0],az:points[j][2],bx:points[j+1][0],bz:points[j+1][2],r:.38-j*.075,top:Math.max(points[j][1],points[j+1][1])+.38-j*.075});}m.link(points[2],[points[2][0]+Math.cos(a+.7)*1.1,-.18,points[2][2]+Math.sin(a+.7)*1.1],.14,'#6d533c',.025);}this.giant.roots='angular and partly buried';this.moss(x,z,13.2,2.65,.1,true);
  for(const [u,v] of [[1.1,4],[-1.2,7],[.65,10]]){const r=2.65-v*.034,zz=z+Math.sqrt(r*r-u*u)+.04;m.ellipsoid(x+u,v,zz,.17,.36,.018,'#4f3b2d',false,10,6);m.ellipsoid(x+u,v,zz+.02,.085,.22,.014,'#967455',false,8,5);}
  const y=.1,front=this.giant.front,p=(u,v,d=0)=>[x+u,y+v,front+d];m.triangle(p(-.7,0),p(.7,0),p(.7,1.9),'#30251c');m.triangle(p(-.7,0),p(.7,1.9),p(-.7,1.9),'#30251c');for(let i=0;i<10;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;m.triangle(p(0,1.9),p(Math.cos(a)*.7,1.9+Math.sin(a)*.7),p(Math.cos(b)*.7,1.9+Math.sin(b)*.7),'#30251c');}
  for(let i=0;i<6;i++){const u=-.59+i*.235,h=1.9+Math.sqrt(Math.max(0,.49-u*u));m.box(x+u,y,front+.045,.195,h,.07,i%2?'#705638':'#5e482f');for(let j=0;j<3;j++){const offset=(j-1)*.052;for(let k=0;k<6;k++)m.link(p(u+offset+Math.sin(k*2+i)*.012,k*h/6,.086),p(u+offset+Math.sin((k+1)*2+i)*.012,(k+1)*h/6,.086),.006,j%2?'#927449':'#443323',.004);}}
  for(const [v,slope] of [[.6,.2],[1.35,-.32],[2,.15]]){const a=p(-.86,v,.13),b=p(.86,v+slope,.13),c=p(.86,v+slope+.22,.13),d=p(-.86,v+.22,.13);m.triangle(a,b,c,'#b09468');m.triangle(a,c,d,'#b09468');for(let j=0;j<3;j++)m.link(p(-.83,v+.04+j*.065,.14),p(.83,v+slope+.04+j*.065,.14),.007,j%2?'#d0b07a':'#79603e',.004);for(const u of [-.65,.65])m.ellipsoid(...p(u,v+.11+(u+.86)/1.72*slope,.15),.035,.035,.015,'#55483b',false,5,3);m.ellipsoid(...p(-.2,v+.09,.146),.08,.027,.008,'#795d3d',false,8,4);}
 }
 doorLight(t,day,eye){const m=new MythicMesh.Mesh(),beams=new MythicMesh.Mesh(),glow=[],night=Math.max(0,1-day*1.7);this.doorNight=night;if(!this.giant||night<.01)return {solid:new Float32Array(),glow:new Float32Array()};const {x,z,front}=this.giant,flicker=.94+Math.sin(t*1.3)*.035+Math.sin(t*2.7)*.025,col=[1,.64,.25].map(v=>v*night*flicker);
  // Each narrow light slit sits between the actual wooden door slats; crossboards mask it.
  for(let i=0;i<5;i++){const u=-.4725+i*.235,h=1.9+Math.sqrt(Math.max(0,.49-u*u));m.box(x+u,.14,front+.092,.032,h-.06,.005,col,true);const start=[x+u,.065,front+.15],end=[x+u*2,.065,front+3.4];beams.triangle([start[0]-.022,...start.slice(1)],[start[0]+.022,...start.slice(1)],[end[0]+.12,...end.slice(1)],col.map(v=>v*.11),true);beams.triangle([start[0]-.022,...start.slice(1)],[end[0]+.12,...end.slice(1)],[end[0]-.12,...end.slice(1)],col.map(v=>v*.11),true);}
  for(const v of beams.data)glow.push(v);const halo=MythicMesh.glow([x,1.2,front+.12],'#e9a64e',eye,1.5,night*.12);for(const v of halo)glow.push(v);return {solid:new Float32Array(m.data),glow:new Float32Array(glow)};
 }
 shrub(x,z){this.shrubs++;const m=this.mesh,r=()=>this.random();for(let i=0;i<5;i++){const a=i*2.399+r()*.3,h=.35+r()*.5,end=[x+Math.cos(a)*.35,h,z+Math.sin(a)*.35];m.link([x,.02,z],end,.018,'#64854f',.008);for(let j=1;j<=4;j++){const t=j/4;for(const side of [-1,1])leaf(m,x+(end[0]-x)*t,h*t,z+(end[2]-z)*t,.2+(1-t)*.18,a+side*.85,.3,palette[(i+j)%5]);}}
 }
 flowerPatch(x,z,type){const m=this.mesh;for(let i=0;i<3;i++){const a=i*2.399,cx=x+Math.cos(a)*.22,cz=z+Math.sin(a)*.22,h=.55+this.random()*.22;
  m.link([cx,.02,cz],[cx,h,cz],.017,'#537b50',.009);
  if(type==='lavender'){this.flowers.lavender++;lavenderSpike(m,cx,h,cz,a);for(const side of [-1,1])leaf(m,cx,h*.35,cz,.28,a+side,.7,'#799784');}
  else{this.flowers.whiteTulips++;tulipBloom(m,cx,h,cz,a);for(const side of [-1,1])leaf(m,cx,h*.3,cz,.48,a+side*.8,1.1,'#668e5a');}
 }}
 staticBlades(){return bladeStream(this.mesh);}
 staticMesh(){return new Float32Array(this.mesh.data);}
 spawn(p,position){const nearby=this.trees.filter(t=>t.type!=='dead'&&Math.hypot(t.x-position.x,t.z-position.z)<23),tree=nearby[Math.floor(this.random()*nearby.length)];if(!tree){p.active=false;return;}const a=this.random()*6.283,r=this.random()*2*tree.size;Object.assign(p,{active:true,type:tree.type,x:tree.x+Math.cos(a)*r,y:tree.h*(.65+this.random()*.3),z:tree.z+Math.sin(a)*r,vx:0,vy:-.15,vz:0,age:0,rest:0,phase:this.random()*6.283,size:.14+this.random()*.13,color:['#b4bb69','#a8ad59','#bf9d61','#7c9c58'][Math.floor(this.random()*4)]});}
 update(dt,position,weather,advance=true){if(!advance)return;this.time+=dt;const desired=weather==='rain'?1.45:weather==='cloudy'?1.2:.85;this.wind+=(desired-this.wind)*(1-Math.exp(-dt*.5));
  if(this.leaves.length<this.limit){const p={};this.spawn(p,position);this.leaves.push(p);}
  for(const p of this.leaves){if(!p.active||Math.hypot(p.x-position.x,p.z-position.z)>28){this.spawn(p,position);continue;}p.age+=dt;if(p.y<=.08){p.rest+=dt;if(p.rest>4)this.spawn(p,position);continue;}
   const gust=(.7+Math.sin(this.time*.55+p.phase)*.25)*this.wind;p.vx+=(gust*.65-p.vx)*Math.min(1,dt*1.8);p.vz+=(gust*.35+Math.sin(this.time*.9+p.phase)*.3-p.vz)*Math.min(1,dt*1.5);p.vy=Math.max(-.58,p.vy-dt*.45);p.x+=(p.vx+Math.sin(p.age*3+p.phase)*.18)*dt;p.z+=p.vz*dt;p.y=Math.max(.075,p.y+(p.vy+Math.sin(p.age*2+p.phase)*.12)*dt);
  }
 }
 fallingMesh(){const m=new MythicMesh.Mesh();for(const p of this.leaves)if(p.active)leaf(m,p.x,p.y-p.rest*.018,p.z,p.size,p.phase+p.age*.7,p.rest?0:Math.sin(p.age*3+p.phase)*.9,p.color,p.phase);this.fallingBlades=bladeStream(m);return new Float32Array(m.data);}
 diagnostics(){return {trees:this.trees.length,thicknessRange:{min:Math.min(...this.trees.map(t=>t.thickness)),max:Math.max(...this.trees.map(t=>t.thickness))},trunkRadius:{min:Math.min(...this.trees.map(t=>t.radius)),max:Math.max(...this.trees.map(t=>t.radius))},rootStyle:'tapered branching roots with buried tips',shrubs:this.shrubs,individualLeaves:this.individualLeaves,mossPatches:this.mossPatches,treeTypes:Object.fromEntries(['willow','dead','deciduous','oak','spruce','flowering'].map(type=>[type,this.trees.filter(t=>t.type===type).length])),flowers:{...this.flowers},giantOak:this.giant?{...this.giant,nightLight:this.doorNight||0}:null,minHeight:Math.min(...this.trees.map(t=>t.h)),maxHeight:Math.max(...this.trees.map(t=>t.h)),fallingLeaves:this.leaves.filter(p=>p.active).length,leafLimit:this.limit,wind:this.wind,time:this.time,vertices:this.mesh.data.length/9};}
}
window.WoodlandFoliage=WoodlandFoliage;
})();
