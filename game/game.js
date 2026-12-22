'use strict';
(() => {
const $=id=>document.getElementById(id),M=WildwoodModel,canvas=$('world'),P=WildwoodPond;
const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
function fail(text){$('error').hidden=false;$('error').textContent=text;document.body.dataset.ready='error';}
if(!gl){fail('WebGL could not start. Open this game in Edge or Chrome with graphics acceleration enabled.');return;}
let state=M.fresh(),saveAvailable=true;
try{state=M.validate(JSON.parse(localStorage.getItem('wildwood-save-v1')));}catch(e){saveAvailable=false;}
function save(){try{localStorage.setItem('wildwood-save-v1',JSON.stringify(state));saveAvailable=true;}catch(e){saveAvailable=false;document.querySelector('.status').textContent='Offline · saving unavailable';}}
const vs=grassSway+dewGlint+`uniform float sunlight;varying mediump vec2 flashes,leafPaint;attribute vec4 blade;varying mediump vec4 leaf;attribute vec3 p,n,c;uniform mat4 vp;uniform vec3 eye,lightColor,sunDirection,lanternPosition,focus,oakPosition;uniform float ambient,diffuse,lanternStrength,foliageWind,windTime,oakStrength,groundDetail,grassWind;varying vec3 color,woodPosition;varying float dist,cutaway,woodGrain,grassGrain;void main(){leaf=blade;leaf.z=abs(blade.z);woodPosition=p;float hillQ=pow((p.x+8.)/7.8,2.)+pow((p.z-10.3)/7.7,2.);float hillY=-.75+5.1*sqrt(max(0.,1.-hillQ));grassGrain=max(groundDetail,hillQ<1.&&p.y>0.&&abs(p.y-hillY)<.18&&c.g>c.r*1.05?1.:0.);woodGrain=foliageWind>0.&&c.r>c.g*1.1&&c.g>c.b*1.1?1.:0.;vec3 q=p;float bend=grassWind>.5?n.y:min(p.y/8.,1.5);float gust=sin(windTime*.65+p.x*.11+p.z*.08);q.x+=foliageWind*bend*bend*(.22+gust*.24);q.z+=foliageWind*bend*bend*sin(windTime*.48+p.z*.13)*.2;q.x+=foliageWind*bend*sin(windTime*1.7+p.x*2.+p.z)*.025;vec3 ray=focus-eye;float along=clamp(dot(q-eye,ray)/max(dot(ray,ray),.01),0.,1.);float corridor=1.-smoothstep(.7,1.8,distance(q,eye+ray*along));cutaway=foliageWind>0.&&p.y>2.8?max(1.-smoothstep(2.,5.,distance(q,eye)),corridor*step(.02,along)*step(along,.92)):0.;q.xz+=grassWind*sway(p,bend,windTime);gl_Position=vp*vec4(q,1.);
 leafPaint=vec2(step(0.,blade.z),0.);
 if(leaf.z>0.)leafPaint.y=sunlight*max(0.,dot(normalize(n),normalize(sunDirection)));
 flashes=vec2(0.);
 if(leaf.z>0. && blade.w>.15 && sunlight>0. && distance(eye,q)<25.){
   float angle=dot(normalize(eye-q),sunDirection);
   flashes.x=sunlight*glint(blade.w,windTime,angle);
   flashes.y=sunlight*glint(fract(blade.w+.37),windTime,angle);
 }
 // Negative leaf.z selects painted grass without a separate vertex buffer.
 if(grassWind>.5 && n.z<0.)leaf=vec4(n.x,-n.z-.1,-1.,sunlight);
 bool glow=length(n)>2.;float light=ambient+diffuse*max(dot(grassWind>.5?vec3(0.,1.,0.):normalize(n),normalize(sunDirection)),0.);float warm=pow(max(0.,1.-distance(p,lanternPosition)/5.),2.)*lanternStrength;warm+=pow(max(0.,1.-distance(p,oakPosition)/5.),2.)*oakStrength;color=glow?c:c*(light*lightColor+vec3(1.,.63,.25)*warm);dist=glow?0.:distance(p,eye);}`;
const fs=`precision mediump float;
varying vec4 leaf;
varying vec2 flashes,leafPaint;
vec3 dew(vec3 base,vec2 p,float flash){
 float r=length(p);
 float shade=1.-smoothstep(.75,1.22,length(p-vec2(.13,-.23)));
 base*=1.-.39*shade;
 vec3 water=base*.76+vec3(.035,.12,.15);
 water+=vec3(.22,.37,.38)*smoothstep(.42,.91,r)*max(0.,-p.y);
 water+=vec3(.27,.39,.45)*smoothstep(.0,.9,p.y);
 water+=vec3(.88,.96,1.)*(1.-smoothstep(.07,.34,length(p-vec2(-.3,.4))));
 vec3 bead=mix(base,water,1.-smoothstep(.82,1.,r));
 if(flash>0. && r<2.6){
   vec2 offset=abs(p-vec2(-.3,.4));
   float rays=(1.-smoothstep(0.,.21,min(offset.x,offset.y)))*(1.-smoothstep(.2,2.1,length(offset)));
   float halo=1.-smoothstep(.1,1.32,length(offset));
   bead+=vec3(1.,.98,.8)*flash*(rays+.76*halo);
 }
 return bead;
}
// Grass shares the leaf coordinates during the groundcover pass.
// The side coordinate narrows with the silhouette, tapering the strokes.
vec3 grassSurface(vec3 base,float distanceToEye){
 float across=leaf.x,h=leaf.y,sun=leaf.w;
 float ridge=across+.08*(1.-h);
 float fold=smoothstep(-.06,.08,ridge);
 vec3 root=base*vec3(.43,.58,.82);
 vec3 middle=base*vec3(.97,1.04,.98);
 vec3 tip=base*vec3(1.11,1.12,.93)+sun*vec3(.135,.095,.023);
 vec3 paint=mix(root,middle,smoothstep(.03,.61,h));
 paint=mix(paint,tip,smoothstep(.49,1.,h));
 paint*=mix(.85,1.10,fold);
 float detail=1.-smoothstep(4.,14.,distanceToEye);
 if(detail>0.){
   float brush=1.-smoothstep(.015,.14,abs(ridge-.24*(1.-h)));
   float stroke=1.-smoothstep(.012,.065,abs(ridge+.45*(1.-h)));
   float rim=smoothstep(.76,.97,across/max(.06,1.-h));
   paint+=detail*smoothstep(.12,.56,h)*(.26*brush+.13*stroke+.26*rim)
          *(base+sun*vec3(.19,.13,.025));
 }
 return paint;
}
vec3 leafSurface(vec3 base){
 float w=leaf.z,seed=leaf.w;
 vec2 p=leaf.xy;
 float v=abs(p.y)/w;
 float taper=clamp(.65-p.x,.1,1.);
 float rib=1.-smoothstep(.007,.028,abs(p.y)/taper);
 float branch=abs(fract((p.x-.22*v-.06*v*v)*5.+.5)-.5);
 float veins=(1.-smoothstep(.01,.09,branch))*(1.-smoothstep(.42,.93,v));
 // Layer a cool wash, warm translucent facets and strokes along the veins.
 float edge=leafPaint.x,lit=leafPaint.y;
 float tip=smoothstep(-.55,.61,p.x);
 float fold=smoothstep(-.07,.07,p.y/w);
 float stroke=fract((p.x-.22*v-.06*v*v)*5.+.5)-.5;
 float lift=smoothstep(.02,.17,stroke)*(1.-smoothstep(.17,.48,stroke));
 float tooth=sin(stroke*23.+seed*21.+3.*v)*sin(p.x*19.+v*7.);
 float wash=.24*tip+.24*fold+.32*lit+.25*(1.-edge);
 wash+=.12*lift+.04*tooth-.11*smoothstep(.65,.94,edge);
 vec3 shadow=base*vec3(.48,.69,.94)+vec3(.01,.025,.05)*length(base);
 vec3 light=base*vec3(1.22,1.14,.91)+vec3(.13,.08,.008)*length(base);
 vec3 surface=mix(shadow,light,smoothstep(.04,.94,wash));
 // A darker border and fine broken rim follow the actual folded outline.
 surface*=1.-.19*smoothstep(.79,.96,edge);
 float rim=smoothstep(.94,.99,edge)*(.32+.68*lit)*(.67+.33*tooth);
 surface+=vec3(.82,.71,.29)*length(base)*rim*.59;
 surface+=vec3(.65,.75,.32)*(.35*rib+.19*veins)*length(base);
 float side=seed<.5?-1.:1.;
 float radius=min(.072,w*.29);
 vec2 center=vec2(.38*(fract(seed*7.)-.5),side*w*.32);
 if(seed>.15)surface=dew(surface,(p-center)/radius,flashes.x);
 if(seed>.54)surface=dew(surface,(p+center*1.3)/(radius*.62),flashes.y);
 return surface;
}
uniform vec3 sky;uniform vec2 fogRange;uniform float opacity;varying vec3 color,woodPosition;varying float dist,cutaway,woodGrain,grassGrain;float hash(vec2 q){vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float soil(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}void main(){if(cutaway>.65)discard;float surface=1.;if(grassGrain>.5)surface+=.18*(soil(woodPosition.xz*3.)-.5)+.06*(soil(woodPosition.xz*12.)-.5);vec3 base=color*surface*(1.-woodGrain*.12+woodGrain*.12*sin(woodPosition.x*35.+woodPosition.z*27.+sin(woodPosition.y*1.8)*.9));
 if(leaf.z<0.)base=grassSurface(base,dist);
 else if(leaf.z>0. && dist<24.)base=mix(base,leafSurface(base),1.-smoothstep(10.,24.,dist));
 gl_FragColor=vec4(mix(base,sky,smoothstep(fogRange.x,fogRange.y,dist)*.8),opacity);}`;

function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();try{gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){fail('Renderer error: '+e.message);return;}
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.67,.82,.82,1);
const loc={};for(const k of ['p','n','c','blade'])loc[k]=gl.getAttribLocation(program,k);for(const k of ['vp','eye','lightColor','sunDirection','ambient','diffuse','sky','fogRange','opacity','lanternPosition','lanternStrength','foliageWind','windTime','sunlight','focus','oakPosition','oakStrength','groundDetail','grassWind'])loc[k]=gl.getUniformLocation(program,k);
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let geometry=[],transform=null;
function point(v){if(!transform)return v;const [x,y,z,a]=transform,c=Math.cos(a),s=Math.sin(a);return [x+v[0]*c+v[2]*s,y+v[1],z-v[0]*s+v[2]*c];}
function tri(a,b,c,color){a=point(a);b=point(b);c=point(c);const n=norm(cross(sub(b,a),sub(c,a))),co=rgb(color);for(const p of [a,b,c])geometry.push(...p,...n,...co);}
function box(x,y,z,w,h,d,col){const v=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y+h,z-d/2],[x-w/2,y+h,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y+h,z+d/2],[x-w/2,y+h,z+d/2]];for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]){tri(v[f[0]],v[f[1]],v[f[2]],col);tri(v[f[0]],v[f[2]],v[f[3]],col);}}
function cone(x,y,z,r,h,col,segments=9,top=0){for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2,p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],u=[x+Math.cos(a)*top,y+h,z+Math.sin(a)*top],v=[x+Math.cos(b)*top,y+h,z+Math.sin(b)*top];tri(p,u,q,col);if(top)tri(q,u,v,col);tri([x,y+h,z],v,u,col);}}
function ellipsoid(x,y,z,rx,ry,rz,col,seg=9,rings=5){const pt=(i,j)=>{const a=i/seg*Math.PI*2,b=j/rings*Math.PI;return [x+rx*Math.sin(b)*Math.cos(a),y+ry*Math.cos(b),z+rz*Math.sin(b)*Math.sin(a)];};for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){tri(pt(i,j),pt(i+1,j),pt(i,j+1),col);tri(pt(i+1,j),pt(i+1,j+1),pt(i,j+1),col);}}
function disk(x,y,z,r,col,n=48){for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;tri([x,y,z],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],col);}}
const denBlooms=new MythicMesh.Mesh();
for(let i=0;i<16;i++){
 const a=i/16*6.283;
 FlowerPaint.petal(denBlooms,-8+Math.cos(a)*3.5,.65,23+Math.sin(a)*3.5,.3,.2,.3,['peach','gold','mauve'][i%3],a);
}
const obstacles=[],pier=new DockPier(),nightlight=new NightlightBoat(),ambience=new CottageAmbience(),runes=new RunestoneGarden(),foliage=new WoodlandFoliage(),terrain=new WoodlandTerrain(runes.stones);
function tree(x,z,size=1){foliage.tree(x,z,size);obstacles.push({x,z,r:foliage.trees.at(-1).radius*1.18+.08});}
function hut(x,z,color){cone(x,0,z,2.7,3,'#f2d7a0',10,2.7);cone(x,3,z,3.4,2.6,color,10);box(x,0,z+2.64,1.25,2.05,.13,'#6f7957');box(x,1,z+2.75,.3,.15,.12,'#eec37b');for(const a of [-1,1])box(x+a*1.9,1.35,z+1.97,.65,.65,.12,'#91b5ad');obstacles.push({x,z,r:2.8});}
let seed=81237;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
cone(0,-.35,0,43,.35,'#e9d9aa',80,42);
for(let i=-29;i<30;i+=1.6){disk(i,.025,Math.sin(i*.08)*2,2.2,'#d7cd9e',12);disk(0,.03,i,1.8,'#d7cd9e',12);}
disk(0,.04,0,6,'#e1d6af',32);disk(-20,.02,-12,7,'#698555',30);disk(20,.02,-17,8,'#718b53',30);disk(P.x,.045,P.z,P.radius+.65,'#728d61',24);disk(P.x,.05,P.z,P.radius,'#72b5be',24);
append(pier.mesh);obstacles.push(...pier.colliders);append(ambience.staticMesh());append(runes.staticMesh());for(const s of runes.stones)obstacles.push({kind:'runestone',x:s.x,z:s.z,r:1.12,maxY:2.7});obstacles.push({shape:'box',kind:'cottage',x:-8,z:15.55,halfWidth:3.22,halfDepth:2.62,maxY:3.12});hut(8,-8,'#c19575');box(-8,.03,19,3,.15,1.7,'#a89264');
disk(-8,.04,23,5,'#d6ca9f',24);disk(-8,.06,23,2.8,'#c68977',24);disk(-8,.075,23,2.4,'#ecc298',24);box(-11,.05,24,1.4,.6,2,'#ae8669');box(-11,.65,24,1.3,.18,1.9,'#e5c7a1');box(-5,.05,22,1.5,.8,1.5,'#a98662');cone(-5,.86,22,.6,.7,'#95ac72',9,.4);
foliage.giantOak(-27,14);obstacles.push({x:-27,z:14,r:2.9});
for(let i=0;i<850&&foliage.trees.length<90;i++){const x=(rand()-.5)*78,z=(rand()-.5)*78;if(runes.stones.some(s=>Math.hypot(s.x-x,s.z-z)<2.5)||((x+8)/8.8)**2+((z-10.3)/8.7)**2<1||Math.hypot(x,z)>37||Math.abs(x)<4||Math.abs(z-Math.sin(x*.08)*2)<4||Math.hypot(x+8,z-26)<14||Math.hypot(x-P.x,z-P.z)<11||Math.hypot(x-20,z+17)<5||M.landmarkPoints.some(p=>Math.hypot(p[0]-x,p[1]-z)<2))continue;if(foliage.trees.some(t=>Math.hypot(t.x-x,t.z-z)<(t.size>=3?10:3.1)))continue;tree(x,z,.85+rand()*.4);}
for(let i=0;i<45;i++){const a=rand()*6.283,r=33+rand()*7;const x=Math.cos(a)*r,z=Math.sin(a)*r,rx=.5+rand()*.9,ry=.5+rand()*.6;if(Math.abs(x)<2.6&&z<-28)continue;ellipsoid(x,.3,z,rx,ry,.6,'#a3ada0',7,4);obstacles.push({kind:'rock',x,z,r:Math.max(rx,.6),maxY:terrain.height(x,z)+.3+ry});}
for(let i=0;i<170;i++){const x=(rand()-.5)*72,z=(rand()-.5)*72;if(Math.hypot(x,z)>35||Math.abs(x)<3||Math.abs(z)<3||Math.hypot(x-P.x,z-P.z)<5)continue;cone(x,.03,z,.07,.33,'#7f9b62',4);ellipsoid(x,.37,z,.17,.12,.17,['#efcb86','#e4a496','#dcd6bb'][i%3],5,3);}
for(let i=0;i<7;i++){const a=i/7*6.283;const x=20+Math.cos(a)*3,z=-17+Math.sin(a)*3;ellipsoid(x,.6,z,.6,.8,.6,'#b0b7a0',7,4);obstacles.push({kind:'rock',x,z,r:.6,maxY:1.4});}cone(20,0,-17,1.1,.7,'#a6b693',8,.9);cone(20,.7,-17,.7,1.5,'#afc785',6,.12);
for(const p of [[-63,-55,12],[60,-60,16],[-70,12,10],[70,30,12]])cone(p[0],-.3,p[1],p[2],5,'#aac4b0',12,3);
for(let i=0;i<520;i++){const x=(rand()-.5)*72,z=(rand()-.5)*72;if(Math.hypot(x,z)>36||Math.abs(x)<2.8||Math.abs(z-Math.sin(x*.08)*2)<3||Math.hypot(x-P.x,z-P.z)<P.radius+.8||Math.hypot(x+8,z-18)<10||runes.stones.some(r=>Math.hypot(x-r.x,z-r.z)<2)||Math.hypot(x-8,z+8)<4||Math.hypot(x-26,z-14)<2.5||Math.hypot(x+27,z-14)<4.5)continue;foliage.shrub(x,z);if(foliage.shrubs%3===0)foliage.flowerPatch(x,z,foliage.shrubs%2?'lavender':'whiteTulips');}
for(const [x,z] of [[-4,6],[4,7],[-4,-5],[4,-6],[6,4],[9,4]])foliage.flowerPatch(x,z,x<0?'lavender':'whiteTulips');
for(let i=0;i<24;i++){const a=Math.PI*.16+i/24*Math.PI*1.7,x=-8+Math.cos(a)*(3.8+(i%3)*.45),z=10.3+Math.sin(a)*3.8;if(z>13||Math.abs(x+8)<1&&z<8)continue;const y=terrain.cottageHeight(x,z),m=new MythicMesh.Mesh();m.link([x,y,z],[x,y+.7,z],.035,'#648050',.02);for(let j=0;j<5;j++){const b=j*2.399;m.ellipsoid(x+Math.cos(b)*.32,y+.42+(j%2)*.14,z+Math.sin(b)*.32,.48,.38,.42,['#557c4c','#6b8b53','#829b5b'][j%3],false,9,5);}append(m.data);obstacles.push({kind:'bush',x,z,r:.55,maxY:y+1});}
for(const c of foliage.colliders)obstacles.push({...c,maxY:terrain.sample((c.ax+c.bx)/2,(c.az+c.bz)/2)+c.top});
for(const o of [{shape:'box',kind:'chimney',x:-6.5,z:14.6,halfWidth:.5,halfDepth:.5,minY:3.1,maxY:5.35},{kind:'lantern',x:-5.4,z:18.8,r:.28,minY:1.85,maxY:2.5},{kind:'rug',x:-8,z:23,r:2.8,maxY:.08},{shape:'box',kind:'planter',x:-10,z:18.28,halfWidth:.75,halfDepth:.2,minY:.65,maxY:1.2},{shape:'box',kind:'planter',x:-6,z:18.28,halfWidth:.75,halfDepth:.2,minY:.65,maxY:1.2},{shape:'box',kind:'bench',x:-11,z:24,halfWidth:.7,halfDepth:1,maxY:.83},{shape:'box',kind:'table',x:-5,z:22,halfWidth:.75,halfDepth:.75,maxY:1.55},{kind:'shrine',x:20,z:-17,r:1.1,maxY:2.2},{shape:'box',kind:'step',x:-8,z:19,halfWidth:1.5,halfDepth:.85,maxY:.2}])obstacles.push(o);
const groundcover=new MeadowGroundcover(terrain,runes.stones);const drawGrassDew=createGrassDew(gl,shader,groundcover.dewTips);obstacles.push(...groundcover.colliders);for(const c of groundcover.chunks){for(const key of ['mesh','lod']){c[key+'Buffer']=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c[key+'Buffer']);gl.bufferData(gl.ARRAY_BUFFER,c[key],gl.STATIC_DRAW);c[key+'Count']=c[key].length/9;c[key]=null;}}
const groundData=terrain.mesh(),groundBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,groundBuffer);gl.bufferData(gl.ARRAY_BUFFER,groundData,gl.STATIC_DRAW);
const forestData=terrain.warp(foliage.staticMesh()),forestBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,forestBuffer);gl.bufferData(gl.ARRAY_BUFFER,forestData,gl.STATIC_DRAW);
const staticData=terrain.warp(geometry),staticBuffer=gl.createBuffer(),dynamicBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,staticData,gl.STATIC_DRAW);
const staticBlades=gl.createBuffer(),fallingBlades=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,staticBlades);
gl.bufferData(gl.ARRAY_BUFFER,foliage.staticBlades(),gl.STATIC_DRAW);
function drawBlades(buffer,count,details){
 bind(buffer);
 gl.bindBuffer(gl.ARRAY_BUFFER,details);
 gl.enableVertexAttribArray(loc.blade);
 gl.vertexAttribPointer(loc.blade,4,gl.BYTE,true,4,0);
 gl.drawArrays(gl.TRIANGLES,0,count);
 gl.disableVertexAttribArray(loc.blade);
}
function bind(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,offset] of [['p',0],['n',12],['c',24]]){gl.enableVertexAttribArray(loc[name]);gl.vertexAttribPointer(loc[name],3,gl.FLOAT,false,36,offset);}}
const drawSky=createNightSky(gl,shader);
let skyMesh=null,skyMeshAt=-1;const npcCache=new Map();
const npcs=[{x:2,z:0,name:'Pip · your island guide',kind:'bunny',color:'#c3b6a0'},{x:-20,z:-12,name:'Sage · grove keeper',kind:'owl',color:'#a68c74'},{x:26,z:14,name:'Bobo · pondside friend',kind:'axolotl',color:'#eed4df',bobo:true}];
for(const n of npcs)obstacles.push({kind:'npc',x:n.x,z:n.z,r:n.bobo?.95:.65,maxY:terrain.walkHeight(n.x,n.z)+2.2});
for(const o of obstacles){if(o.shape==='capsule'){o.minX=Math.min(o.ax,o.bx)-o.r;o.maxX=Math.max(o.ax,o.bx)+o.r;o.minZ=Math.min(o.az,o.bz)-o.r;o.maxZ=Math.max(o.az,o.bz)+o.r;}else{o.minX=o.x-(o.halfWidth||o.r);o.maxX=o.x+(o.halfWidth||o.r);o.minZ=o.z-(o.halfDepth||o.r);o.maxZ=o.z+(o.halfDepth||o.r);}}
const labels=npcs.map(n=>{const d=document.createElement('div');d.className='label';d.textContent=n.name;$('labels').appendChild(d);return {d,x:n.x,y:3,z:n.z};});
{const d=document.createElement('div');d.className='label boat-label';d.textContent='Nightlight Boat';$('labels').appendChild(d);labels.push({d,x:0,y:-.05,z:-55.8});}

