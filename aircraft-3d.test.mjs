import {test} from 'node:test';
import assert from 'node:assert/strict';
import './dist/planner-geometry.js';
import './dist/aircraft-3d.js';
const {models}=globalThis.KBOX5Geometry,{mesh}=globalThis.KBOX5Aircraft3D;
const model=id=>models.find(m=>m.id===id);
test('every catalog aircraft has a finite cached 3D mesh with ground-contact wheels',()=>{
 for(const m of models){const faces=mesh(m);assert.ok(faces.length>300,m.name);assert.equal(mesh(m),faces);assert.ok(faces.every(f=>f.points.length>=3&&f.points.every(p=>p.length===3&&p.every(Number.isFinite))));const points=faces.flatMap(f=>f.points);assert.ok(Math.min(...points.map(p=>p[2]))>=-1e-8,m.name);assert.equal(Math.min(...faces.filter(f=>f.kind==='wheel').flatMap(f=>f.points.map(p=>p[2]))),0);}
});
test('Vision uses a rising V-tail and dorsal engine without a vertical fin',()=>{
 const f=mesh(model('vision'));assert.ok(!f.some(p=>p.kind==='fin'));assert.ok(f.some(p=>p.kind==='dorsal-engine'));const tail=f.filter(p=>p.kind==='tailplane').flatMap(p=>p.points);assert.ok(Math.max(...tail.map(p=>p[2]))-Math.min(...tail.map(p=>p[2]))>4);
});
test('B200 and PC-12 have high tails while the C90 retains its lower tail',()=>{
 const tail=id=>Math.max(...mesh(model(id)).filter(p=>p.kind==='tailplane').flatMap(p=>p.points.map(p=>p[2])));
 assert.ok(tail('king200')>14);assert.ok(tail('pc12')>13);assert.ok(tail('king')<9);
});
test('taildraggers have aft tailwheels and high-wing Cessnas have lift struts',()=>{
 for(const id of ['cessna','mustang']){const m=model(id),wheels=mesh(m).filter(f=>f.kind==='wheel').flatMap(f=>f.points);assert.ok(wheels.some(p=>p[1]>m.length*.4));assert.ok(!wheels.some(p=>p[1]<-m.length*.28));}
 for(const id of ['cessna','cessna206'])assert.ok(mesh(model(id)).some(f=>f.kind==='wing-strut'));
 for(const id of ['bravo','phenom'])assert.ok(mesh(model(id)).some(f=>f.kind==='intake'));
});
test('refined C90 keeps catalog extents and produces nondegenerate surface triangles',()=>{
 const m=model('king'),original=JSON.stringify(m),faces=mesh(m),points=faces.flatMap(f=>f.points);
 for(const [axis,expected] of [[0,m.span],[1,m.length]]){
  const values=points.map(p=>p[axis]);assert.ok(Math.abs(Math.max(...values)-Math.min(...values)-expected)<.01);
 }
 for(const f of faces){const [p,q,r]=f.points,a=q.map((v,i)=>v-p[i]),b=r.map((v,i)=>v-p[i]);assert.ok(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-10,f.kind);}
 assert.equal(JSON.stringify(m),original,'3D generation must not change the catalog model');
});
test('DA42 has twin three-blade props, winglets and an elevated T-tail',()=>{
 const f=mesh(model('da42'));
 assert.equal(f.filter(p=>p.kind==='propeller').length,6);
 assert.ok(f.some(p=>p.kind==='winglet'));
 const tail=f.filter(p=>p.kind==='tailplane').flatMap(p=>p.points);
 assert.ok(Math.min(...tail.map(p=>p[2]))>7.8);
 assert.ok(f.filter(p=>p.kind==='nacelle').some(p=>p.points.every(v=>v[0]<0)));
 assert.ok(f.filter(p=>p.kind==='nacelle').some(p=>p.points.every(v=>v[0]>0)));
});

test('DA42-VI manual dimensions hold in both silhouettes and 3D surfaces',()=>{
 const m=model('da42'),f=mesh(m),points=f.flatMap(p=>p.points),metric=p=>p*.3048;
 const range=(p,axis)=>metric(Math.max(...p.map(v=>v[axis]))-Math.min(...p.map(v=>v[axis])));
 assert.ok(Math.abs(m.span*.3048-13.55)<1e-10,'span includes ACL housings');
 assert.ok(Math.abs(m.length*.3048-8.56)<1e-10);
 assert.ok(Math.abs(range(points,0)-13.55)<1e-9);
 assert.ok(Math.abs(range(points,1)-8.56)<1e-9);
 assert.ok(Math.abs(range(points,2)-2.49)<1e-9);
 for(const tail of [f.filter(p=>p.kind==='tailplane').flatMap(p=>p.points),globalThis.KBOX5Geometry.anatomy(m).components.filter(c=>c.kind==='tail').flatMap(c=>c.points)])assert.ok(Math.abs(range(tail,0)-3.50)<1e-9);
 const wheels=f.filter(p=>p.kind==='wheel').flatMap(p=>p.points);
 const center=p=>[0,1,2].map(i=>(Math.min(...p.map(v=>v[i]))+Math.max(...p.map(v=>v[i])))/2);
 const left=center(wheels.filter(p=>p[0]<-1)),right=center(wheels.filter(p=>p[0]>1)),nose=center(wheels.filter(p=>Math.abs(p[0])<1));
 assert.ok(Math.abs(metric(right[0]-left[0])-2.95)<1e-9,'main wheel track');
 assert.ok(Math.abs(metric(left[1]-nose[1])-1.735)<1e-9,'nose-to-main wheelbase');
 for(const sign of [-1,1]){const blades=f.filter(p=>p.kind==='propeller'&&p.points.every(v=>v[0]*sign>0)),cx=sign*.12145*13.55;
  const radius=Math.max(...blades.flatMap(p=>p.points.map(v=>Math.hypot(metric(v[0])-cx,metric(v[2])-1.255))));
  assert.ok(Math.abs(radius*2-1.9)<1e-9,'VI uses the 1.90 m propellers');
 }
 assert.ok(f.some(p=>p.kind==='intake'));assert.ok(f.some(p=>p.kind==='cooling-scoop'));
});
