import * as Three from './three.module.min.js'
const {BoxGeometry,Vector3}=Three
const _tempNormal = new Vector3();

function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

	const totArcLength = 2 * Math.PI * radius / 4;

	// length of the planes between the arcs on each axis
	const centerLength = Math.max( sideLength - 2 * radius, 0 );
	const halfArc = Math.PI / 4;

	// Get the vector projected onto the Y plane
	_tempNormal.copy( normal );
	_tempNormal[ projectionAxis ] = 0;
	_tempNormal.normalize();

	// total amount of UV space alloted to a single arc
	const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

	// the distance along one arc the point is at
	const arcAngleRatio = 1.0 - ( _tempNormal.angleTo( faceDirVector ) / halfArc );

	if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

		return arcAngleRatio * arcUvRatio;

	} else {

		// total amount of UV space alloted to the plane between the arcs
		const lenUv = centerLength / ( totArcLength + centerLength );
		return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

	}

}

class RoundedBoxGeometry extends BoxGeometry {

	constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

		// ensure segments is odd so we have a plane connecting the rounded corners
		segments = segments * 2 + 1;

		// ensure radius isn't bigger than shortest side
		radius = Math.min( width / 2, height / 2, depth / 2, radius );

		super( 1, 1, 1, segments, segments, segments );

		// if we just have one segment we're the same as a regular box
		if ( segments === 1 ) return;

		const geometry2 = this.toNonIndexed();

		this.index = null;
		this.attributes.position = geometry2.attributes.position;
		this.attributes.normal = geometry2.attributes.normal;
		this.attributes.uv = geometry2.attributes.uv;

		//

		const position = new Vector3();
		const normal = new Vector3();

		const box = new Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );

		const positions = this.attributes.position.array;
		const normals = this.attributes.normal.array;
		const uvs = this.attributes.uv.array;

		const faceTris = positions.length / 6;
		const faceDirVector = new Vector3();
		const halfSegmentSize = 0.5 / segments;

		for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

			position.fromArray( positions, i );
			normal.copy( position );
			normal.x -= Math.sign( normal.x ) * halfSegmentSize;
			normal.y -= Math.sign( normal.y ) * halfSegmentSize;
			normal.z -= Math.sign( normal.z ) * halfSegmentSize;
			normal.normalize();

			positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
			positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
			positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;

			normals[ i + 0 ] = normal.x;
			normals[ i + 1 ] = normal.y;
			normals[ i + 2 ] = normal.z;

			const side = Math.floor( i / faceTris );

			switch ( side ) {

				case 0: // right

					// generate UVs along Z then Y
					faceDirVector.set( 1, 0, 0 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 1: // left

					// generate UVs along Z then Y
					faceDirVector.set( - 1, 0, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 2: // top

					// generate UVs along X then Z
					faceDirVector.set( 0, 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 3: // bottom

					// generate UVs along X then Z
					faceDirVector.set( 0, - 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 4: // front

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, 1 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

				case 5: // back

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, - 1 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

			}

		}

	}

}


const Lib={...Three,RoundedBoxGeometry}
export const study=(D)=>{
'use strict'
const T=Lib,W=1920,H=1080,P=Math.PI,rad=P/180, {sin,cos,abs,min,max,pow,sqrt}=Math,
 V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c),Y=V(0,1,0),signs=[-1,1],
 sat=x=>max(0,min(x,1)),mix=(a,b,q)=>a+(b-a)*q,lr=(a,b,x)=>sat((x-a)/(b-a)),
 sm=(a,b,x)=>{const q=lr(a,b,x);return q*q*(3-2*q)},env=(a,b,t,d=.45)=>sm(a,a+d,t)*sm(b,b-d,t),
 smooth=(a,b,x)=>{const q=lr(a,b,x);return q*q*q*(10+q*(-15+6*q))},
 blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u)),rng=(s=2716)=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296),
 white=0xf7f5ea,stone=0xc5c9c6,steel=0x3b5661,edge=0x819398,deep=0x143841,teal=0x007d87,sea=0x187c85,coral=0xf06b34,orange=0xe65c20,gold=0xffab48,mist=0xe3e8e8,
 cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,40),needle=new T.ConeGeometry(1,1,28,1),ball=new T.SphereGeometry(1,24,16),
 ico=new T.IcosahedronGeometry(1,1),materials=new Map(),rounded=new Map()
