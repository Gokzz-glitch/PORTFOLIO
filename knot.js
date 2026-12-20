// Samples on a tube around a trefoil curve. The tangent and binormal
// provide a local frame for each circular section.
function trefoil(canvas) {
  const {sin,cos,hypot,PI} = Math, tau=PI*2;
  const ctx=canvas.getContext('2d'), N=440, M=88, points=[];
  const curve=t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.12*sin(3*t)];
  for(let i=0;i<N;i++){
    const t=i*tau/N, [x,y,z]=curve(t),[x2,y2,z2]=curve(t+0.0001);
    const dx=x2-x,dy=y2-y,dz=z2-z,h=hypot(dx,dy),l=hypot(h,dz);
    for(let j=0;j<M;j++){
      const a=j*tau/M+3*t, u=cos(a),v=sin(a);
      const nx=-u*dy/h-v*dz*dx/(h*l),ny=u*dx/h-v*dz*dy/(h*l),nz=v*h/l;
      const r=.735+.05*cos(6*t);
      points.push({x:x+r*nx,y:y+r*ny,z:z+r*nz,nx,ny,nz,band:j%11===0});
    }
  }
  const colors=Array.from({length:256},(_,i)=>{
    const f=i/255;
    return 'rgb('+Math.round(21+151*f**3)+','+Math.round(53+188*f)+','+Math.round(187+68*Math.min(1,2.2*f))+')';
  });
  const depth=new Float32Array(600*600);
  return (yaw=.21, pitch=-.32, roll=.28)=>{
    const ca=cos(yaw),sa=sin(yaw),cb=cos(pitch),sb=sin(pitch),cr=cos(roll),sr=sin(roll);
    const unit=canvas.width/600;
    ctx.setTransform(unit,0,0,unit,0,0);
    ctx.clearRect(0,0,600,600);
    depth.fill(-10);
    for (const p of points) {
      const x=p.x*ca+p.z*sa,z=p.z*ca-p.x*sa,y=p.y*cb-z*sb;
      p.d=z*cb+p.y*sb;
      const scale=73*(1+p.d*.042);
      p.u=300+scale*(x*cr-y*sr);
      p.v=300+scale*(x*sr+y*cr);
      const nx=p.nx*ca+p.nz*sa,nz=p.nz*ca-p.nx*sa,ny=p.ny*cb-nz*sb;
      p.face=nz*cb+p.ny*sb;
      p.light=-.34*nx-.70*ny+.46*p.face;
      const k=Math.round(p.u/4)+150*Math.round(p.v/4);
      p.k=k;
      if(p.d>depth[k])depth[k]=p.d;
    }
    ctx.globalCompositeOperation='lighter';
    for(const p of points){
      const diff=depth[p.k]-p.d;
      const bright=Math.max(0,Math.min(1,.34+.33*p.light+.19*p.d+.15*(1-Math.abs(p.face))));
      const sz=(p.band?2.2:1.68)*(.88+.48*bright);
      ctx.globalAlpha=(diff>.45?.10:p.face<0?.25:.85)*(.48+.52*bright)*(p.band?1.32:1);
      ctx.fillStyle=colors[Math.round(255*bright)];
      ctx.fillRect(p.u,p.v,sz,sz);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  };
}

// Controls are event driven. A still point cloud costs no animation frames.
const canvas=document.querySelector('#cloud');
if (canvas && canvas.getContext('2d')) {
  const draw=trefoil(canvas);
  let yaw=.21,pitch=-.32,scheduled=false,drag=null;
  function render(){
    scheduled=false;
    draw(yaw,pitch);
  }
  function rotate(dx,dy){
    yaw+=dx;
    pitch+=dy;
    if(!scheduled){scheduled=true;requestAnimationFrame(render)}
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
    const k=4/canvas.clientWidth;
    rotate((e.clientX-drag.x)*k,(drag.y-e.clientY)*k);
    drag={x:e.clientX,y:e.clientY};
  };
  canvas.onlostpointercapture=()=>drag=null;
  function reset(){yaw=.21;pitch=-.32;rotate(0,0)}
  canvas.ondblclick=reset;
  document.querySelector('#reset').onclick=reset;
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[.16,0],ArrowLeft:[-.16,0],ArrowUp:[0,.16],ArrowDown:[0,-.16]}[e.key];
    if(delta){e.preventDefault();rotate(...delta)}
    if(e.key==='Home')reset();
  };
  render();
}
