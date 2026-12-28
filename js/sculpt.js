/* Небольшие скульптуры из окрашенных деталей. Один материал и буфер на подвижный узел. */
(function () {
  'use strict';
  const T = THREE, V = T.Vector3;
  const colors = new Map();
  function linear(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c).convertSRGBToLinear());
    return colors.get(c);
  }
  const sphere = new T.SphereGeometry(1, 16, 10);
  const small = new T.SphereGeometry(1, 10, 7);
  const transform = new T.Object3D(), nMatrix = new T.Matrix3(), point = new V(), normal = new V();
  class Batch {
    constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
    add(geo, color, x = 0, y = 0, z = 0, scale = [1,1,1], rotation = [0,0,0]) {
      const {position:p, normal:n} = geo.attributes, k = this.p.length/3;
      transform.position.set(x,y,z); transform.scale.set(...scale); transform.rotation.set(...rotation, 'YXZ');
      transform.updateMatrix(); nMatrix.getNormalMatrix(transform.matrix);
      const base = typeof color === 'function' ? null : linear(color);
      for (let i=0; i<p.count; i++) {
        const col = base || linear(color(p.getX(i), p.getY(i), p.getZ(i), i));
        point.fromBufferAttribute(p,i).applyMatrix4(transform.matrix);
        normal.fromBufferAttribute(n,i).applyMatrix3(nMatrix).normalize();
        this.p.push(point.x,point.y,point.z); this.n.push(normal.x,normal.y,normal.z);
        this.c.push(col.r,col.g,col.b);
      }
      if (geo.index) { for (const j of geo.index.array) this.i.push(k+j); }
      else { for (let j=0; j<p.count; j++) this.i.push(k+j); }
      return this;
    }
    ball(color,x,y,z,a,b=a,c=a,rotation) {
      return this.add(Math.max(a,b,c)<0.08 ? small : sphere,color,x,y,z,[a,b,c],rotation);
    }
    cord(color, pts, radius, segments=14, sides=7, closed=false) {
      const path = new T.CatmullRomCurve3(pts.map(p=>new V(...p)),closed);
      return this.add(new T.TubeGeometry(path,segments,radius,sides,closed),color);
    }
    ring(color,x,y,z,r,t,sx=1,sz=1,rot=[-Math.PI/2,0,0]) {
      return this.add(new T.TorusGeometry(r,t,8,32),color,x,y,z,[sx,sz,1],rot);
    }
    mesh(parent, opts={}, cast=true) {
      if (!this.i.length) return null;
      const geo = new T.BufferGeometry();
      for (const [name,data] of [['position',this.p],['normal',this.n],['color',this.c]]) geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
      geo.setIndex(this.i);
      const m = new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:0.76,...opts}));
      m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m;
    }
  }
  function canvas(w,h=w) {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    return c.getContext('2d');
  }
  function texture(ctx) {
    const map = new T.CanvasTexture(ctx.canvas); map.encoding=T.sRGBEncoding; map.anisotropy=4; return map;
  }
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  }
  window.Sculpt = {Batch,linear,canvas,texture,group};
})();