function multiply(a,b){const c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)c[i*4+j]+=a[k*4+j]*b[i*4+k];return c;}
let vp,eye,cameraYaw=.45,cameraPitch=.49,zoom=15,keys=new Set(),drag=null,jumpY=0,jumpV=0,floorY=null,moving=false,modalOpen=false,lastTime=0,elapsed=0,lastSave=0,near=null,boatSeated=false,toastTime=0,sound=true,audio=null,characterEditor=null,creatorRequired=false,soulPosition=null,foxMotion={blend:0,run:0,phase:0};
try{sound=localStorage.getItem("wildwood-music-v1")!=="off";}catch(e){}
function musicLabel(){$("sound").innerHTML=WildwoodIcons.svg(sound?"sound":"muted")+"Sound: "+(sound?"on":"off");$("sound").setAttribute("aria-pressed",sound);}
function audioFailure(){sound=false;musicLabel();$("sound").textContent="Music unavailable";}
function startMusic(){if(!sound||document.hidden)return;try{audio=audio||new WoodlandScore(new(window.AudioContext||window.webkitAudioContext)());audio.start().catch(audioFailure);}catch(e){audioFailure();}}
function toggleMusic(){sound=!sound;musicLabel();try{localStorage.setItem("wildwood-music-v1",sound?"on":"off");}catch(e){}if(sound)startMusic();else if(audio)audio.pause().catch(audioFailure);}
musicLabel();
canvas.addEventListener("pointerdown",startMusic);
document.addEventListener("visibilitychange",()=>{if(!audio)return;if(document.hidden)audio.pause().catch(audioFailure);else if(sound)audio.resume().catch(audioFailure);});
addEventListener("pagehide",()=>{if(audio)audio.pause().catch(()=>{});});
function camera(){const anchor=boatSeated?nightlight.seatPosition(ocean.time):[state.x,floorY===null?terrain.walkHeight(state.x,state.z):floorY,state.z],ground=anchor[1],distance=boatSeated?Math.max(18,zoom):Math.max(minimumZoom(),zoom),close=Math.max(0,Math.min(1,(8-distance)/5)),height=(['pony','unicorn'].includes(state.animal)?1.85:['fox','wolf','deer'].includes(state.animal)?1.6:state.animal==='bunny'?1.2:state.animal==='bluetit'?.42:state.animal==='owl'?.8:1)*M.bodyScale(state),focus=1+(height-1)*close+(boatSeated?0:jumpY*close);
 // Stop lowering the orbit near the horizon, then tilt in place.
 const orbit=Math.max(.12,cameraPitch),sin=Math.sin(cameraYaw),cos=Math.cos(cameraYaw);
 const radius=Math.cos(orbit)*distance;
 eye=[anchor[0]+sin*radius,ground+focus+.1+Math.sin(orbit)*distance,anchor[2]+cos*radius];
 eye[1]=Math.max(eye[1],terrain.walkHeight(eye[0],eye[2])+.5);
 const inclination=Math.atan2(eye[1]-ground-focus,radius);
 const pitch=inclination-Math.max(0,.12-cameraPitch)*((inclination+Math.PI/2)/(.12+Math.PI/2));
 const z=[sin*Math.cos(pitch),Math.sin(pitch),cos*Math.cos(pitch)],x=[cos,0,-sin],y=cross(z,x);
 const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]),f=1/Math.tan(.75/2),n=.1,far=250,projection=new Float32Array([f/(canvas.width/canvas.height),0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]);vp=multiply(projection,view);gl.uniformMatrix4fv(loc.vp,false,vp);gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.focus,[anchor[0],ground+1.2,anchor[2]]);}
