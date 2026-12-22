'use strict';
(() => {
class MeadowGroundcover{
 constructor(terrain,stones=[]){this.blades=0;this.dewTips=[];this.plants=0;this.mushrooms=0;this.weeds=0;this.bluebells=0;this.chunks=[];this.colliders=[];let seed=524891;const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},blocked=(x,z)=>Math.hypot(x,z)>38||Math.hypot(x,z)<5.9||Math.abs(x)<2.1||Math.abs(z-Math.sin(x*.08)*2)<2.6||Math.hypot(x-21,z-12)<4.9||(Math.hypot(x+8,z-18)<8&&z>12.8)||Math.hypot(x-8,z+8)<3.4||Math.hypot(x-20,z+17)<2||stones.some(s=>Math.hypot(x-s.x,z-s.z)<1.2)||(Math.abs(x+27)<1.2&&z>14&&z<21);
  for(let cx=-40;cx<40;cx+=8)for(let cz=-40;cz<40;cz+=8){const data=[],lod=[],plants=new MythicMesh.Mesh();
   // Grass uses normal.x for blade width, y for sway and negative z for height.
   // Other plants keep positive z so their original shading is preserved.
   const vertex=(out,p,col,side=0,height=null)=>out.push(p[0],p[1],p[2],side,p[3],height===null?.5:-.1-height,...col);
   for(let x=cx;x<cx+8;x+=.8)for(let z=cz;z<cz+8;z+=.8){if(blocked(x,z))continue;const count=WildwoodPerformance.mobile?28:44;for(let i=0;i<count;i++){const xx=x+(r()-.5)*.8,zz=z+(r()-.5)*.8;if(blocked(xx,zz))continue;const base=terrain.growthHeight(xx,zz)+.016,h=.24+r()*.27,w=.045+r()*.045,a=r()*6.283,dx=Math.cos(a)*w,dz=Math.sin(a)*w,bx=Math.cos(a+.5)*h*(.25+r()*.3),bz=Math.sin(a+.5)*h*.4,tone=r(),col=[.15+tone*.13,.315+tone*.12+r()*.035,.14+r()*.065],points=[[xx-dx,base,zz-dz,0],[xx+dx,base,zz+dz,0],[xx+bx+dx*.5,base+h*.58,zz+bz+dz*.5,h*.58],[xx+bx-dx*.5,base+h*.58,zz+bz-dz*.5,h*.58],[xx+bx*1.8,base+h,zz+bz*1.8,h]];for(const k of [0,1,2,0,2,3,3,2,4]){
       const height=points[k][3]/h;
       const side=(k===0||k===3?-1:1)*(1-height);
       vertex(data,points[k],col,side,height);if(i%4===0){const p=points[k];vertex(lod,[xx+(p[0]-xx)*1.7,base+(p[1]-base)*.85,zz+(p[2]-zz)*1.7,p[3]*.85],col,side,height);}}
     // Sample an existing tip per patch without changing the vegetation random sequence.
     if(i===0)this.dewTips.push(...points[4]);
     this.blades++;
    }
    if(r()<.14){this.plants++;this.weeds++;for(let j=0;j<7;j++){const a=j*.898,xx=x+.2,zz=z+.2,y=terrain.growthHeight(xx,zz)+.03,dx=Math.cos(a)*.29,dz=Math.sin(a)*.29,co=[.19+r()*.1,.34+r()*.09,.18];for(const k of [0,1,2,0,2,3]){const p=[[xx,y,zz,.03],[xx+dx-dz*.55,y+.14,zz+dz+dx*.55,.17],[xx+dx*1.9,y+.19,zz+dz*1.9,.22],[xx+dx+dz*.55,y+.14,zz+dz-dx*.55,.17]][k];vertex(data,p,co);vertex(lod,p,co);}}
    }
    if(r()<.035){this.mushrooms++;const xx=x+.3,zz=z+.3,y=terrain.growthHeight(xx,zz),h=.27+r()*.24,cap=['#a76544','#c27358','#b99162'][Math.floor(r()*3)];this.colliders.push({kind:'mushroom',x:xx,z:zz,r:.19,maxY:y+h+.105});plants.softLink([xx,y+.02,zz],[xx,y+h,zz],.045,'#eee2bc');plants.ellipsoid(xx,y+h,zz,.19,.105,.19,cap,false,8,5);plants.ellipsoid(xx,y+h-.04,zz,.17,.025,.17,'#d8c9a7',false,8,3);for(let j=0;j<5;j++){const a=j*2.399;plants.ellipsoid(xx+Math.cos(a)*.11,y+h+.082,zz+Math.sin(a)*.11,.025,.012,.025,'#f4e5c6',false,5,3);}}
    if(r()<.05){this.bluebells++;const xx=x+.4,zz=z+.1,y=terrain.growthHeight(xx,zz),h=.47+r()*.15;plants.link([xx,y,zz],[xx+.045,y+h,zz],.012,'#557f49',.008);for(let j=0;j<3;j++){const bx=xx+.11+j*.025,by=y+h-j*.12,bz=zz+j*.03;plants.link([xx+.04,by+.06,zz],[bx,by+.025,bz],.009,'#557f49',.005);for(let k=0;k<8;k++){const a=k*6.283/8,b=(k+1)*6.283/8,top=[bx,by+.04,bz],p=[bx+Math.cos(a)*.064,by-.065,bz+Math.sin(a)*.064],q=[bx+Math.cos(b)*.064,by-.065,bz+Math.sin(b)*.064];plants.triangle(top,p,q,k%2?'#697ed2':'#465eb5');plants.triangle([bx,by-.055,bz],q,p,'#34478c');}}}
   }
   // Keep solid plants in both detail levels; only distant grass is simplified.
   for(let i=0;i<plants.data.length;i+=9){const p=plants.data.slice(i,i+9);p[3]=0;p[4]=.18;p[5]=.5;data.push(...p);lod.push(...p);}if(data.length)this.chunks.push({x:cx+4,z:cz+4,mesh:new Float32Array(data),lod:new Float32Array(lod)});
  }
 }
 diagnostics(){return {dewDrops:this.dewTips.length/4,blades:this.blades,lowPlants:this.plants,mushrooms:this.mushrooms,weeds:this.weeds,bluebells:this.bluebells,height:[.24,.51],chunks:this.chunks.length,vertices:this.chunks.reduce((n,c)=>n+(c.meshCount||c.mesh.length/9),0)};}
}
window.MeadowGroundcover=MeadowGroundcover;
})();