const r=new T.WebGLRenderer({alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'default'})
const ww=D.width,hh=ww*9/16
r.setPixelRatio(1);r.setSize(ww,hh,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
r.outputColorSpace=T.SRGBColorSpace
const camera=new T.PerspectiveCamera(32,W/H,.26,1250)
const film=new T.WebGLRenderTarget(ww,hh,{samples:D.samples??4,depthTexture:new T.DepthTexture(ww,hh,T.UnsignedIntType),colorSpace:T.SRGBColorSpace})
const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const shade=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
 col:{value:film.texture},dep:{value:film.depthTexture},pix:{value:new T.Vector2(1/ww,1/hh)},
 clip:{value:new T.Vector2()},fov:{value:new T.Vector2()},radius:{value:1.5},gain:{value:.85},fogDepth:{value:260}
},vertexShader:`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
uniform sampler2D col;
uniform highp sampler2D dep;
uniform vec2 pix,clip,fov;
uniform float gain,radius,fogDepth;
vec3 view(vec2 uv){
 float z=texture2D(dep,uv).r;
 float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 return vec3((uv*2.-1.)*fov*d,-d);
}
float hash(vec2 uv){ return fract(52.982*.999*fract(dot(uv,vec2(.06711056,.00583715))));}
void main(){
 vec3 base=texture2D(col,st).rgb;
 vec3 p=view(st);
 vec3 tl=view(st+vec2(pix.x,0.))-p,tr=p-view(st-vec2(pix.x,0.));
 vec3 tu=view(st+vec2(0.,pix.y))-p,td=p-view(st-vec2(0.,pix.y));
 vec3 n=normalize(cross(abs(tl.z)<abs(tr.z)?tl:tr,abs(tu.z)<abs(td.z)?tu:td));
 float occ=0.;
 if(-p.z<.99*clip.y){
  float seed=hash(floor(gl_FragCoord.xy));
  float theta=seed*6.28318;
  vec2 offset=vec2(cos(theta),sin(theta));
  mat2 rotation=mat2(-.737369,.67549,-.67549,-.737369);
  vec2 extent=clamp(radius/(-p.z*2.*fov.y),.006,.135)*vec2(.5625,1.);
  for(int i=0;i<10;i++){
   float k=(float(i)+.46+seed*.36)/10.;
   vec3 v=view(st+offset*extent*(.035+.965*k*k))-p;
   float d=max(.00001,length(v));
   float hemi=max(0.,dot(n,v/d)-.075);
   occ+=hemi*(1.-smoothstep(.18*radius,radius,d));
   offset=rotation*offset;
  }
  occ=min(.65,occ*.182*gain)*(1.-smoothstep(.71*fogDepth,fogDepth,-p.z));
 }
 vec3 c=base*(1.-occ);
 vec2 v=st-vec2(.49,.56);
 c*=1.023-.20*dot(v,v);
 c=pow(max(c,vec3(.0)),vec3(.45455));
 c=clamp((c-.47)*1.031+.474,0.,1.);
 c+=(hash(gl_FragCoord.yx)-.5)*.005;
 gl_FragColor=vec4(c,1.);
}`})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shade))
function draw(s){
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 r.setRenderTarget(film);r.render(s,camera);r.setRenderTarget(null)
 const u=shade.uniforms,k=Math.tan(rad*camera.fov/2)
 u.fov.value.set(k*16/9,k);u.clip.value.set(camera.near,camera.far)
 u.fogDepth.value=s.fog?.far??camera.far;u.radius.value=s.userData.ao??2.1;u.gain.value=s.userData.gain??.90
 r.render(screen,ortho)
}
function material(x,params={}){
 if(x.isMaterial)return x
 let k=x+'_'+JSON.stringify(params)
 if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:x,roughness:.78,metalness:0,...params}))
 return materials.get(k)
}
function dye(c,params={}){return new T.MeshStandardMaterial({color:c,roughness:.79,...params})}
function flat(c,extra={}){return new T.MeshBasicMaterial({color:c,...extra})}
function ghost(c,opacity=.5){return flat(c,{opacity,transparent:true,depthWrite:false,side:T.DoubleSide})}
function tint(m,a,b,u){m.color.set(a).lerp(C(b),u)}
function group(p,x=0,y=0,z=0){let g=new T.Group;g.position.set(x,y,z);p.add(g);return g}
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){
 const m=new T.Mesh(g,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m)
 m.castShadow=m.receiveShadow=!m.material.transparent&&!m.material.isMeshBasicMaterial
 return m
}
function box(p,c,...a){return mesh(p,cube,c,...a)}
function soft(p,c,x,y,z,w,h,d,a=.05){
 const k=[w,h,d,a].join(':')
 if(!rounded.has(k))rounded.set(k,new T.RoundedBoxGeometry(w,h,d,2,a))
 return mesh(p,rounded.get(k),c,x,y,z)
}
function tube(p,c,x,y,z,a,h){return mesh(p,cyl,c,x,y,z,a,h,a)}
function sphere(p,c,x,y,z,a,b=a,d=a){return mesh(p,ball,c,x,y,z,a,b,d)}
function rod(p,c,a,b,k,cross=false){
 let u=V(...a),v=V(...b),d=v.clone().sub(u),m=mesh(p,cross?cube:cyl,c,...u.lerp(v,.5).toArray(),k,d.length(),k)
 m.quaternion.setFromUnitVectors(Y,d.normalize());return m
}
function batch(g,recursive=false){
 const groups=new Map()
 for(const o of [...g.children]){
  if(!o.isMesh||o.isInstancedMesh){if(recursive&&o.isGroup)batch(o,true);continue}
  o.updateMatrix();const k=[o.geometry.id,o.material.id,!!o.castShadow].join('|')
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)
 }
 for(const a of groups.values()){
  if(a.length<3)continue
  let f=a[0],ins=new T.InstancedMesh(f.geometry,f.material,a.length)
  ins.castShadow=f.castShadow;ins.receiveShadow=f.receiveShadow
  a.forEach((o,i)=>{ins.setMatrixAt(i,o.matrix);g.remove(o)});g.add(ins)
 }
 return g
}
function set(p,v){p.position.set(...v);return p}
function setup(size,ground=0xf0ede4,bg=0xe8e8e0,cy0=0,ao=2.4){
 let s=new T.Scene;s.background=C(bg);s.userData.ao=ao;s.fog=new T.Fog(bg,2.6*size,4.85*size)
 const l=new T.DirectionalLight(0xfff2dd,2.34)
 l.position.set(-size*1.17,size*2.45+cy0,size*.81);l.target.position.set(0,cy0,0);l.castShadow=true
 let sh=l.shadow,sd=D.width>=840?1536:1024
 sh.mapSize.set(sd,sd);Object.assign(sh.camera,{left:-size,right:size,top:size,bottom:-size,near:.15,far:size*5.3})
 sh.normalBias=size*.00079;sh.bias=-.000073;sh.camera.updateProjectionMatrix();sh.radius=2.9
 let fill=new T.DirectionalLight(0xf6fdff,.49);fill.position.set(1,.45,-.47)
 let rim=new T.DirectionalLight(0xfff7f0,.69);rim.position.set(.27,.76,-1.45)
 s.add(l,l.target,fill,rim,new T.HemisphereLight(0xe3f3ff,0xd0c6b4,1.67))
 if(ground!==null){
  let floor=mesh(s,new T.PlaneGeometry(size*33,size*33),ground,0,-.07,0);s.userData.floor=floor;floor.rotation.x=-P/2;floor.receiveShadow=true;floor.castShadow=false
 }
 return s
}
function look(eye,target,fov=31,roll=0){
 camera.position.set(...eye);camera.up.set(0,1,0);camera.lookAt(...target);camera.rotateZ(roll*rad)
 let d=camera.position.distanceTo(V(...target))
 camera.near=Math.max(.02,d*.009);camera.far=Math.max(100,d*8)
 camera.fov=fov;camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
}
function orbit(target,d,theta,phi,fov=32,roll=0){
 let a=theta*rad,b=phi*rad,v=V(sin(a)*cos(b)*d,sin(b)*d,cos(a)*cos(b)*d)
 look(v.add(V(...target)).toArray(),target,fov,roll)
}
function proj(x,y,z){const p=V(x,y,z).project(camera);return [(1+p.x)*960,(1-p.y)*540]}
function q(g,x=0,y=0,z=0){return proj(...g.localToWorld(V(x,y,z)).toArray())}
function disk(p,c,x,y,z,r,h){let m=mesh(p,new T.CylinderGeometry(r,r,h,144),c,x,y,z);return m}
function ring(p,c,x,y,z,a,b){let m=mesh(p,new T.RingGeometry(a,b,120),c,x,y,z);m.rotation.x=-P/2;return m}
function grid(p,l,step,y,offset=0,alpha=.11){
 const mc=ghost(0x346574,alpha),g=group(p,0,y,offset)
 for(let k=-l;k<=l+.01;k+=step){
  const d=Math.sqrt(Math.max(0,l*l-k*k))*2
  if(d<.02)continue
  box(g,mc,k,0,0,.018,.009,d);box(g,mc,0,0,k,d,.009,.018)
 }
 batch(g);return g
}
function podium(s,r,y){
 if(s.userData.floor)s.userData.floor.position.y=y-3.25;
 let g=group(s,0,y,0)
 disk(g,0xb6bebb,0,-1.74,0,r,2.81);disk(g,0xebe8dc,0,-.17,0,r,.34)
 ring(g,0xbec9c5,0,.015,0,r-1.9,r-1.77)
 grid(g,r-2.25,5,.032)
 return g
}
const factories={}


