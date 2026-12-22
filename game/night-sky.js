'use strict';
// Static directions keep the sky fixed as the player walks or zooms.
window.createNightSky=function(gl,shader){
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 attribute vec3 direction,tint;
 attribute float size;
 uniform mat4 vp;
 uniform vec3 eye;
 uniform float scale,time,visibility;
 varying vec3 light;
 void main(){
   vec3 d=normalize(direction);
   gl_Position=vp*vec4(eye+180.*d,1.);
   gl_PointSize=max(1.5,scale*size);
   float pulse=size<14.?0.86+0.14*sin(time*1.6+d.x*857.+d.z*259.):1.;
   light=tint*visibility*pulse*smoothstep(.03,.24,d.y);
 }`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 light;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float r=dot(p,p);
   float glow=max(0.,1.-r);
   gl_FragColor=vec4(light*glow*glow,1.);
 }`));
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const uniforms={},attributes=[];
 for(const name of ['vp','eye','scale','time','visibility'])uniforms[name]=gl.getUniformLocation(program,name);
 for(const [name,count,offset] of [['direction',3,0],['tint',3,12],['size',1,24]])
   attributes.push([gl.getAttribLocation(program,name),count,offset]);

 let seed=427;
 const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const points=[],palette=[[.5,.8,1],[1,.68,.32],[.98,.44,.72],[.48,1,.85],[.78,.57,1],[1,.96,.89]];
 function dot(dir,color,size,power){points.push(...dir,...color.map(c=>c*power),size);}
 function star(dir){
   const color=palette[Math.floor(random()*palette.length)],b=random()**4;
   dot(dir,color,2+4*b,.42+.98*b);
   if(b>.7)dot(dir,color,18+b*6,.13);
 }
 for(let i=0;i<3200;i++){
   const y=random(),a=random()*Math.PI*2,r=Math.sqrt(1-y*y);
   star([r*Math.cos(a),y,r*Math.sin(a)]);
 }
 // A tilted spiral with a warm central bulge and violet dust along the arms.
 for(let i=0;i<4800;i++){
   const r=random(),a=(i%2)*Math.PI+5.8*r+(random()+random()-1)*.65;
   const x=.43*r*Math.cos(a),z=.22*r*Math.sin(a)+(random()+random()-1)*.048;
   const dir=[x-.09,1,z-.09],fade=1-r*r;
   if(i%4<2)dot(dir,palette[Math.floor(random()*palette.length)],1.6+random()*2,.59*fade);
   else dot(dir,r<.21?[1,.65,.38]:r<.6?[.58,.24,.93]:[.16,.5,1],14+random()*32,.033*fade);
 }
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
 const count=points.length/7;
 return function drawSky(vp,eye,env,time){
   const visibility=Math.max(0,1-env.day/.6)*(1-env.cover);
   if(!visibility)return;
   gl.useProgram(program);
   gl.uniformMatrix4fv(uniforms.vp,false,vp);
   gl.uniform3fv(uniforms.eye,eye);
   gl.uniform1f(uniforms.scale,gl.drawingBufferHeight/720);
   gl.uniform1f(uniforms.time,time);
   gl.uniform1f(uniforms.visibility,visibility);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(const [index,n,offset] of attributes){
     gl.enableVertexAttribArray(index);
     gl.vertexAttribPointer(index,n,gl.FLOAT,false,28,offset);
   }
   gl.depthMask(false);
   gl.enable(gl.BLEND);
   gl.blendFunc(gl.ONE,gl.ONE);
   gl.drawArrays(gl.POINTS,0,count);
   gl.disable(gl.BLEND);
   gl.depthMask(true);
   for(const [index] of attributes)gl.disableVertexAttribArray(index);
 };
};