function project(x,y,z){const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return {x:(1+(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w)*innerWidth/2,y:(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w)*innerHeight/2,w};}
function resize(){const d=Math.min(devicePixelRatio||1,WildwoodPerformance.pixelRatioCap);canvas.width=Math.round(innerWidth*d);canvas.height=Math.round(innerHeight*d);gl.viewport(0,0,canvas.width,canvas.height);}addEventListener('resize',resize);resize();
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');toastTime=elapsed+3.5;}
function chime(){if(sound&&audio)audio.chime();}
function refresh(){const a=M.species.find(a=>a.id===state.animal),s=M.souls.find(s=>s.id===state.soul);$('animal-name').textContent=state.name||'Mythic explorer';$('portrait').innerHTML=WildwoodIcons.svg(a.id);$('portrait').setAttribute('aria-label',a.name);$('level').textContent=s?s.name+' soul · '+a.name:'Choose your soul';}

const islandMap=new AntiqueIslandMap($('map'),{trees:foliage.trees,hills:terrain.hills,stones:runes.stones});
let mapOpen=!matchMedia('(pointer:coarse),(max-width:700px)').matches;
function mapVisibility(){const panel=$('island-map-panel');panel.classList.toggle('is-open',mapOpen);panel.classList.toggle('is-closed',!mapOpen);$('map-toggle').setAttribute('aria-expanded',String(mapOpen));}
$('map-toggle').onclick=()=>{mapOpen=!mapOpen;mapVisibility();};mapVisibility();
function minimap(){const p=boatSeated?nightlight.seatPosition(ocean.time):null;islandMap.draw(p?{...state,x:p[0],z:p[2],yaw:.25}:state);}
function openModal(kicker,title,html){keys.clear();modalOpen=true;$('island-map-panel').classList.add('map-modal-hidden');const d=$('modal').querySelector('.dialog');d.classList.remove('creator-dialog','sky-dialog');$('close-modal').disabled=false;$('modal-kicker').textContent=kicker;$('modal-title').textContent=title;$('modal-content').innerHTML=html;$('modal').hidden=false;$('close-modal').focus();}
function closeModal(force=false){if(creatorRequired&&!state.soul&&force!==true)return;$("island-map-panel").classList.remove("map-modal-hidden");characterEditor?.dispose();characterEditor=null;creatorRequired=false;modalOpen=false;$('modal').hidden=true;$('modal').querySelector('.dialog').classList.remove('creator-dialog','sky-dialog');$('close-modal').disabled=false;keys.clear();save();canvas.focus();}$('close-modal').onclick=()=>closeModal();

document.addEventListener('keydown',e=>{if(!modalOpen||e.key!=='Tab')return;const items=[...$('modal').querySelectorAll('button,input')].filter(x=>!x.disabled),first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
function welcome(){openModal('AN ANIMAL JAM–INSPIRED SANDBOX','A world of your own.',`<p>Welcome to Wildwood, a little world for mythical animals. Create a plushy creature, choose a glowing soul, and explore at your own pace.</p><p>Every look and decoration is yours. Shape the time of day and weather, meet your neighbors, and make your garden bloom.</p><div class="key-row"><span>Move / look around</span><span>WASD / drag</span></div><div class="key-row"><span>Jump / interact</span><span>Space / E</span></div><div class="key-row"><span>Create / skies</span><span>C / T</span></div><button class="primary" id="begin">Create my character</button>`);$('begin').onclick=()=>{startMusic();closeModal(true);customize();};}

function help(){openModal('EXPLORER’S GUIDE','Follow your curiosity.',`<div class="key-row"><span>Move / run</span><span>WASD or arrows / Shift</span></div><div class="key-row"><span>Camera / zoom</span><span>Drag the world / scroll or pinch</span></div><div class="key-row"><span>Jump / interact</span><span>Space / E</span></div><div class="key-row"><span>Character / home / skies</span><span>C / H / T</span></div><div class="key-row"><span>Pause / mute music</span><span>Escape / M</span></div><p>Your island is a sandbox. Every creature, wing style, and decoration is free to use. The brown map square is your den; green squares mark the grove and shrine.</p><p>Character, soul, garden, and sky settings save automatically on this device.</p><button class="primary" id="continue">Back to the island</button>`);$('continue').onclick=()=>closeModal();}

function customize(){creatorRequired=!state.soul;openModal('THE MYTHIC CHARACTER ATELIER','Dream up your wild side.', '');$('modal').querySelector('.dialog').classList.add('creator-dialog');$('close-modal').disabled=creatorRequired;characterEditor=new CharacterCreator($('modal-content'),state,{required:creatorRequired,onSave:look=>{Object.assign(state,look);state.started=true;refresh();save();soulPosition=null;closeModal(true);toast('Your creature and '+M.souls.find(s=>s.id===state.soul).name+' soul are ready.');}});$('name-input').focus();}

function goHome(){boatSeated=false;cameraYaw=0;cameraPitch=.36;zoom=18;Object.assign(state,M.spawn);jumpY=jumpV=0;floorY=null;foxMotion={blend:0,run:0,phase:0};save();soulPosition=null;near='den';update(0);toast('Home sweet den. Press E to decorate freely.');}
function skies(){openModal('YOUR SKY, YOUR STORY','Set the mood.', '');$('modal').querySelector('.dialog').classList.add('sky-dialog');weather.mount($('modal-content'));$('sky-done').onclick=()=>closeModal();}
function interact(){if(near==="nightlight"){boatSeated=!boatSeated;jumpY=jumpV=0;keys.clear();if(window.WildwoodTouch)WildwoodTouch.x=WildwoodTouch.z=0;soulPosition=null;toast(boatSeated?"Resting in the crescent. Press E to return to the dock.":"Back on the dock.");update(0);return;}if(!near)return;if(near.kind==='runestone'){openModal('WORDS IN THE MOSS',near.title,`<div class="rune-sign" aria-hidden="true">ᚱ · ᛉ · ᚨ</div><p class="rune-poem" id="rune-poem"></p><button class="primary" id="rune-close">Back to the forest</button>`);$('rune-poem').textContent=near.poem;$('rune-close').onclick=()=>closeModal();return;}if(near==='den'){const planted=state.visited.includes('den');openModal('YOUR PERSONAL DEN','A little room to grow.',`<p>Make this garden your quiet corner of the island. Add a ring of flowers around your rug whenever you like.</p><button class="primary" id="plant">${planted?'Clear the flower garden':'Plant a flower garden'}</button><button class="primary secondary" id="den-back">Back to exploring</button>`);$('plant').onclick=()=>{if(state.visited.includes('den'))state.visited=state.visited.filter(x=>x!=='den');else state.visited.push('den');closeModal();toast(state.visited.includes('den')?'Your den is blooming!':'A fresh space for your next idea.');};$('den-back').onclick=()=>closeModal();return;}if(near.bobo){openModal('BOBO · YOUR PONDSIDE FRIEND','Hello, little ripple!',`<p>I’m Bobo! The pond makes tiny songs when you splash. I like to sit here, wiggle my fluffy gills, and listen.</p><p>You can stay beside me for a while. We don’t have to hurry anywhere.</p><button class="primary" id="bobo-done">Back to our pond</button><button class="primary secondary" id="bobo-skies">Choose a sky for our pond</button>`);$('bobo-done').onclick=()=>closeModal();$('bobo-skies').onclick=skies;return;}const title=near==='shrine'?'A little wonder.':near.name.startsWith('Sage')?'Hello, curious one.':'Welcome, little explorer!';const text=near==='shrine'?'The meadow’s shrine glows with quiet magic. Sit with your soul, watch the skies, and make this moment your own.':near.name.startsWith('Sage')?'Every creature belongs in this grove. Choose a snowy midnight, a soft sunrise, or a little rain. There is no hurry here.':'I’m Pip. This island is your sandbox! Create any creature with C, shape the skies with T, and return to your garden with H. Your glowing soul will stay close.';openModal(near==='shrine'?'SUNPETAL MEADOW':near.name,title,`<p>${text}</p><button class="primary" id="talk-done">Keep exploring</button><button class="primary secondary" id="talk-skies">Shape the skies</button>`);$('talk-done').onclick=()=>closeModal();$('talk-skies').onclick=skies;}

$('help').onclick=help;$('wardrobe').onclick=customize;$('home').onclick=goHome;$('pause').onclick=()=>{save();openModal('TAKE YOUR TIME','Island paused.',`<p>Your island will be here when you’re ready.</p><button class="primary" id="resume">Resume exploring</button>`);$('resume').onclick=closeModal;};$('sound').onclick=toggleMusic;$('world-settings').onclick=skies;
addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(modalOpen)closeModal();else $('pause').click();return;}if(modalOpen)return;startMusic();const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k===' '&&boatSeated){boatSeated=false;soulPosition=null;}else if(k===' '&&jumpY===0)jumpV=6;if(k==='e')interact();if(k==='c')customize();if(k==='h')goHome();if(k==='m')toggleMusic();if(k==='t')skies();});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();drag=null;save();});document.addEventListener('visibilitychange',()=>{keys.clear();lastTime=0;save();});addEventListener('pagehide',save);
// Shared distance limits keep wheel and two-finger zoom consistent.
const cameraPointers=new Map();let pinchDistance=0;
function minimumZoom(){return 2.8*Math.max(1,M.bodyScale(state));}
function setCameraZoom(value){zoom=Math.max(minimumZoom(),Math.min(27,value));}
const pointerDistance=()=>{const p=[...cameraPointers.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;};
canvas.addEventListener('pointerdown',e=>{if(modalOpen)return;cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(cameraPointers.size>=2){pinchDistance=pointerDistance();drag=null;}else drag={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(modalOpen||!cameraPointers.has(e.pointerId))return;cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(cameraPointers.size>=2){const next=pointerDistance();if(pinchDistance>0&&next>0)setCameraZoom(zoom*pinchDistance/next);pinchDistance=next;drag=null;return;}if(!drag)return;cameraYaw-=(e.clientX-drag.x)*.006;cameraPitch=Math.max(-Math.PI/2,Math.min(1.15,cameraPitch+(e.clientY-drag.y)*.004));drag={x:e.clientX,y:e.clientY};});
const releaseCameraPointer=e=>{cameraPointers.delete(e.pointerId);pinchDistance=0;drag=cameraPointers.size===1?{...[...cameraPointers.values()][0]}:null;};
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,releaseCameraPointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!modalOpen)setCameraZoom(zoom+e.deltaY*.015);},{passive:false});
function supportFloor(x,z,ceiling){let floor=terrain.walkHeight(x,z);for(const o of obstacles){if(o.maxY===undefined||o.kind==='npc'||o.maxY>ceiling+.28||o.maxY<=floor)continue;let inside=false;if(o.shape==='box')inside=Math.abs(x-o.x)<=o.halfWidth&&Math.abs(z-o.z)<=o.halfDepth;else if(o.shape==='capsule'){const dx=o.bx-o.ax,dz=o.bz-o.az,t=Math.max(0,Math.min(1,((x-o.ax)*dx+(z-o.az)*dz)/(dx*dx+dz*dz||1)));inside=Math.hypot(x-o.ax-t*dx,z-o.az-t*dz)<=o.r;}else inside=Math.hypot(x-o.x,z-o.z)<=o.r;if(inside)floor=o.maxY;}return floor;}
function update(dt){if(floorY===null)floorY=terrain.walkHeight(state.x,state.z);const oldFloor=floorY,oldFeet=oldFloor+jumpY;if(modalOpen){moving=false;return;}let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dz=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));dx+=window.WildwoodTouch?.x||0;dz+=window.WildwoodTouch?.z||0;moving=!!(dx||dz);if(moving&&boatSeated){boatSeated=false;soulPosition=null;}if(moving){const l=Math.hypot(dx,dz),speed=(keys.has('shift')?8:5)*dt*(water.contains(state.x,state.z)&&jumpY<water.depth?.65:1);dx/=l;dz/=l;const wx=(dx*Math.cos(cameraYaw)+dz*Math.sin(cameraYaw))*speed,wz=(-dx*Math.sin(cameraYaw)+dz*Math.cos(cameraYaw))*speed;state.yaw=Math.atan2(wx,wz);const contact={footY:oldFeet};M.move(state,wx,0,obstacles,contact);M.move(state,0,wz,obstacles,contact);}const nextFloor=supportFloor(state.x,state.z,oldFeet);if(jumpY===0&&jumpV===0&&nextFloor>=oldFloor-.3){floorY=nextFloor;}else{const feet=oldFeet+jumpV*dt-8*dt*dt;jumpV-=16*dt;floorY=nextFloor;jumpY=Math.max(0,feet-floorY);if(jumpY===0)jumpV=0;}near=null;for(const n of npcs)if(Math.hypot(state.x-n.x,state.z-n.z)<3)near=n;if(Math.hypot(state.x-20,state.z+17)<3)near='shrine';if(Math.hypot(state.x+8,state.z-23)<4)near='den';const stone=runes.nearest(state.x,state.z);if(stone)near={...stone,kind:'runestone'};if(boatSeated||(M.dock.contains(state.x,state.z)&&state.z<-49))near='nightlight';$('interaction').classList.toggle('boat-prompt',near==='nightlight');$('interaction').hidden=!near;if(near)$('interaction').querySelector('span').textContent=near==='nightlight'?(boatSeated?'Return to the dock':'Sit in the Nightlight Boat'):near==='shrine'?'Discover the shrine':near==='den'?'Decorate your den':near.kind==='runestone'?'Read '+near.title:'Talk to '+near.name.split(' ·')[0];let place='SUNLIT COMMONS',desc='A good day to wander.';if(state.x<-12&&state.z<0){place='FERNWOOD GROVE';desc='A little wisdom among the trees.';}else if(state.x>12&&state.z<-7){place='SUNPETAL MEADOW';desc='Follow the flowers. Find a little wonder.';}else if(state.z>16&&state.x<0){place='YOUR GARDEN DEN';desc='A place to call your own.';}if(M.dock.contains(state.x,state.z)){place='THE QUIET DOCK';desc='A little closer to the sea.';}$('place-name').textContent=place;$('place-description').textContent=desc;if(elapsed-lastSave>3){save();lastSave=elapsed;}}
function append(data){for(let i=0;i<data.length;i++)geometry.push(data[i]);}
const weather=new WeatherCycle(()=>state),water=new ShallowWater(),ocean=new IslandOcean(gl);
function draw(t){const env=weather.environment,ground=floorY===null?terrain.walkHeight(state.x,state.z):floorY;gl.clearColor(...env.sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);camera();drawSky(vp,eye,env,t);ocean.draw(vp,eye,env);gl.useProgram(program);gl.disableVertexAttribArray(loc.blade);gl.vertexAttrib4f(loc.blade,0,0,0,0);gl.uniform3fv(loc.sky,env.sky);gl.uniform2fv(loc.fogRange,env.fog);gl.uniform3fv(loc.lightColor,env.light);gl.uniform3fv(loc.sunDirection,env.sunDirection);gl.uniform1f(loc.ambient,env.ambient);gl.uniform1f(loc.diffuse,env.diffuse);gl.uniform1f(loc.opacity,1);gl.uniform3fv(loc.lanternPosition,ambience.lantern);gl.uniform1f(loc.lanternStrength,.12+(1-env.day)*.9);gl.uniform3fv(loc.oakPosition,[foliage.giant.x,1.1,foliage.giant.front+.3]);gl.uniform1f(loc.oakStrength,Math.max(0,1-env.day*1.7)*.75);gl.uniform1f(loc.foliageWind,0);gl.uniform1f(loc.grassWind,0);gl.uniform1f(loc.groundDetail,1);bind(groundBuffer);gl.drawArrays(gl.TRIANGLES,0,groundData.length/9);gl.uniform1f(loc.groundDetail,0);bind(staticBuffer);gl.drawArrays(gl.TRIANGLES,0,staticData.length/9);gl.uniform1f(loc.windTime,foliage.time);gl.uniform1f(loc.sunlight,dewSunlight(env));gl.uniform1f(loc.foliageWind,foliage.wind);drawBlades(forestBuffer,forestData.length/9,staticBlades);gl.uniform1f(loc.foliageWind,0);gl.uniform1f(loc.grassWind,1);
 const grassRange=WildwoodPerformance.mobile?21:28;
 for(const c of groundcover.chunks){const key=Math.hypot(state.x-c.x,state.z-c.z)<grassRange?'mesh':'lod';bind(c[key+'Buffer']);gl.drawArrays(gl.TRIANGLES,0,c[key+'Count']);}
 drawGrassDew(vp,eye,env,foliage.time,state,grassRange);
 gl.useProgram(program);
 gl.uniform1f(loc.grassWind,0);
 const falling=terrain.warp(foliage.fallingMesh());
 if(falling.length){
   gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);
   gl.bufferData(gl.ARRAY_BUFFER,falling,gl.DYNAMIC_DRAW);
   gl.bindBuffer(gl.ARRAY_BUFFER,fallingBlades);
   gl.bufferData(gl.ARRAY_BUFFER,foliage.fallingBlades,gl.DYNAMIC_DRAW);
   drawBlades(dynamicBuffer,falling.length/9,fallingBlades);
 }
 geometry=[];if(!boatSeated)disk(state.x,ground+.08,state.z,.85*state.size,'#394f32',20);if(!skyMesh||t-skyMeshAt>.08){skyMesh=weather.geometry([state.x,0,state.z]);skyMeshAt=t;}append(skyMesh);append(MythicMesh.creature(state,{position:boatSeated?nightlight.seatPosition(ocean.time):[state.x,ground+jumpY,state.z],yaw:boatSeated?.25:state.yaw,t,moving:boatSeated?false:moving,motion:boatSeated?{blend:0,run:0,phase:0}:foxMotion}));for(const n of npcs){if(Math.hypot(n.x-state.x,n.z-state.z)>28)continue;let cached=npcCache.get(n);if(!cached||t-cached.time>WildwoodPerformance.npcInterval){cached={time:t,mesh:n.bobo?BoboPlush.mesh({position:[n.x,0,n.z],yaw:-1.9,t}):MythicMesh.creature({...M.preset(n.kind),bodyColor:n.color,wings:'none'},{position:[n.x,0,n.z],yaw:.5,t})};npcCache.set(n,cached);}append(cached.mesh);}if(state.visited.includes('den')){append(denBlooms.data);for(let i=0;i<16;i++){const a=i/16*6.283,x=-8+Math.cos(a)*3.5,z=23+Math.sin(a)*3.5;cone(x,.1,z,.08,.5,'#749466',4);}}