// Local metres. The garden level in the full development lies 6.5 m above this datum.
// The centre distance is carried over from the white model, not a surveyed clear span.
const ax=21.027,baseY=20,girH=2.5,pitch=3.18,slabY=baseY+girH,topY=slabY+6*pitch
const spanW=16.4,side=spanW/2
const warmGray=0xc5c2b9
function chairPlant(p,x,y,z,s){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 tube(g,0xcc835c,0,.185,0,.19,.37);tube(g,0x654332,0,.382,0,.165,.02)
 for(let k=0;k<8;k++){
  let a=2.39*k,dx=cos(a)*(.24+.065*sin(5*a)),dz=sin(a)*.24,h=.72+.35*cos(k*2.4)
  rod(g,0x346751,[0,.38,0],[dx,h,dz],.01)
  let m=mesh(g,ico,[0x447457,0x89a16c,0x385d50][k%3],dx,h,dz,.12,.265,.048)
  m.rotation.set(.12*sin(a),-a,-.55-.45*sin(3*a),'YXZ')
 }
 batch(g);return g
}
function sofa(p){
 const g=group(p),legs=0x3d4549,seat=0xfa772e,seat2=0xfa873e
 soft(g,seat,0,.24,0,2.52,.31,.91,.092)
 for(let x of [-1,1])for(let z of [-.34,.34])tube(g,legs,x*1.07,.092,z,.037,.184)
 for(let k of signs){
  soft(g,seat,k*1.18,.456,-.01,.195,.49,.96,.06)
  soft(g,seat2,k*.536,.46,.084,1.056,.188,.775,.065)
  soft(g,seat,k*.54,.655,-.307,1.086,.632,.241,.086).rotation.x=-.095
 }
 const pillow=soft(g,0xffdeae,-.765,.738,.038,.45,.48,.19,.089);pillow.rotation.set(-.31,.38,.14)
 return g
}
function roomset(p){
 const g=group(p)
 box(g,0xb99771,3,0,5.15,6.05,.095,5.94)
 for(let i=0;i<18;i++)box(g,i%3?0xc59c6a:0xcea777,3,.052,2.34+i*.321,6.02,.011,.312)
 soft(g,0xe9debc,3.25,.074,5.365,3.83,.044,2.8,.02)
 for(let k=0;k<5;k++)box(g,0xc0bda1,3.25,.097,6.72-k*.055,3.7,.004,.022)
 const couch=sofa(g);couch.position.set(3.1,.101,4.93)
 const plant=chairPlant(g,5.27,.078,6.55,1.72)
 box(g,0xbcab8a,1.179,.235,4.95,.59,.377,.56)
 tube(g,0xfff5dc,1.179,.446,4.95,.15,.051)
 tube(g,0x906736,1.179,.673,4.95,.024,.47)
 mesh(g,new T.CylinderGeometry(.155,.251,.28,24),0xf8e7ca,1.179,.932,4.95)
 tube(g,0xae8258,3.25,.443,6.34,.534,.069)
 for(let k of [-1,1])box(g,0x826449,3.25+k*.275,.253,6.34,.049,.326,.52)
 box(g,0x374f58,3.24,.494,6.3,.301,.032,.211).rotation.y=.32
 box(g,0xf9f1db,3.22,.523,6.328,.297,.028,.208).rotation.y=.17
 batch(g)
 return {g,couch,plant}
}
function girder(p,w,x,m,detail=0,d=16.4){
 // A schematic multiple-cell hollow section. The web layout is illustrative.
 const g=group(p,x,0,0)
 let h=2.5,k=d/2,th=.32
 for(const s of signs)box(g,m,0,s*(1.25-th/2)+1.25,0,w,th,d)
 const webs=[-1,-.50,0,.50,1]
 for(const t of webs){
  const z=t*(k-.27)
  box(g,m,0,1.25,z,w,1.862,.54)
  if(detail)for(const dir of signs){
   if(t===dir)continue
   for(const h2 of signs)box(g,m,0,1.25+.913*h2,z+dir*.249,w,.431,.431).rotation.x=P/4
  }
 }
 if(detail>1){
  for(const dir of signs){
   for(let k=-w/2+1;k<w/2;k+=2.1)for(const y of [.61,1.89])tube(g,0x975036,k,y,dir*(d/2+.006),.042,.012).rotation.x=P/2
   box(g,0x9d4c28,0,.31,dir*(d/2+.006),w,.029,.018)
  }
 }
 batch(g);return g
}
function hexCore(parent,x,z,height,comp=true,makeFoot=true){
 const g=group(parent,x,0,z),walls=group(g),cols=group(g),pads=group(g)
 const wallM=dye(0xa6b5b4),colM=dye(0x38898a),footM=dye(0xa7b6b5)
 // Common lobby, two illustrative shafts and a double flight stair.
 for(const x of [-3.10,-.83,1.441,3.12])box(walls,wallM,x,height*.5,-.16,.24,height,4.68)
 box(walls,wallM,0,height/2,-2.47,6.34,height,.25)
 for(const x of [-2.956,-.828,1.386])box(walls,wallM,x,height*.5,.12,.67,height,.31)
 for(let j=0;j<12;j++){
  const y=(j<6?j*baseY/6:slabY+(j-6)*pitch)
  if(y+.15>height)continue
  box(walls,white,-.9,y+.088,1.12,4.6,.162,2.24)
  if(comp){
   box(walls,0xfef9de,-.878,y+2.719,.11,4.55,.63,.26)
   box(walls,steel,-1.958,y+1.305,.15,1.53,2.40,.14)
   for(let x of [-2.31,-1.6])box(walls,0x8ea5ab,x,y+1.23,.24,.697,2.252,.095)
   box(walls,deep,-.828,y+1.58,.35,.117,.24,.045)
   box(walls,gold,-.828,y+1.66,.38,.081,.027,.012)
   const step=(j<6?baseY/6:pitch)/18
   for(let k=0;k<18;k++)box(walls,0xe1e2ce,k<9?1.98:2.719,y+step*(k+.53),1.57-(k<9?k:17-k)*.354,.723,.178,.356)
   box(walls,white,2.34,y+9*step,-1.98,1.49,.158,.89)
  }
 }
 const lift=group(g,.299,0,-.94)
 box(lift,coral,0,1.27,0,1.747,2.54,1.96)
 box(lift,steel,0,1.235,1,1.51,2.365,.066)
 for(const a of signs)box(lift,0xeca65c,.354*a,1.213,1.05,.684,2.27,.073)
 const rods=[]
 for(let k=0;k<6;k++){
  let a=P/3*k,u=cos(a)*4.89,v=sin(a)*4.89
  const col=tube(cols,colM,u,height/2,v,.782,height)
  rods.push([u,v])
  if(makeFoot){
   box(pads,footM,u,-.69,v,3.57,1.36,3.49)
   box(pads,0xa9b6b0,u,-1.412,v,3.81,.13,3.76)
   box(pads,footM,u,-.019,v,2.11,.28,2.13)
  }
 }
 if(makeFoot)box(pads,footM,0,-.64,0,6.98,1.27,4.88)
 batch(walls);batch(cols);batch(pads)
 return {g,walls,cols,pads,wallM,colM,footM,lift,rods}
}
function cladding(p,j,back,low=false){
 const z=back?-1:1,g=group(p),bal=group(p),inside=group(p)
 const rand=rng(436+j*(back?37:39)+(low?82:0)),fh=low?20/6:pitch
 const glaze=[0x68828b,0x5d777e,0x445e6c,0x48626c,0x52747a,0x455f6c,0x526972,0x3d5666]
 const ledge=0xf3f1e8
 for(let i=0;i<11;i++){
  const x=(i-5)*6.332
  const opaque=i===2||i===8
  const balcony=(!opaque)&&((i===5&&[1,2,4].includes(j))||(i===6&&[4,5].includes(j))||(i===4&&[1,2,3].includes(j))||((i<4||i>6)&&(j+i*2+(back?2:0))%5===1))
  const pieces=4
  for(let k=0;k<pieces;k++){
   let u=x-3.15+(k+.5)*1.575
   let mat=glaze[Math.floor(rand()*glaze.length)]
   box(g,mat,u,fh*.505,7.47*z,1.56,fh-.45,.13)
   if(rand()<.20)box(g,0x829395,u-.42,1.53,7.55*z,.533,2.266,.026)
   box(g,0x303f45,u+.772,fh*.5,7.595*z,.07,fh-.43,.12)
   if(!low)box(g,0xb1babe,u+.76,fh*.5,7.686*z,.023,fh-.43,.049)
  }
  box(g,0x364d55,x,1.039,7.609*z,6.32,.092,.099)
  box(g,0xe8ecde,x+.003,.285,7.68*z,6.334,.19,.45)
  if(i%2===1||i===6)box(g,ledge,x-3.11,fh*.49,7.754*z,.166,fh,.885)
  if(opaque){
   box(g,0xc7cbc8,x,1.46,7.739*z,3.19,2.746,.26)
   box(g,0x526770,x,1.58,7.904*z,2.015,1.75,.05)
   for(let k=0;k<14;k++)box(g,0x9ca7a1,x,.773+.122*k,7.99*z,2.083,.032,.12)
  }
  if(balcony&&(!low||i%2===0)){
   const qx=0,w=6.31
   box(bal,ledge,x+qx,.038,8.94*z,w,.536,2.46)
   for(let y of [.391,1.272])box(bal,0x546164,x+qx,y,10.13*z,w,.059,.056)
   for(let t=0;t<=26;t++)box(bal,0x596968,x+qx-w*.5+w*t/26,.829,10.116*z,.032,.876,.034)
   for(let t of signs){
    box(bal,0x586161,x+qx+t*w*.5,1.265,9.086*z,.05,.058,2.08)
    for(let u=0;u<10;u++)box(bal,0x52666b,x+qx+t*w*.5,.83,(8.133+u*.219)*z,.03,.884,.029)
   }
   if(i%3===0){
    box(bal,0xd0b387,x,.526,9.03*z,2.3,.48,.478)
    for(let n=-2;n<3;n++)mesh(bal,ico,0x66834b,x+n*.397,.856,9.03*z,.32,.347,.271)
   }
  }else if(i===5||i===6){
   for(let y of [.4,1.057])box(g,0xe7eee9,x,y,7.8*z,6.309,.032,.05)
  }
 }
 box(g,ledge,0,.087,7.938*z,69.99,.47,.641)
 box(g,0x99a8a5,0,fh-.222,7.79*z,69.99,.071,.6)
 for(let s of signs){
   const x=s*34.855
   box(g,white,x,fh/2,3.94*z,.303,fh,7.99)
   for(let u=0;u<5;u++){
    let az=(u+.5)*1.542*z
    box(g,glaze[(j*3+u)%8],35.018*s,fh*.51,az,.049,fh-.601,1.539)
    box(g,0x2d3e44,35.083*s,1.09,az,.187,.09,1.539)
    box(g,0x374a50,35.085*s,fh*.514,az+.735*z,.13,fh-.47,.055)
   }
   box(g,0xe7e9e0,35.08*s,.164,3.94*z,.314,.404,7.99)
   box(g,white,35.09*s,1.49,7.44*z,.318,fh,1.12)
  }
 for(let i=1;i<11;i++){
  const x=(i-5.5)*6.332
  box(inside,i%3?0xcabfae:0xb6aa9b,x,fh*.48,3.99*z,.161,fh*.945,7.79)
  box(inside,0xebe9da,x+1.54,fh*.48,.643*z,3.096,fh*.96,.161)
  box(inside,0xe4e1d8,x-1.23,fh*.48,1.865*z,2.51,fh*.94,.14)
 }
 batch(g);batch(bal);batch(inside);return {g,bal,inside}
}

