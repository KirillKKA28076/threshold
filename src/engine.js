// Threshold renderer. Attribute stream: world position, normal, sRGB albedo, surface ID.
const vertexSource=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 albedo;
layout(location=3) in float surface;
uniform vec3 eye,right,up,forward;
uniform vec2 lens;
out vec3 P,N,C;
flat out int M;
void main(){
 P=point; N=normal; C=albedo; M=int(surface+.5);
 vec3 d=point-eye;
 float z=dot(d,forward);
 gl_Position=vec4(vec2(dot(d,right),dot(d,up))*lens,z*1.001-.075,z);
}`;
const fragmentSource=`#version 300 es
precision highp float;
in vec3 P,N,C;
flat in int M;
out vec4 outPixel;
uniform sampler2D grain;
uniform vec3 eye,forward,fog;
uniform vec2 res,lamp,beacon;
uniform float height,room,time,torch,flash,panic,zone;
float tex(vec2 p){return texture(grain,p/256.).r;}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float cloud(vec2 p){return .48*tex(p)+.31*tex(p*3.1)+.14*tex(p*11.)+.07*tex(p*32.);}
float peak(float k){return max(0.,1.-k);}
void main(){
 vec3 ray=P-eye;
 float len=length(ray);ray/=len;
 vec3 n=gl_FrontFacing?N:-N;
 vec2 uv=abs(n.y)>.65?P.xz:vec2(P.x+P.z,P.y);
 vec2 scr=gl_FragCoord.xy/res-.5;
 float grit=hash(gl_FragCoord.xy+floor(time*30.));
 float fine=tex(uv*180.);
 float stain=cloud(uv*1.45);
 float age=.76+.31*stain+.15*(fine-.5);
 vec3 base=C*age;
 float ao=1.,shine=0.;
 vec2 f=abs(mod(P.xz+lamp*.5,lamp)-lamp*.5);
 float ds=dot(f,f);
 float flicker=1.-.025*sin(94.*time)-.14*step(.978,sin(time*3.7))*step(.6,sin(time*60.));
 float glow=0.;
 if(M==1){
   float edge=min(P.y,height-P.y);
   ao=(.52+.48*smoothstep(0.,.56,edge));
   if(zone==0.){
     vec2 t=uv*vec2(23.,17.);
     float diamond=abs(cos(t.x)+.64*cos(t.y));
     float print=smoothstep(.22,.29,diamond)*smoothstep(.49,.39,diamond)+.45*step(.75,sin(2.*t.x)*cos(3.*t.y));
     base*=1.-print*.18-.12*step(.993,fract(uv.x*1.15));
     base*=.87+.22*tex(vec2(uv.x*31.,uv.y*1.6));
     base*=1.-.33*smoothstep(.55,.93,stain+peak(P.y*1.1)*tex(vec2(uv.x*4.,1.))*.3);
   }else if(zone==7.||zone==4.){
     vec2 g=fract(uv*3.7);base*=.74+.26*step(.04,min(g.x,g.y));shine=.25;
   }else{
     base*=.73+.43*cloud(uv*4.);base*=.8+.2*step(.012,fract(uv.x*.57));
   }
 }else if(M==2){
   base*=.68+.54*cloud(uv*3.)+.30*(fine-.5);
   if(zone==0.||zone==4.){
     base*=.84+.16*tex(uv*vec2(280.,58.));
     base*=1.-.31*smoothstep(.57,.76,cloud(uv*1.17));
     base*=.95+.05*step(.5,fract((floor(uv.x*1.1)+floor(uv.y*1.1))*.5));
   }else if(zone==7.){
     float w=cloud(uv*vec2(3.,16.)+time*.72);
     base+=vec3(.38,.66,.68)*pow(w,4.);shine=.8*w;
   }else shine=.25*stain;
 }else if(M==3){
   vec2 g=abs(fract(uv/.64+.5)-.5);
   float seam=max(g.x,g.y);
   base*=1.-.44*smoothstep(.471,.495,seam);
   base*=.88+.20*tex(uv*115.);
   if(zone!=8.){
     vec2 panel=abs(f)-vec2(.31,.625);
     float box=max(panel.x,panel.y);
     if(box<.03&&zone!=6.){
       if(box<-.014)glow=(1.68+.26*cos(f.x*41.))*flicker;
       else base=vec3(.19);
     }
     glow+=.56*exp(-max(0.,box)*4.5)*flicker;
   }
 }else if(M==5)shine=.45;
 else if(M==6){base*=.55+.45*step(.35,fract(P.y*33.-time*2.));}
 else if(M==7){base*=.85+.22*sin(P.y*45.+time*3.);}
 else if(M==8){base*=.65+.65*cloud(uv*7.);}
 float h=height-P.y;
 float pool=1./(1.+ds*.29);
 float directional=.7+.3*n.y-.08*n.x;
 float spread=(.16+.86*pool+.25*exp(-ds*.08))*directional;
 if(zone==5.||zone==9.)spread=.54+.25*n.y+.18*n.z;
 float cone=dot(ray,forward);
 float beam=torch*(smoothstep(.77,.994,cone)*.55+smoothstep(.948,.99,cone)*.8)*(.26+.74*abs(dot(n,ray)))/(1.+.037*len*len);
 float proximity=length(P.xz-beacon);
 float contact=exp(-proximity*1.27)*1.3;
 vec3 lighting=vec3(.068)+vec3(1.,.956,.83)*spread*room*flicker+vec3(1.,.93,.79)*beam+vec3(1.7,.32,.068)*contact;
 lighting+=vec3(.81,.89,1.)*flash;
 vec3 col=base*lighting*ao;
 col+=vec3(1.,.967,.8)*glow*room;
 col+=shine*pow(max(dot(reflect(ray,n),normalize(vec3(.4,.8,.42))),0.),12.)*room;
 if(M==4||M==6||M==7)col=C*(M==4?1.65:1.28)*(.95+.05*sin(time*13.));
 if(M==9)col=vec3(.012,.009,.006);
 float mist=1.-exp(-len*(zone==5.?.065:.032));
 col=mix(col,fog,mist*mist*1.4);
 col+=vec3(1.,.20,.02)*.26*contact;
 col*=1.13;
 col=col/(.81+col*.36);
 col*=max(.15,1.-dot(scr,scr)*(1.07+panic*.95));
 col+=vec3((grit-.5)*.045);
 outPixel=vec4(col,1.);
}`;
class Engine {
  constructor(canvas){
    const gl=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
    if(!gl)throw Error('Для запуска нужен WebGL 2. Включите аппаратное ускорение браузера.');
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader)
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    const loc={};this.u=(name,...v)=>{loc[name]??=gl.getUniformLocation(program,name);gl['uniform'+v.length+'f'](loc[name],...v)};
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    const rnd=World.rng(184);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rnd()*256));
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    this.static=gl.createBuffer();this.dynamic=gl.createBuffer()
  }
  draw(buffer,m){
    const gl=this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    if(m){
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),buffer===this.static?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
      buffer.count=m.data.length/10;
    }
    for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12)}
    gl.drawArrays(gl.TRIANGLES,0,buffer.count)
  }
  render(camera,env,staticMesh,dynamicMesh,t,quality=1){
    const gl=this.gl,c=gl.canvas,u=this.u,{x,y,z,yaw,pitch,fov}=camera;
    const scale=Math.min(devicePixelRatio,1600/innerWidth)*quality;
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h)}
    const sky=env.fog,rgb=[sky>>16&255,sky>>8&255,sky&255].map(a=>a/255);
    gl.clearColor(...rgb,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const a=Math.sin(yaw),b=Math.cos(yaw),d=Math.sin(pitch),e=Math.cos(pitch),f=1/Math.tan(fov*.5);
    this.project=(X,Y,Z)=>{
      let i=X-x,j=Y-y,k=Z-z,l=(i*a-k*b)*e+j*d;
      if(l<=.1)return null;
      return [innerWidth*.5+(i*b+k*a)*f*innerHeight*.5/l,innerHeight*.5*(1-(j*e-(i*a-k*b)*d)*f/l)]
    };
    u('eye',x,y,z);u('forward',a*e,d,-b*e);u('right',b,0,a);u('up',-a*d,e,b*d);u('lens',f*h/w,f);
    u('fog',...rgb);u('res',w,h);u('time',t);u('zone',env.id);u('height',env.h||3.2);
    u('room',env.light);u('lamp',3.84,5.12);u('torch',camera.torch||0);u('flash',camera.flash||0);u('panic',camera.panic||0);
    u('beacon',...(env.beacon||[-200,-200]));
    this.draw(this.static,staticMesh);this.draw(this.dynamic,dynamicMesh)
  }
}
