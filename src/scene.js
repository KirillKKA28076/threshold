const Scene=(()=>{
  const {unit,zones,rng,dist}=World;
  function wall(m,x,z,w,d,h,col,id){
    m.shadows.push([x,z,w,d]);
    m.box(x,h*.5,z,w,h,d,col,1);
    m.box(x,.082,z,w+.048,.164,d+.048,id===0?0x684722:0x3e382c);
    m.box(x,.172,z,w+.064,.03,d+.064,id===0?0xaa8443:0x57534d);
    m.box(x,h-.04,z,w+.04,.08,d+.04,0x897f62)
  }
  function debris(m,random,x,z,count){
    for(let i=0;i<count;i++){
      const dx=x+random()*3,dz=z+random()*3;
      m.pose(dx,.005+random()*.007,dz,random()*6.28);
      if(random()<.36){
        m.box(0,0,0,.20,.005,.29,0xcbbb91);
        for(let l=0;l<4;l++)m.box(0,.004,.025*l,.144,.002,.009,0x776b4d)
      }else m.box(0,0,0,.015+random()*.11,.008,.01+random()*.07,0x48351b)
    }
    m.pose(0,0,0)
  }
  function chair(m){
    m.shadows.push([m.x,m.z,.34,.33]);
    for(let x of [-.21,.21])for(let z of [-.2,.2])m.rod([x,.46,z],[x*1.21,.02,z*1.27],.017,0x352e22);
    m.box(0,.47,0,.525,.078,.49,0x734423);
    for(let x of [-.21,.21])m.rod([x,.43,.20],[x,.96,.29],.018,0x302a1e);
    m.box(0,.861,.29,.52,.256,.052,0x80502b)
  }
  function cabinet(m){
    m.shadows.push([m.x,m.z,.58,.58]);
    const b=m.box.bind(m);
    b(0,.7,0,.60,1.4,.61,0x62563b,5);
    for(let i=0;i<4;i++){const y=.19+i*.34,z=i===2?.49:.32;
      b(0,y,z-.13,.56,.317,.32,0x786c4e,5);b(0,y,z+.038,.24,.046,.035,0x312c22);
      b(0,y+.078,z+.036,.17,.052,.025,0xb7aa86)}
  }
  function menu(){
    const m=new Mesh(),r=rng(404),gold=0xe6bf60;
    m.origin=-26;m.shadows.push([3.9,-6.42,.49,.35]);
    m.box(0,-.055,0,50,.11,52,0xa37c45,2);m.box(0,3.265,0,50,.13,52,0xe6d6ae,3);
    const walls=[[-3,1,.48,10],[4.8,3,.52,8],[6.1,-3,3.1,.52],[1.18,-2.62,.65,4.35],[-1.95,-5.7,6.8,.4],
      [3.2,-9.6,6,.45],[6.3,-8.6,.59,6],[-4,-13,15,.8],[9,0,1,25],[-1.3,3.1,.62,1.2]];
    for(let [x,z,w,d] of walls)wall(m,x,z,w,d,3.2,gold,0);
    for(let i=0;i<3;i++)debris(m,r,-.66+i*1.3,.2-i*1.28,13);
    m.pose(3.52,0,-.046,.92);cabinet(m);
    m.pose(3.79,0,1.22,2.38);chair(m);
    m.pose(.50,0,-1.23,-.33);chair(m);
    m.pose(1.05,0,-.36);m.box(.14,.41,0,.14,.245,.02,0xc3ac77);
    m.box(.14,.42,.012,.09,.045,.02,0x392c18);
    m.pose(4.34,0,-9.27,0,1.1);Art.portal(m);
    m.pose(3.92,.005,-6.42,Math.PI,1.15);Art.creature(m,0,1,1,false);
    m.pose(0,0,0);
    for(let i=0;i<3;i++)m.wire([[4.43,3.2,-1],[4.39,2.42,-.75],[4.31,2.19+i*.08,-.57],[4.12,2.09+i*.11,-.31],[3.97,2.24+i*.2,-.18],[3.81,3.2,.21+i*.09]],.014,0x302216);
    m.wire([[4,.04,.32],[3.85,.04,.73],[3.11,.04,1],[3,.04,1.37],[3.3,.04,2.14],[3.22,.04,2.7],[2.5,.04,3.1],[2.2,.04,3.9],[2.1,.04,6.4]],.013,0x221f17);
    return m
  }
  function level(n,seed){
    const m=new Mesh(),id=n.id,v=zones[id],r=rng(seed+id),h=id===9?10:id===5?9:id===1?4.7:3.2;
    m.box(22.4,-.08,22.4,48,.16,48,v.floor,2);
    if(id!==5&&id!==9)m.box(22.4,h+.09,22.4,48,.18,48,v.ceil,3);
    for(let j=0;j<15;j++)for(let i=0;i<15;i++){
      let x=i*unit,z=j*unit;
      m.pose(0,0,0);
      if(n.grid[j][i]){
        if(id===5){
          m.rod([x,0,z],[x+.23,8,z],.81,0x453526,.29,8);
          for(let l=0;l<4;l++){
            let a=r()*6.28;m.rod([x,1.44+l,z],[x+2*Math.sin(a),l+3.68,z+2*Math.cos(a)],.26,0x362b21,.028);
            m.oval(x+Math.sin(a),4.6+l,z+Math.cos(a),2.86,2,2.88,l%2?0x364b2b:0x223929,8,6)
          }
          m.oval(x,.28,z,1.65,.83,1.63,0x2a4027,8,6)
        }else if(id===8){
          m.oval(x,1.6,z,2.12,2.83,2.05,v.wall,8,7);
          m.rod([x+.9,0,z+.86],[x+1.57,1.58,z+1.66],.4,0x9667e2,.03,7,5)
        }else{
          if(!i||!j||i===14||j===14||World.dirs.some(([a,b])=>!n.grid[j+b][i+a])){
            wall(m,x,z,unit,unit,h,v.wall,id);
            if(id===9)for(let l=0;l<4;l++)for(let side of [-1,1]){
              const c=r()<.5?0x18202d:0xdfa658;
              m.box(x,2.9+l*1.91,z+side*1.62,1.1,1,.08,c,c===0x18202d?0:7);m.box(x+side*1.62,2.9+l*1.91,z,.08,1,1.1,c)
            }
            if(id===4)m.box(x,1.28,z,unit+.018,.2,unit+.018,0x66c5cb)
          }
        }
      }else{
        if(id===0&&r()<.21)debris(m,r,x-1.42,z-1.44,7);
        if(id===0&&i!==7&&j!==7&&r()<.17){m.pose(x+.91,0,z+.96,r()*3);r()<.5?cabinet(m):chair(m)}
        if(id===1&&r()<.52){
          for(let k=0;k<3;k++){
            m.box(x+1.04,k*.91+.46,z+1,.89,.88,.86,0x966641);
            m.box(x+1.04,k*.91+.46,z+1,.19,.89,.87,0x574622)
          }
        }
        if(id===2||id===3||id===6){
          for(let k=0;k<3;k++){
            const l=x-.8+k*.49;
            m.rod([l,2.79,z-1.6],[l,2.79,z+1.6],.15,k===0?0xb54a25:0x626562,.15,5);
            m.rod([l,2.79,z-.12],[l,2.79,z+.12],.19,0x3e3b2e,.19,5)
          }
          if(id===3)m.box(x,.027,z,.13,.033,3.2,0xedbd28,7)
        }
        if(id===5)for(let k=0;k<12;k++){
          let a=x+r()*3-1.5,b=z+r()*3-1.5;m.tri([a,0,b],[a+.16,0,b],[a+.19,.12+r()*.32,b+.06],0x78914b)
        }
        if(id===4&&r()<.25)for(let k=0;k<6;k++)m.oval(x+1+r()*.4,.11,z+r(),.11,.11,.11,[0xe24733,0x285e96,0xf5c153][k%3],5,6);
        if(id===8)m.rod([x,h,z],[x,h-r()*1.08,z],.4,0x725884,.002);
        if(id===10&&i%3===0&&j%3===0)m.box(x,1.56,z,.065,3.12,.065,0xffd49a,4)
      }
    }
    const theme=v.theme??[0,8,9,1,7,10,1,6,10,5,11][id],pool=Props.themes[theme];
    const decor=World.rng(seed+id*9181);
    for(let z=1;z<=13;z++)for(let x=1;x<=13;x++){
      if(n.grid[z][x]||decor()>(id>=11?.6:.18)||x===7||z===7)continue;
      const side=World.dirs.findIndex(([a,b])=>n.grid[z+b][x+a]);
      if(side<0)continue;
      const [a,b]=World.dirs[side],X=(x+a*.35)*unit,Z=(z+b*.35)*unit;
      m.pose(X,0,Z,side*Math.PI/2);
      Props.make(m,pool[Math.floor(decor()*pool.length)],Math.floor(decor()*8));
      m.shadows.push([X,Z,.72,.52])
    }
    for(const e of n.entities||[]){
      m.pose(e.x,e.y,e.z,e.angle,e.scale);m.tint=e.tint;
      Props.make(m,e.kind,e.variant);m.tint=null;
      m.shadows.push([e.x,e.z,e.scale*.65,e.scale*.5])
    }
    return m
  }
  function animated(s,p,t){
    const m=new Mesh(),n=s.nodes[p.zone];
    for(let a of n.portals){
      m.pose(a.x,0,a.z,a.dir<4?a.dir*Math.PI/2:0);Art.portal(m,a.fixed||a.to===10)
    }
    for(let a of n.items){
      if(dist(p,a)>19)continue;
      m.pose(a.x,0,a.z,['shard','core'].includes(a.type)?t:0,a.type==='core'?1.72:1);
      Art.item(m,a.type==='record'?'radio':a.type,t);
      if(a.type!=='radio')m.oval(0,.59+Math.sin(t*2+a.x)*.063,0,.031,.031,.031,0xffe6a3,4,4)
    }
    for(let a of n.mobs){
      if(a.gone>s.time||dist(a,p)>24)continue;
      m.pose(a.x,0,a.z,a.yaw);Art.creature(m,a.kind,a.stun>s.time?0:t,a.role,a.alert)
    }
    for(let a of Game.local(s,p)){
      m.pose(a.x,0,a.z,a.yaw);Art.human(m,a.role,t,!!a.speed)
    }
    if(s.anchor?.zone===n.id){m.pose(s.anchor.x,0,s.anchor.z);Art.item(m,'anchor')}
    if(n.bait?.until>s.time){m.pose(n.bait.x,0,n.bait.z);Art.item(m,'water')}
    for(let a of n.bases){m.pose(a.x,0,a.z);Art.shelter(m,a.level)}
    for(let o of [...Game.local(s,p),...n.mobs.filter(a=>a.gone<=s.time),...n.items.slice().sort((a,b)=>dist(p,a)-dist(p,b))]){
      m.shadows.push([o.x,o.z,o.type?(o.type==='radio'?.7:.45):.79,.87])
    }
    if(p.mind<32){
      m.pose(22.4,0,25.6);Art.portal(m);
      if(Math.sin(t*.8)>.35){m.pose(p.x+Math.sin(p.yaw+.4)*4,0,p.z-Math.cos(p.yaw+.4)*4,p.yaw+Math.PI);Art.creature(m,5,t)}
    }
    return m
  }
  return {menu,level,animated}
})();

if(typeof module!=='undefined')module.exports=Scene;