function wing(p,low=false){
 let root=group(p),layers=[],fh=low?20/6:pitch
 for(let j=0;j<6;j++){
  const g=group(root,0,j*fh,0),frame=group(g),slabM=dye(0xe6e6df),pierM=dye(0xe1e2da)
  if(!low){
   box(frame,slabM,0,.113,0,69.94,.226,16.35)
   box(frame,slabM,0,.054,0,69.86,.122,16.389)
   for(const x of [-33,-27,-15.54,-11.66,-6.3,0,6.3,11.66,15.54,27,33]){
    for(const z of [-6.59,0,6.59]){
     box(frame,pierM,x,(fh+.226)/2,z,.588,fh-.226,.588)
    }
   }
   box(frame,0xd8d9d2,0,fh-.164,-6.59,69.93,.328,.56)
   box(frame,0xd8d9d2,0,fh-.164,6.59,69.93,.328,.56)
  }else{
   box(frame,0xdcded7,0,.086,0,69.97,.377,16.39)
  }
  const faces=[cladding(g,j,false,low),cladding(g,j,true,low)]
  if(low){faces[0].inside.visible=faces[1].inside.visible=false;box(frame,0x315462,0,fh/2,0,69.5,fh-.22,14.79)}
  batch(frame)
  layers.push({g,frame,faces,pierM,slabM})
 }
 let roof=group(root,0,6*fh,0)
 box(roof,0xdadcd3,0,.028,0,69.98,.23,16.373)
 for(const z of signs){
  box(roof,white,0,.166,z*8.067,70,.622,.297)
  box(roof,steel,0,.971,z*8.067,69.91,.043,.051)
  for(let j=0;j<69;j++)box(roof,edge,j-34,.703,z*8.06,.033,.527,.033)
 }
 for(const x of signs)box(roof,white,x*34.84,.192,0,.324,.632,16.31)
 if(!low){
  let rng0=rng(1971)
  for(let k=0;k<11;k++){
   let x=k*5.82-29.1
   for(let z of signs){
    box(roof,0x929b81,x,.229,z*5.757,5.683,.28,3.29)
    box(roof,warmGray,x,.195,z*2.146,5.761,.196,3.04)
    for(let n=0;n<4;n++){
     const a=.5+rng0()*.54
     let e=mesh(roof,ico,[0x678266,0x739269,0x8f9a5d][Math.floor(3*rng0())],x+n*1.3-1.92,.493,z*(5+rng0()*1.41),a,.71*a,.84*a)
     e.rotation.y=rng0()*3
    }
   }
  }
  for(const x of signs){
   box(roof,0xf0eee6,x*ax,1.272,-.4,6.75,2.462,5.04)
   box(roof,0xc6ccc5,x*ax,2.57,-.4,7.09,.213,5.41)
   for(let j=0;j<4;j++){
    box(roof,0x879a9d,x*ax-1.8+j*1.16,1.213,2.16,1.01,1.342,.14)
    for(let k=0;k<11;k++)box(roof,0xbac1bc,x*ax-1.8+j*1.16,.663+.11*k,2.29,1.05,.042,.136)
   }
  }
 }
 batch(roof)
 return {root,layers,roof}
}
function structure(s,{detailed=true,heavy=true}={}){
 const base=group(s),below=group(base),upper=group(base),support=group(base),deck=group(upper),girM=dye(0xe0ded0)
 const skins=[],cores=[]
 for(const dir of signs){
  const left=group(below,dir*1.5*ax,0,-ax*.8660254)
  left.rotation.y=dir*P/3
  if(detailed)skins.push(wing(left,true))
  cores.push(hexCore(support,dir*ax,0,topY,heavy,true))
 }
 const beam=girder(deck,70,0,girM,1)
 const house=wing(upper)
 deck.position.y=baseY;house.root.position.y=slabY
 const room=roomset(house.layers[3].g);room.g.position.y=.224
 const turn=(k)=>{
  for(const [i,f]of house.layers.entries()){
   const d=i*fh2
   f.g.position.y=i*pitch+d*k
  }
 }
 const fh2=1.72
 return {base,below,skins,upper,support,cores,deck,girM,beam,house,room,turn}
}
function state(h,x={}){
 const {low=true,cols=1,walls=1,pads=true,cap=1,roof=0,bal=0,front=0,back=0,room=0,inner=0,raise=0,spread=0,
  pier=0,gir=0,col=0,axis=0,foundation=0}=x
 h.below.visible=!!low;h.deck.visible=cap>.0001;h.deck.position.y=baseY
 h.upper.position.y=raise;h.house.root.position.y=slabY;h.house.roof.visible=roof<.978;h.house.roof.position.y=6*pitch+roof*22+spread*1.72*6
 h.room.g.visible=room>.01;h.room.couch.scale.setScalar(max(.001,room))
 h.turn(spread)
 for(const [k,g]of h.house.layers.entries()){
  g.g.visible=true;g.g.scale.y=1;g.g.position.x=0
  tint(g.pierM,0xd9dcd7,0xe87136,pier)
  for(const [i,z] of g.faces.entries()){
   const v=i?back:front,m=i?-1:1
   z.g.visible=v<.98;z.g.position.z=m*42*v;z.bal.visible=bal<.98;z.bal.position.z=m*(v*42+bal*35);z.bal.position.y=bal*2
   z.inside.visible=inner<.98;z.inside.position.z=m*39*inner
  }
 }
 tint(h.girM,0xd9d9cf,0xea722e,gir)
 for(const c of h.cores){
  c.cols.visible=cols>.001;c.cols.scale.y=max(.001,cols);c.walls.visible=walls>.001;c.walls.scale.y=max(.001,walls)
  c.lift.visible=walls>.2;c.lift.position.y=0;c.pads.visible=pads
  tint(c.colM,0xb5bfba,0x008590,col);tint(c.wallM,0xb6bfbc,0x208d94,axis);tint(c.footM,0xb4bdb4,0x13818c,foundation)
 }
}
function stripped(h,x={}){state(h,{low:false,cols:baseY/topY,walls:0,roof:1,bal:1,front:1,back:1,inner:1,col:1,gir:1,...x})}
function terrace(h,remove){
 for(let [i,f]of h.house.layers.entries()){
  let v=sm(.0,.82,remove*5.91-(5-i))
  f.g.position.y=i*pitch+v*55;f.g.visible=v<.996
 }
 h.house.roof.visible=remove<.032
}