const actor=boatSeated?nightlight.seatPosition(ocean.time):[state.x,ground+jumpY,state.z],target=[actor[0]+Math.cos(state.yaw)*1.25-Math.sin(state.yaw)*.7,actor[1]+1.6+Math.sin(t*2)*.12,actor[2]-Math.sin(state.yaw)*1.25-Math.cos(state.yaw)*.7];if(!soulPosition||Math.hypot(soulPosition[0]-target[0],soulPosition[2]-target[2])>15)soulPosition=[...target];else soulPosition=soulPosition.map((v,i)=>v+(target[i]-v)*.08);const orb=MythicMesh.soul(state.soul,soulPosition,t,eye);append(orb.solid);append(water.particles());const boat=nightlight.dynamic(ocean.time,env.day,eye),cottage=ambience.dynamic(t,env.day,eye),runeLight=runes.dynamic(env.day,eye),oakLight=foliage.doorLight(t,env.day,eye);append(boat.solid);append(oakLight.solid);append(cottage.solid);append(runeLight.solid);bind(dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,geometry.length/9);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(loc.opacity,.8);const waterMesh=water.surface(env,eye);gl.bufferData(gl.ARRAY_BUFFER,waterMesh,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,waterMesh.length/9);gl.uniform1f(loc.opacity,.3);const smoke=ambience.smoke(t,env.day);gl.bufferData(gl.ARRAY_BUFFER,smoke,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,smoke.length/9);gl.uniform1f(loc.opacity,1);gl.depthMask(true);gl.disable(gl.BLEND);if(orb.glow.length||boat.glow.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.bufferData(gl.ARRAY_BUFFER,orb.glow,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,orb.glow.length/9);gl.bufferData(gl.ARRAY_BUFFER,boat.glow,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,boat.glow.length/9);gl.bufferData(gl.ARRAY_BUFFER,cottage.glow,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,cottage.glow.length/9);gl.bufferData(gl.ARRAY_BUFFER,oakLight.glow,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,oakLight.glow.length/9);gl.bufferData(gl.ARRAY_BUFFER,runeLight.glow,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,runeLight.glow.length/9);gl.depthMask(true);gl.disable(gl.BLEND);}for(const l of labels){const p=project(l.x,l.y,l.z);l.d.style.display=p.w>0&&Math.hypot(state.x-l.x,state.z-l.z)<24?'block':'none';l.d.style.left=p.x+'px';l.d.style.top=p.y+'px';}minimap();}

