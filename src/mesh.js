// Triangle builder. Coordinates are metres, +Y points up, local forward is -Z.
class Mesh {
  constructor(){this.shadows=[];this.data=[];this.pose(0,0,0)}
  pose(x,y,z,a=0,scale=1){this.x=x;this.y=y;this.z=z;this.c=Math.cos(a);this.s=Math.sin(a);this.scale=scale;return this}
  point([x,y,z]){return [this.x+this.scale*(x*this.c-z*this.s),this.y+y*this.scale,this.z+this.scale*(x*this.s+z*this.c)]}
  tri(a,b,c,color,mat=0){
    if(this.tint){
      const tint=parseInt(this.tint.slice(1),16);
      color=(((color>>16&255)*(tint>>16&255)/255)<<16)|(((color>>8&255)*(tint>>8&255)/255)<<8)|((color&255)*(tint&255)/255)
    }
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
    let x=v*k-w*j,y=w*i-u*k,z=u*j-v*i,l=Math.hypot(x,y,z)||1;
    const nx=(x*this.c-z*this.s)/l,nz=(x*this.s+z*this.c)/l;
    for(const p of [a,b,c]){
      const [px,py,pz]=this.point(p);
      this.data.push(px,py,pz,nx,y/l,nz,(color>>16&255)/255,(color>>8&255)/255,(color&255)/255,mat)
    }
  }
  quad(a,b,c,d,col,mat){this.tri(a,b,c,col,mat);this.tri(a,c,d,col,mat)}
  box(x,y,z,w,h,d,col,mat){
    const a=x-w/2,b=x+w/2,i=y-h/2,j=y+h/2,k=z-d/2,l=z+d/2;
    const A=[a,i,k],B=[b,i,k],C=[b,j,k],D=[a,j,k],E=[a,i,l],F=[b,i,l],G=[b,j,l],H=[a,j,l];
    this.quad(E,F,G,H,col,mat);this.quad(B,A,D,C,col,mat);
    this.quad(A,E,H,D,col,mat);this.quad(F,B,C,G,col,mat);
    this.quad(H,G,C,D,col,mat);this.quad(A,B,F,E,col,mat)
  }
  rod(a,b,r,col,end=r,mat=0,sides=8){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=Math.hypot(x,y,z)||1,h=Math.hypot(x,z);
    const u=h?[z/h,0,-x/h]:[1,0,0],v=[y*u[2]/l,(z*u[0]-x*u[2])/l,-y*u[0]/l];
    const ring=(p,k,i)=>p.map((r,j)=>r+k*(Math.cos(i)*u[j]+Math.sin(i)*v[j]));
    let A=ring(a,r,0),B=ring(b,end,0);
    for(let i=1;i<=sides;i++){
      const t=i*Math.PI*2/sides,C=ring(a,r,t),D=ring(b,end,t);
      this.quad(A,C,D,B,col,mat);this.tri(a,C,A,col,mat);this.tri(b,B,D,col,mat);A=C;B=D
    }
  }
  wire(points,r,col,mat=0){
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,col,r,mat,5)
  }
  oval(x,y,z,rx,ry,rz,col,mat=0,n=9){
    const p=(a,b)=>[x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.sin(a)];
    for(let i=0;i<n;i++)for(let j=-2;j<2;j++){
      const a=i*6.283185/n,b=j*Math.PI/4,m=(i+1)*6.283185/n,t=b+Math.PI/4;
      this.quad(p(a,b),p(a,t),p(m,t),p(m,b),col,mat)
    }
  }
}
if(typeof module!=='undefined')module.exports=Mesh;
