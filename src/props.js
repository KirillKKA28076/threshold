// Parametric prop library. The runtime and the glTF exporter use the same metre-scale models.
const Props=(()=>{
  const names=['terminal','till','desk','bench','chair','stool','wardBed','bunks','locker','files','server','switchboard','fridge','washer','dryer','vending','bookcase','stores','pharmacy','trolley','pallet','crate','case','toolbox','reel','drum','reservoir','generator','pump','radiator','fan','clock','lamp','floorlight','plant','fungus','bin','barrier','sign','hydrant','suitcase','tv','couch','table','bath','basin','aquarium','shrine'];
  const themes=[
    ['terminal','files','desk','clock','chair','lamp','plant','bin'],
    ['server','switchboard','reel','generator','fan','case','floorlight'],
    ['pharmacy','wardBed','trolley','basin','clock','radiator','stool'],
    ['washer','dryer','trolley','reservoir','pump','basin','bin'],
    ['bookcase','desk','lamp','files','clock','chair','plant'],
    ['vending','bench','suitcase','till','sign','barrier','bin'],
    ['bath','basin','radiator','pump','aquarium','locker','plant'],
    ['fridge','tv','couch','table','floorlight','bookcase','lamp'],
    ['reel','crate','pallet','stores','toolbox','case','drum'],
    ['reservoir','hydrant','pump','radiator','switchboard','fan','generator'],
    ['plant','fungus','aquarium','shrine','bench','lamp','bin'],
    ['bunks','toolbox','locker','trolley','case','barrier','till']
  ];
  const palette=[0x74776c,0x96432c,0x3e6172,0xa27d47,0x6a8260,0x564f5f,0x97795d,0xc0ad83];
  function make(m,type,v=0,t=0){
    const b=m.box.bind(m),r=m.rod.bind(m),o=m.oval.bind(m),w=m.wire.bind(m);
    const c=palette[v%8],f=0xe6dbbc,k=0x1e211f,steel=0x737973,wood=0x865635,teal=0x5cf3dc,red=0xfb4620;
    const rnd=World.rng(27+v*917+names.indexOf(type)),both=[-1,1],shift=Math.sin(t*Math.PI*2);
    const disk=(x,y,z,rad,col,d=.03,mat=5)=>r([x,y,z],[x,y,z+d],rad,col,rad,mat,16);
    const leg=(x,z,h,rad=.024)=>r([x,.01,z],[x,h,z],rad,steel,rad,5);
    function feet(x,z,h){for(const i of both)for(const j of both)leg(x*i,z*j,h)}
    function vents(x,y,z,n,width){for(let j=0;j<n;j++)b(x,y+j*.04,z,width,.018,.018,k)}
    function display(x,y,z,a,h){
      b(x,y,z,a,h,.073,k);b(x,y,z+.04,a*.89,h*.82,.02,0x18312f,5);
      for(let j=0;j<4;j++){let q=.2+rnd()*.46;b(x+a*(q-.7)/2,y+h*(.25-j*.15),z+.054,a*q,.009,.01,teal,7)}
    }
    function table(h=.76){feet(.58,.29,h);b(0,h,0,1.34,.08,.72,wood);b(0,h-.107,-.26,1.24,.15,.062,c)}
    switch(type){
      case 'desk':case 'terminal':case 'till':case 'table':
        table();
        if(type==='table')break;
        b(.39,.55,0,.42,.42,.59,c);for(let i=0;i<2;i++)b(.39,.48+i*.19,.316,.18,.023,.04,k);
        if(type==='desk'){for(let i=0;i<5;i++)b(.21+rnd()*.07,.81+.014*i,0,.24,.013,.32,f);break}
        if(type==='terminal'){
          b(-.15,1.08,-.13,.53,.49,.42,c);display(-.15,1.1,.089,.45,.36);b(-.15,.84,.225,.54,.06,.17,steel);
          for(let i=0;i<10;i++)for(let j=0;j<3;j++)b(-.36+i*.048,.88,.17+j*.044,.04,.019,.036,f);
          w([[.03,.86,.21],[.21,.85,.14],[.16,.83,-.27],[.11,1.08,-.36]],.01,k)
        }else{b(0,.92,0,.6,.23,.49,c);b(0,.91,.26,.4,.06,.08,k);
          leg(.19,-.18,1.32);display(.18,1.37,-.16,.32,.14);
          for(let i=0;i<6;i++)b(-.19+i*.076,1.06,0,.056,.046,.15,k)}
        break;
      case 'chair':case 'bench':case 'stool':case 'couch':{
        const size=type==='bench'||type==='couch'?1.68:.52;
        feet(size*.41,.19,.46);b(0,.46,0,size,.09,.55,c);
        if(type!=='stool'){
          for(let i of both)leg(i*size*.4,-.23,.87);
          b(0,.79,-.245,size,.32,.083,c)
        }
        if(type==='couch'){
          for(let i of both){b(i*.76,.49,0,.16,.51,.73,c);b(i*.33,.56,0,.65,.16,.61,wood);b(i*.33,.83,-.24,.65,.46,.165,c)}
          b(0,.275,0,1.52,.32,.64,c)
        }
        break}
      case 'wardBed':case 'bunks':case 'trolley':
        for(const i of both)for(const j of both){
          leg(i*.84,j*.35,type==='bunks'?1.76:1.04);disk(i*.84,.08,j*.35,.076,k)
        }
        for(const h of type==='bunks'?[.36,1.28]:type==='trolley'?[.22,.63,.94]:[.57]){
          b(0,h,0,1.74,.073,.74,steel,5);
          if(type!=='trolley'){b(0,h+.1,0,1.62,.16,.68,c);b(.58,h+.22,0,.37,.11,.56,f)}
          else b(0,h+.06,-.34,1.71,.095,.044,c)
        }break;
      case 'locker':case 'files':case 'server':case 'switchboard':case 'fridge':case 'vending':{
        const h=type==='files'?1.38:1.94;
        b(0,h/2,0,.84,h,.63,c,5);
        const count={files:4,server:11,fridge:2,locker:2,vending:1,switchboard:3}[type];
        for(let i=0;i<count;i++){
          const y=(i+.5)*h/count,z=.332+(type==='files'&&i===2?.06*(1+shift):0);
          b(0,y,z,.77,h/count-.022,.04,k);b(0,y,z+.024,.73,h/count-.046,.036,type==='server'?steel:c,5);
          if(type==='server'){vents(-.074,y-.039,z+.048,3,.48);disk(.27,y,z+.051,.019,i%3?teal:red,.009,4)}
          else if(type==='switchboard'){display(-.09,y,z+.053,.4,.26);disk(.25,y,z+.08,.06,red)}
          else if(type==='vending'){
            b(-.077,y,z+.055,.52,1.26,.04,k);
            for(let a=0;a<5;a++)for(let j=0;j<4;j++)b(-.27+.127*j,.48+a*.24,z+.08,.09,.17,.036,palette[(v+j+a)%8]);
            display(.283,1.23,z+.09,.15,.32);b(0,1.76,z+.06,.67,.085,.02,f,4)
          }else{
            b(type==='files'?0:.286,y,z+.07,.155,.04,.055,k);
            if(type==='locker')vents(0,y+.19,z+.055,4,.45)
          }
        }break}
      case 'washer':case 'dryer':{
        b(0,.5,0,.87,1,.75,c,5);b(0,.89,.383,.8,.165,.028,f);
        disk(-.27,.89,.404,.048,k);display(.12,.89,.405,.3,.11);
        disk(0,.446,.379,.337,steel);disk(0,.446,.41,.275,k);
        for(let i=0;i<3;i++){const a=i*2.094+t*6.283;r([0,.446,.45],[.22*Math.sin(a),.446+.22*Math.cos(a),.45],.024,type==='washer'?steel:wood)}
        break}
      case 'bookcase':case 'pharmacy':case 'stores':{
        const mat=type==='bookcase'?wood:c;
        b(0,1,-.196,1.16,2,.044,mat);
        for(let i of both)b(.56*i,1,0,.05,2,.44,mat);
        for(let j=0;j<5;j++){
          b(0,.04+j*.48,0,1.1,.05,.43,mat);
          if(j<4)for(let l=0;l<7;l++){
            if(rnd()<.14)continue;
            let h=.19+rnd()*.23;
            b(-.44+l*.147,.065+.48*j+h*.5,0,.132,h,.29,palette[Math.floor(rnd()*8)]);
            b(-.44+l*.147,.148+.48*j,.15,.083,.045,.009,f)
          }
        }break}
      case 'pallet':case 'crate':case 'toolbox':case 'case':case 'suitcase':{
        if(type==='pallet'){
          for(let i=-1;i<=1;i++)b(i*.41,.071,0,.13,.14,.82,wood);
          for(let j=0;j<6;j++)b(0,.177,j*.15-.375,1.11,.072,.126,c);break
        }
        const h=type==='crate'?.85:type==='suitcase'?.69:.36;
        b(0,h/2,0,.81,h,.48,c);b(0,h*.85,0,.836,.042,.509,k);
        for(const i of both)b(i*.257,h/2,0,.06,h+.012,.51,steel,5);
        w([[-.12,h,0],[-.12,h+.08,0],[.12,h+.08,0],[.12,h,0]],.023,k);break}
      case 'drum':case 'bin':case 'reservoir':case 'reel':{
        const h=type==='reservoir'?1.9:.82;
        r([0,0,0],[0,h,0],.366,c,.366,5,16);
        for(let i=0;i<4;i++){const y=.039+i*(h-.08)/3;r([0,y,0],[0,y+.043,0],.38,steel,.38,5,16)}
        if(type==='reel')for(let i=0;i<14;i++)r([0,.1+i*.047,0],[0,.14+i*.047,0],.40,k,.4,0,12);
        if(type==='bin')r([0,h,0],[0,h+.014,0],.323,k);
        break}
      case 'pump':case 'generator':case 'radiator':case 'hydrant':
        feet(.44,.19,.21);b(0,.21,0,1,.12,.51,k);
        for(let j=0;j<10;j++)b(j*.08-.36,.53,0,.062,.61,.41,c,5);
        for(let i of both)r([i*.41,.32,0],[i*.41,.91,0],.068,steel);
        if(type==='generator')display(.13,.5,.24,.48,.21);
        if(type==='pump'||type==='hydrant'){
          r([-.41,.91,0],[.41,.91,0],.079,c);
          disk(0,.9,.13,.165,red);disk(0,.9,.17,.118,k);
          w([[.42,.77,0],[.56,.52,.25],[.52,.12,.47],[.73,.02,.57]],.027,k)
        }break;
      case 'fan':case 'clock':case 'tv':
        b(0,.07,0,.61,.14,.32,c);leg(0,0,1.11);
        if(type==='tv'){b(0,1.05,0,.81,.65,.48,c);display(0,1.04,.26,.72,.56);break}
        disk(0,1,.01,.355,c);disk(0,1,.044,.319,type==='clock'?f:k);
        for(let i=0;i<(type==='clock'?2:5);i++){
          let a=type==='clock'?i*2.4+t*.22:i*1.257+6.283*t;
          r([0,1,.092],[.282*Math.cos(a),1+.282*Math.sin(a),.092],.012,type==='clock'?k:steel,type==='clock'?.009:.074)
        }
        disk(0,1,.09,.045,c);break;
      case 'lamp':case 'floorlight':case 'shrine':
        r([0,0,0],[0,.08,0],.26,k);leg(0,0,1.56);
        if(type==='shrine')for(let i=0;i<5;i++)r([0,1,0],[Math.cos(i)*.45,1.61,Math.sin(i)*.46],.042,wood,.009);
        r([0,1.31,0],[0,1.66,0],.31,c,.157);
        o(0,1.31,0,.115,.118,.112,f,4);break;
      case 'plant':case 'fungus':
        r([0,0,0],[0,.38,0],.17,c,.26);r([0,.38,0],[0,.39,0],.24,k);
        for(let i=0;i<10;i++){
          const a=rnd()*6.28,h=.62+rnd()*.69,x=Math.cos(a)*.37,z=Math.sin(a)*.37;
          r([0,.39,0],[x,h,z],.017,0x47532f);
          if(type==='plant')m.tri([x,h,z],[x+.142,h+.09,z+.12],[x*1.55,h+.24,z*1.61],i%2?0x51752d:0x36532e);
          else o(x,h,z,.112,.066,.102,0xff7034,7,6)
        }break;
      case 'sign':case 'barrier':
        for(let i of both){b(i*.46,.055,0,.18,.11,.46,k);leg(i*.46,0,1.17)}
        b(0,.94,0,1.24,.37,.088,c);for(let i=0;i<6;i++)b(i*.19-.48,.95,.05,.099,.28,.024,i%2?f:red);break;
      case 'bath':case 'basin':case 'aquarium':{
        const h=type==='bath'?.44:.91;
        feet(.56,.24,h);b(0,h,0,1.4,.15,.69,f);
        for(let i of both){b(i*.66,h+.18,0,.08,.32,.7,c);b(0,h+.18,i*.319,1.31,.32,.068,c)}
        b(0,h+.29,0,1.24,.014,.56,0x398681,5);
        w([[-.4,h+.3,-.31],[-.4,h+.61,-.31],[-.4,h+.61,.03],[-.4,h+.54,.03]],.032,steel,5);
        if(type==='aquarium')for(let i=0;i<7;i++)o(.41*rnd(),h+.31,.23*rnd(),.06,.02,.03,teal,4,4);
        break}
    }
  }
  return {make,names,themes}
})();
if(typeof module!=='undefined')module.exports=Props;
