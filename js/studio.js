/* Мастерская. Все материалы и предметы собираются на устройстве. */
(function(){
  'use strict';
  const S=Sculpt,T=THREE,Batch=S.Batch,PI=Math.PI,tau=2*PI;
  const {mix,shade}=CatFactory.color;
  const palettes={
    cardboard:['#bd7244','#da925d','#cd804d','#b8683b','#3e938b','#fc7c46'],
    wicker:['#a17a47','#c49259','#af8653','#99663f','#809f67','#ffb743'],
    wood:['#774333','#884c38','#995a40','#874f39','#4a7f8a','#f98f51'],
    gift:['#b96b61','#d38677','#ca7b69','#b56564','#d94e70','#f5b94f'],
    suitcase:['#637679','#6a8381','#587572','#54716f','#b76740','#efa744'],
    treasure:['#273555','#2b4061','#2d375d','#273352','#356892','#df9947']
  };
  function wood(colors) {
    const w=1536,h=1024,c=S.canvas(w,h),rng=WorldArt.seeded(18260);
    c.lineCap='round';
    for(let j=0;j<6;j++){
      const a=h*j/6,b=h/6,grad=c.createLinearGradient(0,a,0,a+b),col=colors[j%4];
      grad.addColorStop(0,shade(col,1.09));grad.addColorStop(.075,col);grad.addColorStop(.86,shade(col,.974));grad.addColorStop(1,shade(col,.83));
      c.fillStyle=grad;c.fillRect(0,a,w,b+1);
      c.save();c.beginPath();c.rect(0,a,w,b);c.clip();
      const knots=Array.from({length:3},(_,i)=>[rng()*285+98+i*492,rng()*b*.72+.14*b,.6+rng()*.73]);
      function wave(x,y){
        let d=3*Math.sin(y*.017+j*9+tau*x/w)+1.6*Math.sin(j*4+y*.05+3*tau*x/w);
        for(const [kx,ky,kr] of knots){const t=y-ky;d+=15*kr*Math.tanh(t*.1)*Math.exp(-((x-kx)**2/(7500*kr)+t*t/1866));}return d;
      }
      for(let i=0;i<320;i++){
        const y=rng()*b,x=rng()*w-370,len=12+rng()**2*1270;
        c.strokeStyle=i%3?'#571e10':'#ffe5a2';c.globalAlpha=.025+rng()*.095;
        c.lineWidth=.4+4*rng()**3;c.beginPath();
        for(let n=0;n<=len;n+=11)c.lineTo(x+n,a+y+wave(x+n,y)+(rng()-.5)*.9);c.stroke();
      }
      for(const [x,y,k] of knots)for(let i=1;i<6;i++){
        c.strokeStyle=i%3?'#622913':'#ffcc89';c.globalAlpha=.26-i*.036;c.lineWidth=i===1?5:1.5;
        c.beginPath();c.ellipse(x,a+y,(i*11+3)*k,(i*2.9)*k,-.04,0,tau);c.stroke();
      }
      c.restore();
      for(const [dy,ht,alpha,color] of [[0,3,.67,'#451c18'],[3,2,.57,'#ffdc95'],[5,1,.33,'#ffdeb3']]){
        c.fillStyle=color;c.globalAlpha=alpha;c.fillRect(0,a+dy,w,ht);
      }
      c.globalAlpha=1;
    }
    const pixels=c.getImageData(0,0,w,h), d=pixels.data;
    for(let i=0;i<d.length;i+=4){const n=(rng()+rng()-1)*10;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}
    c.putImageData(pixels,0,0);return S.texture(c);
  }
  function sunshine(material) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.uTime=KotoShaders.time;
      shader.vertexShader='varying vec2 deskUV;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n deskUV=(modelMatrix*vec4(position,1.)).xz;');
      shader.fragmentShader='varying vec2 deskUV; uniform float uTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
        vec2 p = deskUV; float t=uTime*0.42;
        float v=p.x*0.91-p.y*.48+0.06*sin(t);
        float w=p.y*.87+p.x*.38;
        float sky=0.5+0.5*cos(1.19*v+0.6*sin(w*.78+t*.25));
        float sun=smoothstep(.13,.48,sky)*smoothstep(.03,.24,abs(sin(w*.68-1.5)));
        float leaf=sin(3.5*v+sin(w*4.+t)*1.8)*cos(3.9*w+sin(v*3.-t*.4)*1.3);
        sun *= 1.0-0.34*smoothstep(.18,.9,leaf)*smoothstep(2.45,5.0,length(p));
        diffuseColor.rgb *= mix(vec3(.67,.63,.72), vec3(1.22,1.16,.99), sun);
        `);
    };
  }
  function plane(parent,material,w,h,y){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),material);m.rotation.x=-PI*.5;m.position.y=y;m.receiveShadow=true;parent.add(m);return m;
  }
  function shadow(parent,w,h,y,opacity=.64,round=.45){
    const c=S.canvas(256);c.shadowBlur=13;c.shadowColor='#391016';c.fillStyle='#391016';
    for(let i=0;i<2;i++){c.beginPath();c.roundRect(34,34,188,188,round*93);c.fill();}
    const a=plane(parent,new T.MeshBasicMaterial({map:S.texture(c),transparent:true,opacity,depthWrite:false}),w*1.36,h*1.36,y);
    a.receiveShadow=false; a.renderOrder=-4;return a;
  }
  function floor(theme,cols,rows,seed) {
    const k=128,c=S.canvas(k*cols,k*rows),r=WorldArt.seeded(seed);
    const [base,lit,ink]=({cardboard:['#dfa66b','#ffdda3','#904931'],wicker:['#d59b5e','#f6d59b','#934f2c'],wood:['#ab7144','#e2ac72','#643522'],gift:['#ed9ba5','#ffd4c3','#a6475c'],suitcase:['#c39664','#f2d4a1','#763729'],treasure:['#344466','#55688e','#dfa956']})[theme.id];
    c.fillStyle=mix(ink,base,.25);c.fillRect(0,0,c.canvas.width,c.canvas.height);
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      c.save();c.translate(x*k,y*k);
      const pad=(color,a,b)=>{c.fillStyle=color;c.beginPath();c.roundRect(a,b,k-2*a,k-a-b,15);c.fill();};
      pad(mix(base,ink,.31),1,1);pad(mix(lit,'#ffffff',.24),2,2);
      const g=c.createLinearGradient(0,0,0,k);
      g.addColorStop(0,lit);g.addColorStop(.96,mix(lit,base,(x+y)%2?.54:.37));g.addColorStop(1,base);pad(g,2,5);
      c.globalAlpha=.135;
      if((x+y)%2===0)WorldArt.paw(c,64,66,1.15,(r()-.5)*.7,ink);
      c.restore();
    }
    const w=cols*k,h=rows*k;
    for(let i=0;i<28000;i++){c.fillStyle=i%2?'#fff3d821':'#57261710';c.fillRect(r()*w,r()*h,1.2,.9);}
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const sx=x<0?w:0,sy=y<0?h:0,g=c.createLinearGradient(sx,sy,sx+x*.42*k,sy+y*.42*k);
      g.addColorStop(0,'#3510229f');g.addColorStop(.32,'#521c172d');g.addColorStop(1,'#3a131000');c.fillStyle=g;c.fillRect(0,0,w,h);
    }
    return c.canvas;
  }
  function flower(b,x,y,z,r,petals=9) {
    for(let i=0;i<petals;i++){
      const a=tau*i/petals;
      b.ball('#fff8dc',x+Math.cos(a)*r*.6,y,z+Math.sin(a)*r*.6,r*.45,r*.155,r*.212,[0,-a,.14]);
    }
    b.ball('#fc9e22',x,y+r*.16,z,r*.37,r*.199,r*.37);
  }
  function sprig(parent,seed) {
    const b=new Batch(),r=WorldArt.seeded(seed),greens=['#31755c','#77af50','#8ebe56','#50a369','#296d51'];
    for(let j=0;j<9;j++){
      const a=j*tau/9+.21*r(),x=Math.cos(a),z=Math.sin(a),len=1.18+.6*r();
      b.cord('#447f4b',[[0,.06,0],[x*.62,.41,z*.62],[x*len*.92,.25,z*len*.92]],.022);
      for(let i=0;i<3;i++){
        const q=.20+i*.26,d=a+(i===2?0:i===0?.59:-.46);
        const y=(1-q)*.52+.27+r()*.15, leaf=new T.SphereGeometry(1,14,10),p=leaf.attributes.position;
        for(let l=0;l<p.count;l++){
          const u=p.getX(l),v=p.getY(l),w=p.getZ(l);
          p.setXYZ(l,u,v*.18+.28*Math.abs(w)-.5*u*u+.16*u,w*(.55-.18*u));
        }
        leaf.computeVertexNormals(); const size=.4+.27*r();
        b.add(leaf,greens[(j*2+i)%5],x*len*q,y,z*len*q,[size,size*.72,size],[r()-.5,-d,r()*.5-.33]);
      }
    }
    flower(b,.48,.87,.17,.29);flower(b,-.12,.84,.72,.225);flower(b,-.39,.82,-.4,.21);b.mesh(parent);
    shadow(parent,2.3,2.4,.015,.38,1);
  }
  function yarn(group,x,z,rad,col,rot){
    const ball=S.group(group,x,rad+.048,z);ball.scale.setScalar(rad);ball.rotation.set(.34,rot,.55);
    const b=new Batch();b.add(new T.SphereGeometry(.975,36,22),shade(col,.9));
    for(let band=0;band<5;band++) {
      for(let i=-4;i<=4;i++){
        const offset=i*.102,rr=Math.sqrt(1-offset*offset)+.009*band;
        const points=[];
        for(let j=0;j<24;j++) {
          const a=j/24*tau, v=new T.Vector3(Math.sin(a)*rr,offset+.038*Math.cos(a*2),Math.cos(a)*rr);
          v.applyEuler(new T.Euler(.7*band,.13*band,band*1.21));points.push(v.toArray());
        }
        b.cord(shade(col,1+Math.sin(i*5+band)*.058),points,.059,32,5,true);
      }
    }
    b.mesh(ball,{roughness:.99});const sh=shadow(group,2*rad,2*rad,.039,.52,1);sh.position.x=x;sh.position.z=z;
  }
  function knitting(parent,palette) {
    const b=new Batch();
    b.cord(palette[5],[[.02,.09,0],[.89,.084,-.48],[1.32,.088,-.1],[1.16,.084,.24],[.92,.09,.04],[1.43,.09,-.58],[1.88,.088,-.67],[2.1,.086,-.38]],.036,54);
    yarn(parent,0,0,.646,palette[5],1.6);yarn(parent,-.74,-.63,.456,'#ffc249',-.56);
    b.mesh(parent); 
  }
  function coffee(parent,palette) {
    const b=new Batch(),col=palette[4];
    const lathe=(points,color)=>b.add(new T.LatheGeometry(points.map(q=>new T.Vector2(...q)),52),color);
    lathe([[0,.018],[.69,.025],[.99,.103],[1.04,.158],[1.022,.192],[.89,.157],[.6,.095],[0,.085]],col);
    b.ring('#ffdf8f',0,.192,0,1.012,.016);b.ring(shade(col,.79),0,.106,0,.64,.02);
    lathe([[0,.095],[.4,.11],[.48,.155],[.58,.29],[.632,.49],[.645,.754],[.623,.794],[.594,.774],[.575,.665],[0,.55]],col);
    b.ring('#ffe9bd',0,.785,0,.619,.022);
    b.cord(col,[[.607,.655,0],[.893,.652,0],[.997,.541,0],[.92,.345,0],[.534,.308,0]],.073,24,11);
    b.mesh(parent,{roughness:.31});shadow(parent,2.03,2.03,.008,.53,1);
    const c=S.canvas(256),g=c.createRadialGradient(128,122,20,128,128,126);
    for(const [t,col] of [[0,'#b56636'],[.77,'#ba6835'],[.87,'#e7a964'],[.92,'#f5bf7f'],[1,'#6d2c12']])g.addColorStop(t,col);
    c.fillStyle=g;c.fillRect(0,0,256,256);
    const rng=WorldArt.seeded(189);
    for(let j=0;j<158;j++){const a=tau*rng(),r=112-rng()*14;c.beginPath();c.arc(128+r*Math.cos(a),128+r*Math.sin(a),.5+2*rng(),0,tau);c.fillStyle='#fff5cf7d';c.fill();}
    WorldArt.paw(c,128,132,4.04,-.1,'#ffedc6');
    const drink=new T.Mesh(new T.CircleGeometry(.606,48),new T.MeshStandardMaterial({map:S.texture(c),roughness:.34}));
    drink.rotation.x=-PI/2;drink.position.y=.706;drink.receiveShadow=true;parent.add(drink);
  }
  function cloth(parent,col) {
    const c=S.canvas(256);c.fillStyle='#ffeecb';c.fillRect(0,0,256,256);
    for(let i=0;i<2;i++){
      c.globalAlpha=.54;c.fillStyle=col;c.fillRect(0,0,128,256);c.fillRect(146,0,6,256);
      c.globalAlpha=.09;for(let j=0;j<=256;j+=4)c.fillRect(j,0,2,256);
      c.translate(256,0);c.rotate(PI/2);
    }
    const map=S.texture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,7);
    const m=plane(parent,new T.MeshStandardMaterial({map,roughness:.99}),4.25,3.71,.023);m.castShadow=true;
    const b=new Batch();for(let j=0;j<2;j++)for(let i=0;i<34;i++){
      const x=i*.123-2.03; b.ball('#fff4db',x,.036,(j?1:-1)*1.78,.04,.009,.013);
    }b.mesh(parent,{},false);
  }
  function build(parent,theme,cols,rows,table,home){
    const pal=palettes[theme.id],map=wood(pal);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(18,28);
    const mat=new T.MeshStandardMaterial({map,roughness:.86});sunshine(mat);
    const desk=plane(parent,mat,320,320,table);desk.rotation.z=home?.22:.06;desk.position.z=.627;
    const w=cols+2*theme.box.wallT+.13,h=rows+2*theme.box.wallT+.13;
    const shade=shadow(parent,w+.09,h+.09,table+.043,.61,.13);shade.position.x=.049;shade.position.z=.073;
    const groups=[];
    function prop(fn,x,z,size,angle=0){
      const root=S.group(parent);fn(root);root.rotation.y=angle;groups.push({root,x,z,size});return root;
    }
    const flowers=g=>{const b=new Batch();flower(b,0,.059,0,.21);flower(b,.363,.053,.246,.123);b.mesh(g);};
    prop(g=>sprig(g,132),.014,.04,1.05);
    prop(g=>sprig(g,321),.99,.036,.84,2.1);
    prop(g=>cloth(g,pal[4]),.02,1.174,1.18,-.42);
    prop(g=>knitting(g,pal),.071,.985,.95,-.22);
    prop(g=>coffee(g,pal),home?.414:.89,home?.075:.855,.91,-.62);
    prop(g=>sprig(g,818),1.035,.986,.75,2.6);
    prop(flowers,home?.485:.17,.854,.87,-.16);
    prop(flowers,.127,.129,1.09,.69);
    prop(flowers,.947,.683,.85,.44);
    const rng=WorldArt.seeded(777),n=52,positions=[],sizes=[],phases=[];
    for(let i=0;i<n;i++){positions.push(rng()*17-10,.4+rng()*2,rng()*13-7);sizes.push(.028+rng()*.081);phases.push(rng());}
    const geo=new T.BufferGeometry();for(const [name,data,k] of [['position',positions,3],['aSize',sizes,1],['aPhase',phases,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,k));
    parent.userData.sparkles=KotoShaders.makeSparkles({color:'#fff5bd',opacity:.69});parent.add(new T.Points(geo,parent.userData.sparkles));
    parent.userData.arrange=(project,vw,vh)=>{
      const base=project(vw*.5,vh*.5,table),step=project(vw*.5+1,vh*.5,table);
      const unit=Math.hypot(step.x-base.x,step.z-base.z)*Math.min(vh,vw)/6.9;
      const portrait=vw/vh<.91;
      groups.forEach(({root,x,z,size},i)=>{
        if(portrait&&i===4){x=.011;z=.33;size=.72;}
        const p=project(x*vw,z*vh,table);
        if(!p){root.visible=false;return;}
        root.position.set(p.x,table,p.z);root.scale.setScalar(size*unit);
        const d=Math.hypot(Math.max(0,Math.abs(p.x)-w*.5),Math.max(0,Math.abs(p.z)-h*.5));
        root.visible=d>unit*size*(i===4?1.04:i>=6?.46:1.16) || i===2;
      });
    };
  }
  window.Studio={build,floor,shadow};
})();
