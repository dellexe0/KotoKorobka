/* КотоКоробка — мягкие фигурки с отдельными подвижными головами, глазами и хвостами. */
(function () {
  'use strict';
  const T=THREE, D=CatData, S=Sculpt, Batch=S.Batch, PI=Math.PI;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }
  function rgbToHex(r, g, b) {
    const c = (v) => Math.round(clamp01(v / 255) * 255).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  function shade(hex, f) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r * f, g * f, b * f);
  }
  function mix(hexA, hexB, t) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  function luma(hex) {
    const [r, g, b] = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function mat(hex, opts) {
    return new T.MeshStandardMaterial(Object.assign({
      color: lin(hex), roughness: 0.8, metalness: 0
    }, opts || {}));
  }


  // Вдоль всего контура высота меняется по эллипсу. На вогнутых углах радиус
  // растёт с отступом, на выпуклых уменьшается. Силуэт остаётся внутри клеток.
  function cushion(p, height) {
    const outline=D.boundaryLoop(p.cells), verts=[], uv=[], colors=[], indices=[];
    const steps=7, stride=outline.length*(steps+1), bands=14;
    for (let j=0;j<=bands;j++) {
      const a=(j/bands-.5)*PI, y=height*(.5+Math.sin(a)*.5);
      const inset=.025+.355*(1-Math.cos(a));
      const ring=D.insetPolygon(outline,inset);
      const cap=[];
      for (const c of ring) {
        const convex=c.tx*c.oy-c.ty*c.ox>0;
        const radius=convex ? .4-inset*.92 : .085+inset*.86;
        for (let i=0;i<=steps;i++) {
          const angle=i/steps*PI*.5, u=(1-Math.sin(angle))*radius, v=(1-Math.cos(angle))*radius;
          const x=c.x-c.tx*u+c.ox*v,z=c.y-c.ty*u+c.oy*v;
          verts.push(x-p.w*.5,y,z-p.h*.5); uv.push(x/p.w,1-z/p.h); cap.push(new T.Vector2(x,z));
          const tone=.46+.54*Math.min(1,y/height*1.2);
          colors.push(tone,tone*.98+.02,tone*.88+.12);
        }
      }
      const k=j*stride;
      if (j) for(let i=0;i<stride;i++) {
        const l=k+i,m=k+(i+1)%stride;
        indices.push(l-stride,l,m,m,m-stride,l-stride);
      }
      if (j===0 || j===bands) for (const [a,b,c] of T.ShapeUtils.triangulateShape(cap,[])) {
        if (j===0) indices.push(a,b,c); else indices.push(k+a,k+c,k+b);
      }
    }
    const geo=new T.BufferGeometry(); geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3)); geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3)); geo.computeVertexNormals();
    const n=geo.attributes.normal;
    for(let i=0;i<stride;i++) { n.setXYZ(i,0,-1,0); n.setXYZ(bands*stride+i,0,1,0); }
    return geo;
  }
  function oval(c,color,x,z,w,h,r=0) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,z,w,h,r,0,2*PI); c.fill();
  }
  function shadeSpot(c,x,y,r,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(50,17,16,'+alpha+')'); g.addColorStop(.54,'rgba(50,17,16,'+alpha*.68+')'); g.addColorStop(1,'rgba(50,17,16,0)');
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function fibers(c,rng) {
    const {width:w,height:h}=c.canvas;
    c.setTransform(1,0,0,1,0,0); c.lineCap='round';
    for(let i=0;i<w*h/9;i++) {
      const x=rng()*w,z=rng()*h;
      c.strokeStyle=i%2?'rgba(255,235,204,.11)':'rgba(62,19,30,.065)';
      c.beginPath();c.moveTo(x,z);c.lineTo(x+Math.sin(x*.035+z*.03)*2+rng()*2-1,z+1+3*rng());c.stroke();
    }
    return S.texture(c);
  }
  function bodyCoat(p,rng) {
    const {w,h,palette:pal,pattern}=p, k=p.portrait?180:112;
    const c=S.canvas(w*k,h*k); c.scale(k,k);c.fillStyle=pal.base;c.fillRect(0,0,w,h);
    let index=0;
    for(const [row,col] of p.cells) {
      if (row===p.head[0] && col===p.head[1]) continue;
      c.save(); c.translate(col+.5,row+.5); const dark=mix(pal.base,pal.dark,.74);
      const rot=(rng()-.5)*1.2;
      if(pattern==='tabby') {
        if (p.set.has(row+','+(col+1)) || p.set.has(row+','+(col-1))) c.rotate(PI/2);
        for (const side of [-1,1]) for (let k=0;k<3;k++) {
          c.save(); c.scale(side,1);c.translate(0,(k-1)*.31);c.rotate((k-1)*.14);
          c.fillStyle=dark;c.beginPath();c.moveTo(.51,-.105);c.quadraticCurveTo(.04+(k!==1?.12:0),-.08,k===1?.045:.16,.025);
          c.quadraticCurveTo(.19,.083,.51,.112);c.fill();c.restore();
        }
      } else if(pattern==='calico' || pattern==='spots') {
        c.rotate(rot); const a=index%2?pal.accent:pal.dark;
        if(pattern==='calico') {oval(c,a,-.23,-.1,.38,.31,.32);oval(c,a,.04,-.21,.23,.24);oval(c,index%2?pal.dark:pal.accent,.32,.33,.20,.27);}
        else {oval(c,a,-.21,-.15,.195,.145);oval(c,dark,.19,.18,.13,.17);oval(c,dark,.29,-.1,.063,.07);}
      } else if(pattern==='stars' || pattern==='hearts') {
        c.rotate(rot);c.fillStyle=pattern==='hearts'?'#ed7288':pal.accent;
        for(let j=0;j<2;j++) {
          c.save();c.translate(j?.22:-.12,j?.18:-.1);c.scale(j?.52:1,j?.52:1);c.beginPath();
          if(pattern==='stars') for(let i=0;i<10;i++){const a=PI*i/5-PI*.5,r=i%2?.096:.19;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
          else {c.moveTo(0,.16);c.bezierCurveTo(-.34,-.02,-.13,-.24,0,-.1);c.bezierCurveTo(.13,-.24,.34,-.02,0,.16);}
          c.fill();c.restore();
        }
      } else if(pattern==='marble') {
        c.rotate(rot);c.lineWidth=.075;c.strokeStyle=dark;c.lineCap='round';c.beginPath();
        for(let j=0;j<=52;j++){const a=j*.21,r=.018+.005*j;c.lineTo(Math.sin(a)*r,Math.cos(a)*r);} c.stroke();
      } else if(pattern==='cloud') {
        c.rotate(rot);for(const [x,y,r] of [[-.21,.03,.134],[0,-.045,.215],[.19,.056,.125]]) oval(c,pal.light,x,y,r,r*.89);
      } else if(pattern==='tuxedo' || index%2===0) {
        oval(c,pattern==='mask'?dark:pal.light,-.08,.31,.4,.22,rot);
      }
      c.restore();index++;
    }
    shadeSpot(c,p.head[1]+.55,p.head[0]+.59,.69,.61);
    shadeSpot(c,p.tail[1]+.54,p.tail[0]+.56,.43,.41);
    return fibers(c,rng);
  }
  function faceCoat(p,rng) {
    const c=S.canvas(p.portrait?320:176),k=c.canvas.width, pal=p.palette;
    c.translate(k*.5,k*.5);c.scale(k*.5,k*.5);
    c.fillStyle=pal.base;c.fillRect(-1,-1,2,2);
    const pat=p.pattern, dark=mix(pal.base,pal.dark,.84);
    if (pat==='mask') oval(c,pal.dark,0,.08,.84,.78);
    if(pat==='calico') {oval(c,pal.accent,-.58,-.66,.64,.7,.54);oval(c,pal.dark,.76,-.42,.61,.68,.37);}
    if (pat==='tuxedo'||pat==='socks'||pat==='tabby'||pat==='calico') {
      c.fillStyle=pal.light;c.beginPath();c.moveTo(-1,.84);
      c.bezierCurveTo(-.41,.54,-.28,.12,-.11,pat==='tuxedo'?-.34:.03);
      c.quadraticCurveTo(0,pat==='tuxedo'?-.66:-.12,.11,pat==='tuxedo'?-.34:.03);
      c.bezierCurveTo(.28,.12,.41,.54,1,.84);c.lineTo(1,1);c.lineTo(-1,1);c.fill();
    }
    if (pat==='tabby'||pat==='marble'||pat==='stars'||pat==='spots'||pat==='hearts') {
      for (let j=-1;j<=1;j++) oval(c,dark,j*.26,-.78,.093,j?.34:.464,-j*.19);
      for (let j of [-1,1]) for(let i=0;i<2;i++) oval(c,dark,j*.968,-.095+i*.235,.215,.063,j*(i-.6)*.22);
    }
    for(const side of [-1,1]) {
      const x=side*.59;
      const blush=c.createRadialGradient(x,.24,.01,x,.24,.22);blush.addColorStop(0,'rgba(255,119,110,.62)');blush.addColorStop(1,'rgba(255,118,112,0)');
      oval(c,blush,x,.24,.23,.16);oval(c,'rgba(255,159,143,.52)',x,.232,.127,.066,-side*.12);
    }
    return fibers(c,rng);
  }
  // Тонкая ворсистая кайма на силуэте. Оттенок берётся из самой шерсти.
  function plush(parent,geo,map,vertexColors) {
    const material=new T.MeshStandardMaterial({map,vertexColors,roughness:.92});
    material.onBeforeCompile = shader => {
      shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        'outgoingLight += (diffuseColor.rgb + vec3(0.09,0.055,0.028)) * 0.44 * pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0), 2.8);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
    };
    const m=new T.Mesh(geo,material);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function headDetails(p,head) {
    const pal=p.palette, acc=p.accessory, ink='#311d29', cream=pal.light;
    const ears=new Batch(), face=new Batch(), jewel=new Batch(), eyes=new Batch(), spark=new Batch();
    const mask=p.pattern==='mask', earColor=mask?pal.dark:pal.base;
    const eyeline=S.group(head,0,.326,-.016), pink='#f78782';
    for (const side of [-1,1]) {
      const fold=p.earStyle==='folded', small=p.earStyle==='tiny', round=p.earStyle==='round';
      const base=p.pattern==='calico'?(side===1?pal.dark:pal.accent):earColor;
      const ear=new T.SphereGeometry(1,24,16), pos=ear.attributes.position;
      for(let i=0;i<pos.count;i++) {
        const z=pos.getZ(i), t=(1-z)/2;
        pos.setXYZ(i,pos.getX(i)*(.24-.162*t)*1.24+side*(t-.5)*.14,pos.getY(i)*.135+.12*t, z*(small?.169:fold?.148:.222));
      }
      ear.computeVertexNormals();
      const x=side*(p.earStyle==='wide'?.33:.298), z=round?-.272:-.301;
      ears.add(ear,base,x,.037,z,[1,1,round?.91:1]);
      ears.add(ear,pink,x+side*.02,.182,z-.034,[.53,.52,.63]);
      const dx=side*.186;
      if(acc==='eyepatch'&&side===1) {
        face.ball('#382936',dx,.339,-.022,.128,.035,.125);
        face.cord('#382936',[[-.12,.318,-.25],[.13,.37,-.055],[.42,.193,.04]],.024);
      } else if(p.eyeStyle==='sleepy'||(p.eyeStyle==='wink'&&side===1)) {
        face.cord(ink,[[dx-.083,.33,-.006],[dx,.348,-.063],[dx+.083,.33,-.006]],.019);
      } else {
        const r=p.eyeStyle==='wide'||p.eyeStyle==='sparkle'?.106:.094;
        eyes.ball('#301c28',dx,-.021,0,r,.056,r*1.12);
        eyes.ball(mix(p.eyeColor,'#421e28',.32),dx,-.004,.012,r*.88,.048,r*.88);
        eyes.ball('#20151e',dx,.02,-.013,r*.807,.046,r*.892);
        spark.ball('#fffbf4',dx-.028,.062,-.045,.027);
        spark.ball('#fff3db',dx+.027,.059,.016,.012);
        if(p.eyeStyle==='grumpy') face.ball(ink,dx,.312,-.152,.081,.018,.018,[0,side*.38,0]);
      }
      face.ball(cream,side*.066,.304,.116,.119,.065,.092);
      face.cord(ink,[[0,.376,.111],[side*.008,.376,.144],[side*.05,.369,.167],[side*.098,.36,.144]],.0105);
      const whiskers=luma(earColor)<.53?'#fff2d6':'#704337';
      for (let j=0;j<2;j++) face.cord(whiskers,[[side*.266,.276,.108+j*.049],[side*.394,.24,.103+j*.078],[side*.514,.175,.073+j*.127]],.008,9,5);
      // Две передние лапки с разделёнными пальчиками.
      const px=side*.228, paw=shade(cream,.98);
      face.ball(paw,px,-.037,.39,.143,.118,.13);
      for(let i=-1;i<=1;i++)face.ball(cream,px+i*.06,-.012,.443-Math.abs(i)*.013,.05,.082,.078);
    }
    face.ball('#8b3d48',0,.369,.097,.055,.029,.04);
    face.ball('#fb9086',0,.383,.089,.048,.025,.032);
    ears.mesh(head); face.mesh(head,{},false);
    eyes.mesh(eyeline,{roughness:.25},false);spark.mesh(eyeline,{emissive:lin('#fff7e3'),emissiveIntensity:.63},false);
    const ac=p.accentColor,gold='#ffbd48',soft='#ffefcc';
    if(acc==='glasses') {
      for (let s of [-1,1]) {
        jewel.ring('#532e25',s*.188,.396,-.017,.141,.021);
        jewel.ring(gold,s*.188,.411,-.017,.141,.009);
        jewel.cord('#552c21',[[s*.33,.39,-.013],[s*.421,.241,-.057],[s*.465,.13,-.08]],.016);
      }
      jewel.cord('#552c21',[[-.05,.397,-.02],[0,.408,-.048],[.05,.397,-.02]],.016);
    } else if(acc==='bow'||acc==='flower') {
      const x=.224,y=.278,z=-.258;
      if(acc==='bow') for(let s of [-1,1]) jewel.ball(ac,x+.096*s,y-.014*s,z+.042*s,.112,.064,.091,[0,-.48,s*.2]);
      else for(let i=0;i<6;i++){const a=i*PI/3;jewel.ball(p.portrait?soft:ac,x+Math.cos(a)*.085,y,z+Math.sin(a)*.085,.066,.041,.052,[0,-a,0]);}
      jewel.ball(gold,x,y+.032,z,.055);
    } else if(acc==='crown') {
      jewel.ring(gold,0,.263,-.276,.134,.038,1,.58);
      for(let i=-1;i<=1;i++) {jewel.add(new T.ConeGeometry(.079,.174,6),gold,i*.093,.346,-.306,[1,1,1],[-.65,0,-i*.22]);jewel.ball(gold,i*.111,.413,-.36,.029);}
      jewel.ball(ac,0,.33,-.216,.04);
    } else if(acc==='bell') {
      jewel.cord(ac,[[-.23,.081,.277],[0,.106,.394],[.23,.081,.277]],.034);
      jewel.ball(gold,0,.124,.429,.08);jewel.ball(ink,0,.2,.439,.024,.012,.018);
    } else if(acc==='beanie') {
      jewel.ball(ac,0,.221,-.313,.274,.163,.144,[-.45,0,0]);
      jewel.cord(soft,[[-.265,.235,-.274],[0,.329,-.212],[.265,.235,-.274]],.039);
      jewel.ball(soft,0,.349,-.419,.081);
    } else if(acc==='headphones') {
      jewel.cord('#544654',[[-.444,.066,0],[-.404,.133,-.238],[0,.183,-.43],[.404,.133,-.238],[.444,.066,0]],.032,25);
      for(const s of [-1,1]){jewel.ball('#594456',s*.443,.09,0,.081,.153,.155);jewel.ball(ac,s*.477,.14,0,.067,.122,.135);}
    } else if(acc==='leaf') {
      for (let s of [-1,1])jewel.ball(s>0?'#7fb43c':'#4e9b51',s*.078,.298,-.292,.074,.041,.139,[-.59,-s*.92,0]);
    }
    jewel.mesh(head,{roughness:.43,metalness:.09});return eyeline;
  }
  function makeTail(p,parent) {
    const b=new Batch(),pal=p.palette,style=p.tailStyle, r=style==='fluffy'?.124:.093;
    const pts=style==='curl'||style==='ring'?[[.19,-.04,.25],[.261,.084,-.035],[.106,.119,-.222],[-.138,.134,-.207],[-.244,.159,-.039],[-.158,.167,.137],[.012,.175,.137]]:
      [[-.29,-.039,.12],[-.198,.08,.107],[.01,.133,.013],[.128,.165,-.077],[.246,.172,-.072],[.291,.186,.017]];
    const base=mix(pal.base,pal.dark,.31),dark=mix(pal.dark,pal.base,.12);
    b.cord((x,y,z,i)=>{const t=Math.floor(i/11)/40;return t>.84?pal.light:(t>.62&&t<.74||t>.31&&t<.43)?dark:base;},pts,r,40,10);
    b.ball(pal.light,...pts[pts.length-1],r);b.mesh(parent);
  }
  function buildCatModel(p,ghost=false) {
    const root=new T.Group(),rng=D.mulberry32(p.detailsSeed);
    root.rotation.order='YXZ';root.userData.catId=p.id;root.userData.profile=p;
    const height=p.bodyH+.232, geo=cushion(p,height);
    const body=plush(root,geo,ghost?null:bodyCoat(p,rng),true);
    body.userData.catId=p.id; root.userData.bodyMesh=body; root.userData.topY=height;
    if(ghost) return root;
    const head=S.group(root,p.head[1]+.5-p.w/2,height+.072,p.head[0]+.5-p.h/2);
    const skull=new T.SphereGeometry(1,36,24),pos=skull.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      skull.attributes.uv.setXY(i,.5+.5*x,.5-.5*z);
      pos.setXYZ(i,x*(.477+.038*z),y*.344,z*.409);
    }
    skull.computeVertexNormals(); const skullMesh=plush(head,skull,faceCoat(p,rng),false);
    const eyes=headDetails(p,head);
    const tail=S.group(root,p.tail[1]+.5-p.w/2,height-.017,p.tail[0]+.5-p.h/2);
    if (p.size>1)makeTail(p,tail);
    const phase=rng()*PI*2,angle=(rng()-.5)*1.9, tilt=p.portrait?p.pose||0:0;
    head.rotation.order='YXZ';head.rotation.x=p.portrait?.315:.095;
    head.scale.setScalar(p.portrait?1.176:1.012);
    head.rotation.y=tilt;tail.rotation.y=angle;
    root.userData.faceMesh=skullMesh;
    root.userData.animate=(time,px,pz)=>{
      const t=time+phase,beat=Math.sin(1.88*t);
      head.position.y=height+.072+beat*.013;
      head.rotation.z=.032*Math.sin(t*1.2)-(p.portrait?px*.065:0);
      head.rotation.y=tilt+.041*Math.sin(t*.89)-(p.portrait?px*.126:0);
      head.rotation.x=(p.portrait?.315:.095)+.032*beat+(p.portrait?pz*.093:0);
      tail.rotation.y=angle+.22*Math.sin(t*1.52)+.047*Math.sin(t*3.04);
      const blink=(t*1.17)%(4.22+phase*.23); eyes.scale.z=Math.min(1,.09+Math.abs(blink-.16)*9.1);
    };
    root.traverse(m=>{if(m.isMesh)m.userData.catId=p.id;});return root;
  }
  function disposeModel(root) {
    if(!root)return;
    const mats=new Set();
    root.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material);}});
    for(const m of mats){ if(m.map)m.map.dispose();m.dispose(); }
  }
  window.CatFactory={buildCatModel,disposeModel,color:{lin,shade,mix,luma,hexToRgb,rgbToHex},mat};
})();