// Polygon intersection in the horizontal plane. Only the intersections are coloured.
const rectXZ=(cx,cz,t,l=35,d=8.2)=>[[-l,-d],[l,-d],[l,d],[-l,d]].map(([x,z])=>[cx+cos(t)*x+sin(t)*z,cz+cos(t)*z-sin(t)*x])
function intersect(a,b){
 let out=a
 for(let i=0;i<b.length;i++){
  const [x,y]=b[i],[x2,y2]=b[(i+1)%b.length],test=p=>(x2-x)*(p[1]-y)-(y2-y)*(p[0]-x)
  const input=out;out=[]
  for(let j=0;j<input.length;j++){
   let v=input[(j+input.length-1)%input.length],w=input[j],pv=test(v),pw=test(w)
   if((pv>=0)!==(pw>=0))out.push(blend(v,w,pv/(pv-pw)))
   if(pw>=0)out.push(w)
  }
 }
 return out
}
function polygon(p,points,y,m){
 const sh=new T.Shape(points.map(a=>new T.Vector2(a[0],-a[1])))
 let o=mesh(p,new T.ShapeGeometry(sh),m,0,y,0);o.rotation.x=-P/2;o.castShadow=false;return o
}
function contour(p,pts,y,col,w){
 for(let i=0;i<pts.length;i++){const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length];rod(p,col,[x,y,z],[u,y,v],w)}
}
const flats=signs.map(d=>rectXZ(d*1.5*ax,-ax*.866,d*P/3))
const planeHi=rectXZ(0,0,0),overlaps=flats.map(o=>intersect(planeHi,o))
function stage(){
 const scene=setup(74,0x9cafb3,0xdfe6e8,16,2.1)
 const disk=podium(scene,81,-1.61)
 return {scene,disk}
}
const alertMat=(color)=>flat(color,{depthTest:false,depthWrite:false,transparent:true,opacity:1})
function trace(s,r=.24,head=1.05,colour=0xff8429,overlay=true){
 let g=group(s),border=overlay?alertMat(0x72361d):flat(0x873919),glow=overlay?alertMat(colour):flat(colour)
 let wrap=tube(g,border,0,0,0,r*1.40,1),line=tube(g,glow,0,0,0,r,1)
 let point=mesh(g,needle,border,0,0,0,head*.579,head*1.13,head*.579),tip=mesh(g,needle,glow,0,0,0,head*.486,head,head*.486)
 wrap.renderOrder=110;point.renderOrder=111;line.renderOrder=112;tip.renderOrder=113
 function go(a,b,k,fade=1){
  g.visible=k>.003&&fade>.003
  if(!g.visible)return
  const u=V(...a),v=V(...b).sub(u),L=v.length()*k,h=min(L,head),l=max(.001,L-h*.88)
  g.position.copy(u);g.quaternion.setFromUnitVectors(Y,v.normalize())
  glow.opacity=fade;border.opacity=fade*.72
  line.position.y=wrap.position.y=l/2;line.scale.y=wrap.scale.y=l
  point.position.y=tip.position.y=L-h*.5
  point.scale.y=h*1.11;tip.scale.y=h
  g.scale.set(min(1,L/head),1,min(1,L/head))
 }return {g,go}
}
function towerCrane(p,x,z,ceiling,size,mirror){
 let root=group(p,x,0,z),mast=group(root),turn=group(root,0,ceiling,0)
 const paint=0xe89829,hot=0xcc5621,gray=0x56686d,line=0x33454b
 box(mast,stone,0,.548,0,5.12,1.096,5.12)
 for(const v of signs)for(const u of signs)box(mast,paint,v*.966,ceiling/2,u*.966,.181,ceiling,.181)
 const n=Math.floor(ceiling/2.38)
 for(let i=0;i<n;i++){
  let a=ceiling*i/n,b=a+ceiling/n,k=i%2?1:-1
  for(const d of signs){
   box(mast,paint,0,a,d*.966,2.09,.118,.118);box(mast,paint,d*.966,a,0,.113,.113,2.047)
   rod(mast,paint,[-k*.966,a,d*.966],[k*.966,b,d*.966],.068)
   rod(mast,paint,[d*.966,a,-k*.966],[d*.966,b,k*.966],.068)
  }
 }
 batch(mast)
 tube(turn,gray,0,0,0,1.54,1.21)
 box(turn,paint,0,1.11,0,3.22,1.701,3.22)
 box(turn,paint,-6.2,1.23,0,11.72,.772,2.662)
 for(let k=0;k<5;k++){
  box(turn,0x777d7a,-11.66+k*.81,1.089,0,.745,2.473,2.522)
 }
 for(const d of signs){
  rod(turn,paint,[0,9.24,0],[0,1,d*1.21],.103)
  rod(turn,paint,[0,9.24,0],[d*1.21,1,0],.12)
  box(turn,paint,size*.5,1.69,.97*d,size,.23,.21)
 }
 box(turn,paint,size*.5,3.166,0,size,.211,.24)
 const n2=Math.ceil(size/1.68)
 for(let i=0;i<n2;i++)for(const d of signs){
  const a=i*size/n2,b=a+size/n2
  rod(turn,paint,[a,1.69,d*.963],[(a+b)*.5,3.151,0],.058)
  rod(turn,paint,[b,1.69,d*.963],[(a+b)*.5,3.151,0],.058)
 }
 for(const to of [-11.21,size*.51,size*.93])rod(turn,line,[0,9.22,0],[to,to<0?1.95:3.14,0],.052)
 box(turn,white,.38,1.371,2.27,2.44,2.28,1.621)
 box(turn,0x325869,.788,1.555,2.35,1.753,1.435,1.705)
 box(turn,hot,.485,2.619,2.31,2.61,.18,1.831)
 const trolley=group(turn),lift=group(turn)
 box(trolley,gray,0,1.38,0,1.422,.487,2.2)
 const wires=signs.map(d=>tube(trolley,0x364547,0,0,.247*d,.043,1))
 box(lift,paint,0,.086,0,1.042,1.123,.624)
 for(let d of signs)rod(lift,gray,[0,-.21,0],[d*.91,-2,0],.044)
 const hopper=mesh(lift,new T.CylinderGeometry(1.212,.392,2.13,26),hot,0,-2.971,0)
 tube(lift,paint,0,-2.002,0,1.27,.167)
 tube(lift,gray,0,-4.161,0,.29,.357)
 batch(turn)
 const move=(t,to=[-20,0,0],dist=14)=>{
  const [a,_,b]=to,dx=a-x,dz=b-z
  turn.rotation.y=Math.atan2(-dz,dx)
  trolley.position.x=lift.position.x=Math.min(size-1,Math.hypot(dx,dz))
  lift.position.y=-dist
  for(const m of wires){m.scale.y=dist+1.59;m.position.y=.727-dist*.5}
 }
 return {root,turn,lift,trolley,move}
}
function shoring(p,x,z,H){
 const g=group(p,x,0,z),base=0x96744c,ink=0x6c848d
 for(const d of signs){
  box(g,base,0,.154,d*.939,3.23,.307,.63)
  box(g,ink,0,H-.198,d*.939,3.069,.396,.322)
  for(const v of signs)box(g,ink,v*.972,H/2,d*.939,.122,H,.122)
 }
 for(let j=0;j<6;j++){
  const y=H*j/6,k=H*(j+1)/6
  for(let d of signs){
   box(g,ink,0,y,d*.94,2.05,.117,.147)
   box(g,ink,d*.972,y,0,.117,.117,1.98)
   rod(g,0x879496,[-.972,y,d*.94],[.972,k,d*.94],.049)
   rod(g,0x879496,[.972,y,d*.94],[-.972,k,d*.94],.049)
   rod(g,0x839496,[d*.972,y,-.94],[d*.972,k,.94],.049)
  }
 }
 return batch(g)
}
function casting(parent,xa,xb,id){
 let W=xb-xa,x=.5*(xa+xb),g=group(parent,x,baseY,0)
 const form=group(g),deck=group(g),bars=group(g),m=dye(0xc3c4bd),meshM=0x705546
 let layers=[group(deck),group(deck),group(deck)]
 box(layers[0],m,0,.16,0,W-.018,.32,16.4)
 layers[1].position.y=.32
 for(let z of [-7.93,-3.965,0,3.965,7.93]){
  box(layers[1],m,0,.93,z,W-.018,1.86,.54)
  for(let k of signs){
   for(let j of [0,1])rod(bars,meshM,[-W/2,.495+1.57*j,z+.152*k],[W/2,.495+1.57*j,z+.152*k],.033)
  }
  for(let i=0;i<Math.floor(W/.57);i++){
   let a=i*.57-W/2+.283
   for(let k of signs)rod(bars,meshM,[a,.084,z+k*.173],[a,2.299,z+k*.173],.023)
   box(bars,meshM,a,2.24,z,.043,.043,.41)
  }
 }
 for(let i=0;i<W-.37;i+=.583){
  box(bars,meshM,-W/2+i+.277,.21,0,.041,.041,16.23)
 }
 for(let z=-7.76;z<=7.87;z+=.592)box(bars,meshM,0,.15,z,W-.02,.054,.056)
 layers[2].position.y=2.18
 box(layers[2],m,0,.16,0,W-.018,.32,16.4)
 box(form,0xad7b40,0,-.129,0,W,.257,17.688)
 for(let v of [-7.33,-3.577,0,3.577,7.33]){
  box(form,0x53666c,0,-.51,v,W,.57,.286)
  box(form,0x485a67,0,-.813,v,W,.128,.605)
 }
 for(let d of signs){
  box(form,0xf4ac33,0,.136,d*8.556,W,.67,.206)
  for(let j=0;j<=W-.42;j+=1.38)box(form,0xd49523,-W*.5+j+.233,.687,8.74*d,.081,1.509,.081)
  box(form,0xd47b15,0,1.394,d*8.74,W,.084,.096)
  box(form,0xc76f1b,0,-.577,d*8.732,W,.096,.151)
 }
 batch(form);batch(bars);batch(layers[1])
 const update=(progress,show,hot=0,peel=0,shut=0,unbuild=false)=>{
  g.visible=progress>0||show>.001
  form.visible=show>.001;form.position.y=-2.13*(1-show);form.scale.x=max(.001,show)
  bars.visible=progress<.92&&progress>.039&&!unbuild
  bars.scale.y=max(.001,sm(.037,.165,progress))
  for(let j=0;j<3;j++){
   const k=sm([.12,.39,.783][j],[.4,.80,.995][j],progress)
   layers[j].scale.y=max(.001,k);layers[j].visible=k>.001
  }
  tint(m,0xb7b9b3,0xf07932,hot)
  g.position.y=baseY+peel;g.position.z=shut
 }
 return {g,x,W,id,form,deck,bars,m,layers,update}
}
factories.build=()=>{
 const {scene,disk}=stage(),h=structure(scene,{detailed:false,heavy:true})
 const rigs=group(scene),cases=group(scene),mach=group(scene)
 const cranes=[towerCrane(mach,-42,-15.8,37,44,false),towerCrane(mach,42,-17.8,39,44,true)]
 const corePart=5.95,inside=ax-corePart,outside=ax+corePart,gap=7.011
 const supports=[]
 for(const x of [-32.2,-10.275,0,10.275,32.2])for(const z of [-5.8,5.8]){
  supports.push({x,z,g:shoring(rigs,x,z,19.138)})
 }
 const pours=[
  casting(cases,-outside,-inside,0),casting(cases,inside,outside,0),
  casting(cases,-35,-outside,1),casting(cases,-inside,-gap,1),
  casting(cases,gap,inside,1),casting(cases,outside,35,1),
  casting(cases,-gap,gap,2)]
 const line=group(scene),arr=signs.map(()=>trace(line,.125,.848,0xf0882f))
 const baseArrow=trace(line,.171,1.09,0x00a3ac)
 const pressure=signs.map(()=>trace(scene,.16,1.08))
 const coreRise=group(scene),mastRefs=[]
 for(const k of signs){
  const cols=group(coreRise,k*ax,baseY,0);mastRefs.push(cols)
  for(const [x,z]of h.cores[0].rods){
   for(let i=0;i<8;i++)tube(cols,0x8c5a3b,x+.61*cos(P*i/4),.756,z+.61*sin(P*i/4),.041,1.521)
  }
  batch(cols)
 }
 const frame=t=>{
  const reverse=t<201.09,close=t>=201.09&&t<217.74,
   a=sm(186.67,190.21,t),b=sm(190.41,192.74,t),s=sm(201.25,203.61,t),
   center=sm(206.71,210.38,t),side=sm(210.32,215.16,t),joint=sm(226.84,230.74,t),
   unbrace=sm(230.65,233.03,t),finish=sm(230.45,234.95,t)
  const coreHigh=baseY/topY
  const H=reverse?1-a:finish
  state(h,{low:false,pads:true,walls:coreHigh*.985+H*(1-coreHigh*.985),cols:coreHigh+H*(1-coreHigh),col:1,gir:1,cap:0})
  h.room.g.visible=false
  h.house.root.visible=H>.011
  const ceil=reverse?1-sm(186.35,187.37,t):sm(233.9,235.05,t)
  h.house.roof.visible=ceil>.007;h.house.roof.position.y=6*pitch+35*(1-ceil)
  // Reverse view is the exploded explanatory model. In the forward view the floors form upwards.
  for(const [j,L] of h.house.layers.entries()){
   const grow=reverse?1-sm(186.83+(5-j)*.447,187.77+(5-j)*.447,t):sm(230.61+j*.52,231.59+j*.52,t)
   L.g.visible=grow>.002
   L.g.scale.y=reverse?1:max(.001,grow)
   L.g.position.y=j*pitch+(reverse?43*(1-grow):0)
  }
  const brig=reverse?sm(189.9,192.15,t):s
  coreRise.visible=!reverse&&center<.86
  for(const o of supports){
   const lift=(reverse?brig:sm((o.x===0?222.65:202.6),(o.x===0?225.06:206.05),t))*(1-unbrace)
   o.g.visible=lift>.003;o.g.scale.y=max(.001,lift)
  }
  for(const [j,p]of pours.entries()){
   const mid=p.id===2,base=p.id===0
   const fwd=base?center:mid?joint:side
   const form0=base?sm(205.57,207.67,t):mid?sm(224.41,226.89,t):sm(209.88,211.66,t)
   const hot=reverse?(mid?sm(189.48,190.35,t):.26+sm(192.89,195.89,t)*.55):
     base?sm(207.54,210.39,t)*sm(212.96,210.38,t):mid?sm(227.29,229.32,t):env(211.22,221.74,t,1.43)
   const amount=reverse?mid&&b>.98?0:1:fwd
   const panel=reverse?(mid?0:brig*.95):form0*(1-unbrace)
   p.update(amount,panel,hot+unbrace*(1-hot),reverse&&mid?b*39:0,reverse&&mid?b*21:0,reverse)
  }
  mach.visible=!reverse&&t<230.65
  for(const [i,c]of cranes.entries()){
   const j=i===0?-1:1
   const aimAt=sm(209.74,212.01,t)*-6.55+sm(215.31,220.7,t)*14.54-sm(222.21,226.74,t)*25.75
   const off=sm(205.12,208.55,t)*7.17-sm(210,211.62,t)*6.84+sm(212.24,214.28,t)*6.37-sm(215.31,217.96,t)*6.67+sm(225.26,228.47,t)*7-sm(229.16,230.76,t)*7.13
   c.move(t,[j*(ax+aimAt),0,-2.96+4.2*sin(t*.815+i*.718)],4.07+off*.746+1.6*i)
   c.root.position.y=0
  }
  line.visible=t>211.71&&t<218.02
  for(const [j,dir]of signs.entries()){
   arr[j].go([-ax+dir*.68,25.65,2.79],[-ax+dir*13.76,25.65,2.79],sm(211.76,214.22,t),sm(217.98,216.89,t))
   pressure[j].go([dir*ax,24.02,5.09],[dir*ax,14.98,5.09],sm(220.63,222.92,t),sm(226.66,224.96,t))
  }
  baseArrow.go([-ax,17.71,7.66],[-ax,19.97,7.66],sm(212,214,t),sm(217.98,216.89,t))
  if(reverse){
   const u=sm(185,191.77,t),v=smooth(194.27,201.12,t)
   orbit([0,21.64-u*6.41+v*4.85,0],115-u*15.8-v*41,-19+u*23+v*16,17.17-u*11.7+v*12.89,29.7)
  }else if(close){
   const u=smooth(201.56,207.82,t),k=sm(208.8,215.85,t)
   orbit([-12.35-u*8.68,17.7+u*2.36,1.1],96.74-43.05*u+9.3*k,-21+44*lr(201.09,217.74,t),30.52-u*8.8+6.21*k,31.3)
  }else{
   const k=sm(217.74,224.95,t),m=smooth(225,229.92,t)
   orbit([0,17.77+k*1.6+finish*1.3,0],125-27*k+24*m,(t<230.65?20-31*k+9*m:-14+finish*16),(t<230.65?19.6-2.24*k-7.85*m:22.2-14*finish),31.4)
  }
  return {h,reverse,close,pours,supports,joint,finish,b,center,side,ax}
 }
 return {scene,frame}
}