// Both the blades and their dew use the same tip displacement.
const grassSway=`
vec2 sway(vec3 p,float height,float t){
 return height*vec2(.14*sin(t*1.6+p.x*.6+p.z*.4),.08*sin(t*.9+p.z*.8));
}`;

// Use the same sunlight and glint timing for grass and leaf droplets.
function dewSunlight(env){
 return env.day*env.sunDirection[1]*(1-env.cover)**2;
}
const dewGlint=`
float glint(float seed,float time,float angle){
 float phase=time*(1.1+seed)+seed*62.83+angle*4.;
 return smoothstep(.977,1.,sin(phase));
}`;

function createGrassDew(gl,shader,tips){
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,grassSway+dewGlint+`
 attribute vec4 tip;
 uniform mat4 vp;
 uniform vec3 eye,sun,detail;
 uniform float time,screenHeight,sunlight;
 varying float flash,fade;
 void main(){
   vec3 p=tip.xyz;
   vec2 chunk=floor(tip.xz/8.)*8.+4.;
   p.xz+=sway(p,tip.w,time);
   float d=distance(eye,p);
   gl_Position=vp*vec4(p,1.);
   gl_PointSize=1.;
   if(d>19. || distance(chunk,detail.xy)>=detail.z){gl_Position=vec4(2.,2.,2.,1.);return;}
   fade=1.-smoothstep(13.,19.,d);
   float seed=fract(dot(tip.xz,vec2(13.71,7.53)));
   flash=sunlight*glint(seed,time,dot(normalize(eye-p),sun));
   gl_PointSize=max(5.+8.*flash,screenHeight*(.14+seed*.07)/max(d,.4));
 }`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 uniform float day;
 varying float flash,fade;
 void main(){
   vec2 p=(gl_PointCoord-.5)*6.;
   float r=length(p);
   float bead=1.-smoothstep(.72,1.08,r);
   float reflection=1.-smoothstep(.08,.47,length(p+vec2(.29,.31)));
   vec3 water=mix(vec3(.11,.29,.26),vec3(.62,.92,.89),smoothstep(.1,.98,p.y));
   water+=vec3(.76,.87,.96)*reflection+vec3(.18,.28,.31)*smoothstep(.38,.93,-p.y);
   float rays=(1.-smoothstep(.0,.48,min(abs(p.x),abs(p.y))))*(1.-smoothstep(.2,3.,r));
   float sparkle=flash*(rays+1.-smoothstep(.1,1.65,r));
   vec3 tint=water*(.28+.72*day)+vec3(1.,.98,.8)*sparkle;
   gl_FragColor=vec4(tint,fade*min(1.,bead*.84+sparkle));
 }`));
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const u={},tip=gl.getAttribLocation(program,'tip'),buffer=gl.createBuffer(),count=tips.length/4;
 for(const name of ['vp','eye','sun','detail','time','screenHeight','day','sunlight'])u[name]=gl.getUniformLocation(program,name);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(tips),gl.STATIC_DRAW);
 return function drawGrassDew(vp,eye,env,time,state,range){
   gl.useProgram(program);
   gl.uniformMatrix4fv(u.vp,false,vp);
   gl.uniform3fv(u.eye,eye);
   gl.uniform3f(u.detail,state.x,state.z,range);
   gl.uniform3fv(u.sun,env.sunDirection);
   gl.uniform1f(u.time,time);
   gl.uniform1f(u.screenHeight,gl.drawingBufferHeight);
   gl.uniform1f(u.day,env.day);
   gl.uniform1f(u.sunlight,dewSunlight(env));
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.enableVertexAttribArray(tip);
   gl.vertexAttribPointer(tip,4,gl.FLOAT,false,16,0);
   gl.enable(gl.BLEND);
   gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.depthMask(false);
   gl.drawArrays(gl.POINTS,0,count);
   gl.depthMask(true);
   gl.disable(gl.BLEND);
   gl.disableVertexAttribArray(tip);
 };
}