function frame(time){const budget=1000/(modalOpen?Math.min(WildwoodPerformance.targetFps,12):WildwoodPerformance.targetFps);if(document.hidden||(lastTime&&time-lastTime<budget-1)){requestAnimationFrame(frame);return;}const drawStarted=performance.now();const wallDt=lastTime?Math.min((time-lastTime)/1000,.5):0;lastTime=time;elapsed+=wallDt;weather.update(wallDt,!modalOpen);ocean.update(wallDt,weather.current,!modalOpen);if(audio)audio.shoreline(state.x,state.z,weather.current);const beforeX=state.x,beforeZ=state.z;const steps=Math.max(1,Math.ceil(wallDt/.05)),step=wallDt/steps;for(let i=0;i<steps;i++){update(step);foliage.update(step,state,weather.current,!modalOpen);water.update(step,{x:state.x,z:state.z,jumpY,moving,yaw:state.yaw,size:state.size},!modalOpen);}foxMotion=MythicMesh.advanceFoxMotion(foxMotion,wallDt,!modalOpen&&Math.hypot(state.x-beforeX,state.z-beforeZ)>.0001,keys.has('shift'));draw(elapsed);const cost=performance.now()-drawStarted,perf=WildwoodPerformance;perf.frames++;perf.averageDrawMs=perf.averageDrawMs*.95+cost*.05;if(perf.mobile&&perf.frames%60===0&&perf.averageDrawMs>28&&perf.pixelRatioCap>.85){perf.pixelRatioCap=Math.max(.85,perf.pixelRatioCap-.1);resize();}if(elapsed>toastTime)$('toast').classList.remove('show');requestAnimationFrame(frame);}
WildwoodIcons.decorate();refresh();if(!saveAvailable)document.querySelector('.status').textContent='Offline · saving unavailable';if(!state.started)welcome();else if(!state.soul)customize();update(0);requestAnimationFrame(frame);document.body.dataset.ready='true';window.WildwoodDiagnostics=()=>({ready:true,performance:{...WildwoodPerformance,canvasWidth:canvas.width,canvasHeight:canvas.height,npcCache:npcCache.size},webgl:gl.getError(),camera:{zoom,minZoom:minimumZoom(),maxZoom:27,pointers:cameraPointers.size,pinchDistance,yaw:cameraYaw,pitch:cameraPitch,eye:eye?[...eye]:null},vertices:staticData.length/9,state:JSON.parse(JSON.stringify(state)),saveAvailable,creator:characterEditor?characterEditor.diagnostics():null,soulPosition,foxMotion:{...foxMotion},spawn:{...M.spawn},jump:{height:jumpY,velocity:jumpV,floor:floorY},runestones:runes.stones.length,foliage:foliage.diagnostics(),terrain:terrain.diagnostics(state.x,state.z),groundcover:groundcover.diagnostics(),collisions:{count:obstacles.length,kinds:[...new Set(obstacles.map(o=>o.kind||'tree or building'))],hillWalkable:true},npcs:npcs.map(n=>({name:n.name,x:n.x,z:n.z,kind:n.kind})),ambience:{night:Math.max(0,1-weather.environment.day*1.7),fireflies:weather.environment.day<.58?32:0,flowers:ambience.flowers.length,lantern:ambience.lantern},water:water.diagnostics(),ocean:ocean.diagnostics(),dock:pier.diagnostics(),boat:{...nightlight.diagnostics(weather.environment.day),seated:boatSeated,seatWorld:nightlight.seatPosition(ocean.time)},weather:weather.diagnostics(),music:{enabled:sound,...(audio?audio.diagnostics():{started:false,title:"Fernlight"})}});
})();