// An independent frame evaluator for the public study model. It has no clock or mutable simulation state.
function inspection(){
 const {scene}=stage(),h=structure(scene,{detailed:true,heavy:true})
 const rails=group(scene),left=[-1,1].map((s,i)=>trace(rails,.223,1.78,0xff862a)),
  span=signs.map(()=>trace(rails,.253,1.78,0xffedaf)),poles=signs.map(()=>trace(rails,.264,1.97,0xffad4c)),
  floor=signs.map(()=>trace(rails,.176,1.37,0xfa8733)),start=trace(rails,.185,1.37,0xf6802c)
 const circle=signs.map(d=>ring(rails,flat(0xf28839),ax*d,.203,0,7.08,7.41))
 function frame(kind,t){
  if(kind===0){
   const step0=sm(.031,.291,t),facade=sm(.306,.524,t),interior=sm(.527,.785,t),out=sm(.772,1,t)
   rails.visible=false
   state(h,{low:step0<.998,col:step0,walls:1-.999*interior,cols:1-(1-baseY/topY)*out,room:1,roof:facade,gir:sm(.58,.809,t)})
   h.upper.position.y=3.1*step0*(1-interior)
   for(const [i,g]of h.skins.entries())g.root.position.y=-step0*23
   for(let [i,f]of h.house.layers.entries()){
    for(let [j,face]of f.faces.entries()){
     let dir=j?1:-1
     face.bal.position.z=-dir*18*facade;face.bal.position.x=dir*125*pow(facade,3.4);face.bal.visible=facade<.978
     face.g.position.z=-dir*7.4*facade;face.g.position.x=dir*135*pow(facade,5);face.g.visible=facade<.975
     face.inside.position.z=-dir*9*interior;face.inside.position.x=dir*135*pow(interior,3);face.inside.visible=interior<.983
    }
    f.g.position.y=i*pitch+(i*.89)*facade*(1-out)
    tint(f.slabM,0xe3e3d8,0xd6dbd2,step0)
   }
   h.house.roof.position.y=6*pitch+facade*45
   return
  }
  stripped(h,{room:1,gir:sm(.41,.56,t),col:sm(.67,.79,t),foundation:sm(.86,.99,t)})
  rails.visible=true
  for(const g of h.house.layers){
   for(const face of g.faces)for(const sub of [face.g,face.bal,face.inside])sub.visible=false
   g.g.position.y=h.house.layers.indexOf(g)*pitch
  }
  const y=slabY+3*pitch+.117
  tint(h.house.layers[3].slabM,0xe4e5dd,0xf8af62,sm(.021,.155,t)*sm(.52,.335,t))
  start.go([3.10,y+4.48,6.96],[3.10,y+1.02,6.96],sm(-.083,.107,t))
  for(let i=0;i<2;i++){
   const dir=i?1:-1,x=i?6.3:0,X=ax*dir
   floor[i].go([3.1,y,7.16],[x,y,7.16],sm(.051,.174,t))
   left[i].go([x,y,7.22],[x,baseY+1.25,7.22],sm(.17,.423,t))
   span[i].go([x,baseY+1.25,8.41],[X,baseY+1.25,8.41],sm(.419,.714,t))
   poles[i].go([X,baseY+1.25,8.41],[X,.23,8.41],sm(.673,.974,t))
   circle[i].visible=t>.903
  }
 }
 return {scene,frame}
}
function createStudy(){
 let first,erect
 function render(kind,k,yaw,tilt,zoom){
  let obj
  if(kind===2){
   obj=erect??=factories.build()
   let v=k<=.25?mix(203.93,209.975,k*4):k<=.5?mix(209.975,216.98,k*4-1):k<=.75?mix(217.92,230.561,k*4-2):mix(230.561,235.32,k*4-3)
   obj.frame(v)
  }else{
   obj=first??=inspection()
   obj.frame(kind,k)
  }
  const d=(kind===2?136:kind===0?128:115.75)/zoom
  const a=kind===2?20.49:kind===1?19.52:20.6
  orbit([0,a,0],d,yaw,tilt,30.2)
  draw(obj.scene)
 }
 return render
}

const display=createStudy()
return {canvas:r.domElement,render(kind,t,a,b,z=1){
 display(kind,t,a,b,z)
 const gl=r.getContext()
 if(gl.isContextLost()||gl.getError())throw Error('3D rendering unavailable')
}}
}
