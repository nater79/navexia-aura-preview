(function(){
"use strict";
var D=document,W=window,root=D.documentElement;
var RM=W.matchMedia&&W.matchMedia("(prefers-reduced-motion: reduce)").matches;
var Q=new URLSearchParams(location.search);
var capture=false;
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function ease(x){x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
function lerp(a,b,k){return a+(b-a)*k}

/* ---------- WebGL fluid aura ---------- */
var cv=D.getElementById("aura"),gl=null,prog=null,U={};
var VS="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
var FS=[
"precision highp float;",
"uniform vec2 uRes;uniform float uTime,uFlare,uTemp,uScroll;uniform vec2 uMouse;",
"vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec2 m289(vec2 x){return x-floor(x*(1./289.))*289.;}",
"vec3 perm(vec3 x){return m289(((x*34.)+1.)*x);}",
"float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);",
"vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);",
"vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=m289(i);",
"vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));",
"vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;",
"vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;",
"m*=1.79284291400159-.85373472095314*(a0*a0+h*h);",
"vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}",
"float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*sn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return .5+.5*s;}",
"float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}",
"void main(){",
" vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;",
" float t=uTime*.11;",
" vec2 mo=(uMouse-.5)*.16;",
" vec2 q=vec2(fbm(p*.7+vec2(0.,t)),fbm(p*.7+vec2(5.2,-t)));",
" float f=fbm(p*.85+1.1*q+mo+vec2(t*.4,0.));",
" vec3 TEAL=vec3(.122,.949,.831),TEAL2=vec3(.055,.647,.718),MINT=vec3(.639,1.,.431),DEEP=vec3(.015,.12,.15);",
" vec3 col=vec3(.0196,.0275,.0353);",
" float aura=smoothstep(.5,.88,f);",
" col+=mix(DEEP,TEAL2,aura)*aura*(.16+.55*uFlare);",
" float sweep=uScroll*2.4;",
" float cy=.26*sin(p.x*1.25+t*1.5+sweep)+.10*sin(p.x*2.7-t*1.1+sweep*.5)+(q.x-.5)*.30+mo.y;",
" float d=p.y-cy+p.x*.48+.06;",
" float w=mix(.07,.5,uFlare);",
" float band=exp(-d*d/(w*w));",
" float halo=exp(-d*d/(9.*w*w));",
" float wob=(q.y-.5)*2.2+sn(vec2(p.x*1.3-t*2.,d*6.))*.35;",
" float fa=pow(.5+.5*sin(d*mix(190.,80.,uFlare)+wob*3.+t*5.),9.);",
" float fb=pow(.5+.5*sin(d*73.-wob*2.-t*3.),14.);",
" float vary=.55+.45*sn(vec2(d*28.,p.x*1.6-t*3.));",
" float strands=(fa*.8+fb*.9)*band*vary;",
" float rim=exp(-pow((abs(d)-w*.9)/(.01+.025*uFlare),2.))*(.5+.5*sn(vec2(p.x*2.-t*2.,1.)));",
" vec3 sc=mix(TEAL2,TEAL,smoothstep(-w,w*.5,d));",
" sc=mix(sc,MINT,clamp(fb*.5+uTemp*.22,0.,1.));",
" col+=halo*TEAL2*(.07+.25*uFlare);",
" col+=band*mix(TEAL2,TEAL,.4)*(.10+.35*uFlare);",
" col+=strands*sc*(1.2+1.5*uFlare);",
" col+=rim*MINT*(.28+.35*uFlare);",
" float cy2=-.40+.18*sin(p.x*1.05-t*1.3+2.+sweep*.7)+(q.y-.5)*.25;",
" float d2=p.y-cy2-p.x*.16;",
" float w2=mix(.035,.22,uFlare);",
" float b2=exp(-d2*d2/(w2*w2));",
" float f2=pow(.5+.5*sin(d2*150.+q.x*6.-t*3.),10.);",
" col+=b2*(TEAL2*.08+f2*mix(TEAL,MINT,.35)*.55)*(.5+uFlare);",
" float fl=uFlare*uFlare;",
" col+=fl*.30*mix(TEAL2,TEAL,f)*smoothstep(.25,.9,f);",
" col+=fl*.06*MINT*smoothstep(.7,1.,f);",
" float vig=smoothstep(1.45,.15,length(p*vec2(.78,1.)));",
" col*=mix(.5,1.,vig);",
" col=1.-exp(-col*1.25);",
" col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/180.;",
" gl_FragColor=vec4(col,1.);",
"}"].join("\n");

function initGL(){
 if(Q.has("nogl"))return false;
 try{gl=cv.getContext("webgl",{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:"low-power"})}catch(e){gl=null}
 if(!gl)return false;
 function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){return null}return o}
 var v=sh(gl.VERTEX_SHADER,VS),f=sh(gl.FRAGMENT_SHADER,FS);if(!v||!f)return false;
 prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return false;
 gl.useProgram(prog);
 var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 var a=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 ["uRes","uTime","uFlare","uTemp","uScroll","uMouse"].forEach(function(n){U[n]=gl.getUniformLocation(prog,n)});
 return true;
}
var hasGL=initGL();
if(!hasGL)root.classList.add("no-gl");
function size(){
 if(!hasGL)return;
 var s=Math.min(W.devicePixelRatio||1,1.5)*(W.innerWidth<700?.5:.6);
 if(capture)s=.75;
 var w=Math.max(2,Math.round(W.innerWidth*s)),h=Math.max(2,Math.round(W.innerHeight*s));
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
}
var S={time:20,flare:0,temp:0,scroll:0,mx:.5,my:.5};
function draw(){
 if(!hasGL)return;size();
 gl.uniform2f(U.uRes,cv.width,cv.height);gl.uniform1f(U.uTime,S.time);gl.uniform1f(U.uFlare,S.flare);
 gl.uniform1f(U.uTemp,S.temp);gl.uniform1f(U.uScroll,S.scroll);gl.uniform2f(U.uMouse,S.mx,S.my);
 gl.drawArrays(gl.TRIANGLES,0,3);
}

/* ---------- scroll-driven flare & temperature ---------- */
var secS=D.getElementById("services"),secD=D.getElementById("different"),secM=D.getElementById("mission");
function top(el){var y=0;while(el){y+=el.offsetTop;el=el.offsetParent}return y}
function flareAt(y){
 var vh=W.innerHeight,f=0;[top(secS),top(secD),top(secM)].forEach(function(b,i){var x=(b-y-.55*vh)/vh;f=Math.max(f,Math.exp(-x*x*9)*(i===2?.6:1))});return f;
}
function tempAt(y){return clamp(y/Math.max(1,top(secM)),0,1)}
function scrollNorm(y){return y/Math.max(1,root.scrollHeight-W.innerHeight)}

/* ---------- hero node graph ---------- */
var nodes=[].slice.call(D.querySelectorAll(".gnode")),ge=[].slice.call(D.querySelectorAll(".gedges path")),gf=[].slice.call(D.querySelectorAll(".gflows path")),trace=D.getElementById("trace");
var TR=[
 ["t+0","intake.receive","email · pdf · form","queued"],
 ["t+1","extract.classify","doc_type → fields","ok"],
 ["t+2","engine.route","rules → approval path","ok"],
 ["t+3","review.gate","human sign-off required","hold"],
 ["t+4","sync.commit","crm · erp · db","synced"]];
var act=-1,userAt=-1e9;
function setNode(i){
 if(i===act)return;act=i;
 nodes.forEach(function(n,k){n.classList.toggle("on",k===i);n.classList.toggle("path",k<i);n.setAttribute("aria-pressed",k===i?"true":"false")});
 ge.forEach(function(e,k){e.classList.toggle("on",k<i)});gf.forEach(function(e,k){e.classList.toggle("on",k<i)});
 var h="";for(var k=Math.max(0,i-3);k<=i;k++){var r=TR[k];h+='<li><span class="tm">['+r[0]+']</span> <span class="k">'+r[1]+'</span> '+r[2]+' <span class="'+(r[3]==="hold"?"k":"ok")+'">'+r[3]+'</span></li>'}
 trace.innerHTML=h;
}
nodes.forEach(function(n,k){
 n.addEventListener("mouseenter",function(){userAt=performance.now();setNode(k)});
 n.addEventListener("focus",function(){userAt=performance.now();setNode(k)});
 n.addEventListener("click",function(){userAt=performance.now();setNode(k)});
});
setNode(0);

/* ---------- approach stepper ---------- */
var steps=[].slice.call(D.querySelectorAll(".stp")),desc=D.getElementById("stpDesc"),logEl=D.getElementById("log"),meter=D.getElementById("meter");
var SD=["Every engagement starts with a written scope: the problem, the deliverables and what done looks like, agreed before the build begins.",
"AI is applied where it fits the work, with data handling, limits and fallback paths considered up front.",
"Deliverables pass through human review before they ship. People stay accountable for the output.",
"Success is defined in terms the organization can track, so the result can be checked against the starting point."];
var LG=[[0,"scope.define","problem · deliverables · done-criteria","ok"],[0,"scope.signoff","owner review","ok"],
[1,"ai.assess","fit · data handling · limits","ok"],[1,"ai.guardrail","fallback → human path","set"],
[2,"review.gate","human reviewer assigned","hold"],[2,"review.approve","edits applied · signed off","ok"],
[3,"outcome.measure","baseline vs. after","tracked"],[3,"outcome.report","shared with stakeholders","ok"]];
logEl.innerHTML=LG.map(function(l){return '<li data-s="'+l[0]+'"><span class="tm">[0'+(l[0]+1)+']</span><span><b>'+l[1]+'</b> '+l[2]+' <span class="ok">'+l[3]+'</span></span></li>'}).join("");
var logLis=[].slice.call(logEl.children),stp=-1,stepUserAt=-1e9;
function setStep(i){
 if(i===stp)return;stp=i;
 steps.forEach(function(b,k){b.setAttribute("aria-selected",k===i?"true":"false");b.tabIndex=k===i?0:-1});
 desc.textContent=SD[i];D.getElementById("stgName").textContent=["Defined Scope","Responsible AI","Human-Reviewed","Measurable Outcome"][i];D.getElementById("stgNum").textContent="stage 0"+(i+1)+" / 04";meter.style.width=((i+1)*25)+"%";
 logLis.forEach(function(li){li.classList.toggle("on",+li.dataset.s<=i)});
}
steps.forEach(function(b,k){b.addEventListener("click",function(){stepUserAt=performance.now();setStep(k)});
 b.addEventListener("keydown",function(e){var d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(d){e.preventDefault();var n=(stp+d+4)%4;stepUserAt=performance.now();setStep(n);steps[n].focus()}})});
setStep(0);

/* ---------- live loop ---------- */
var t0=performance.now(),lastY=W.scrollY,vel=0,tmx=.5,tmy=.5;
W.addEventListener("pointermove",function(e){tmx=e.clientX/W.innerWidth;tmy=1-e.clientY/W.innerHeight},{passive:true});
function frame(now){
 if(capture)return;
 var t=(now-t0)/1000,y=W.scrollY;
 vel=lerp(vel,Math.abs(y-lastY),.15);lastY=y;
 var target=Math.min(1,flareAt(y)+Math.min(.35,vel/W.innerHeight*6));
 S.flare=lerp(S.flare,target,.07);S.temp=lerp(S.temp,tempAt(y),.05);S.scroll=lerp(S.scroll,scrollNorm(y),.06);
 S.mx=lerp(S.mx,tmx,.03);S.my=lerp(S.my,tmy,.03);S.time=20+t;
 draw();
 if(now-userAt>7000)setNode(Math.floor(t/1.7)%5);
 if(now-stepUserAt>9000)setStep(Math.floor(t/3.2)%4);
 if(!D.hidden)requestAnimationFrame(frame);
}
D.addEventListener("visibilitychange",function(){if(!D.hidden&&!RM&&!capture)requestAnimationFrame(frame)});
if(RM){S.time=20;S.flare=0;draw();W.addEventListener("resize",draw)}
else requestAnimationFrame(frame);

/* ---------- deterministic capture hook ---------- */
function scriptY(t){
 var vh=W.innerHeight,max=root.scrollHeight-vh,sv=top(secS),df=top(secD),ms=top(secM);
 var grid=D.querySelector(".bento"),gEnd=top(grid)+grid.offsetHeight-vh+40;
 var y;
 if(t<3)y=lerp(0,40,ease(t/3));
 else if(t<5)y=lerp(40,sv+40,ease((t-3)/2));
 else if(t<7)y=lerp(sv+40,Math.max(sv+40,Math.min(gEnd,sv+40+vh*.9)),ease((t-5)/2));
 else if(t<8.5){var a=Math.max(sv+40,Math.min(gEnd,sv+40+vh*.9));y=lerp(a,df-30,ease((t-7)/1.5))}
 else y=lerp(df-30,ms-60,ease((t-8.5)/1.2));
 return clamp(y,0,max);
}
W.renderAt=function(t){
 t=clamp(+t||0,0,10);capture=true;root.classList.remove("smooth");root.classList.add("capture");
 var y=scriptY(t);W.scrollTo(0,y);
 S.time=20+t;S.flare=flareAt(y);S.temp=tempAt(y);S.scroll=scrollNorm(y);
 S.mx=.5+.12*Math.sin(t*.7);S.my=.5+.08*Math.cos(t*.5);
 draw();
 setNode(Math.floor(t/.7)%5);
 setStep(t<7?Math.floor(t/1.4)%4:Math.min(3,Math.floor((t-7)/.6)));
 D.getAnimations().forEach(function(a){try{if(a.animationName==="wordIn"){a.finish();return}a.pause();a.currentTime=t*1000}catch(e){}});
 return {y:y,flare:S.flare};
};
if(Q.has("t")){var go=function(){W.renderAt(parseFloat(Q.get("t")))};(D.fonts&&D.fonts.ready?D.fonts.ready:Promise.resolve()).then(function(){requestAnimationFrame(go)})}
else root.classList.add("smooth");
W.addEventListener("resize",function(){if(capture)draw()});
})();
