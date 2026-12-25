// Curved foam body and a separately swept, woven strap. WebGL is optional.
function mount(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return;
  const program=gl.createProgram();
  function shader(type,src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
    gl.deleteShader(sh);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position,normal;
    attribute vec2 uv;
    uniform vec2 angle;
    varying vec3 n;
    varying vec2 v;
    void main(){
      float a=angle.x, b=angle.y;
      mat3 rot=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))
              * mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
      vec3 p=rot*position;
      float z=1.-p.z*.14;
      gl_Position=vec4((p.x+.12*p.y)*.86,(p.y-.14*p.x)*1.58,-p.z*.6,z);
      n=rot*normal;
      v=uv;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 n;
    varying vec2 v;
    void main(){
      vec3 N=normalize(n);
      vec3 L=normalize(vec3(-.25,.84,.72));
      float light=.48+.51*max(0.,dot(N,L));
      float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),15.);
      bool strap=v.y>1.5;
      float stitch=step(.51,fract(110.*v.x))*step(.91,sin(v.y*12.566));
      float thread=sin(850.*v.x)*sin(125.*v.y);
      vec3 red=strap?vec3(.69,.065,.09):vec3(.94,.085,.12);
      gl_FragColor=vec4(red*(light+thread*.025)+vec3(.18,.12,.1)*spec+vec3(.17)*stitch,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const pts=[],idx=[];
  function sweep(count,sides,point){
    const base=pts.length/8;
    for(let i=0;i<=count;i++)for(let j=0;j<=sides;j++){
      pts.push(...point(i/count,j/sides));
      if(i<count && j<sides){
        const a=base+i*(sides+1)+j,b=a+sides+1;
        idx.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  const tau=Math.PI*2;
  sweep(140,32,(u,v)=>{
    const x=(u-.5)*1.88,y=.086-.15*x*x,r=Math.max(.001,Math.sqrt(1-Math.pow(Math.abs(x)/.94,24)));
    const a=Math.cos(v*tau),b=Math.sin(v*tau);
    return [x,y+.127*r*a,.091*r*b,.3*x*a+Math.sign(x)*Math.pow(Math.abs(x)/.94,23)/r,a,b,u,v];
  });
  sweep(180,12,(u,v)=>{
    const x=.94*Math.cos(Math.PI*u),y=-.05-.35*Math.sin(Math.PI*u)+.07*Math.sin(3*tau*u);
    const dx=-.94*Math.PI*Math.sin(Math.PI*u),dy=-.35*Math.PI*Math.cos(Math.PI*u)+.21*tau*Math.cos(3*tau*u);
    const len=Math.hypot(dx,dy),a=Math.cos(tau*v),b=Math.sin(tau*v);
    return [x-.033*dy*a/len,y+.033*dx*a/len,.16*Math.sin(tau*u)+.009*b,-dy*a/len,dx*a/len,b,u,v+2];
  });
  const buffers=[gl.createBuffer(),gl.createBuffer()];
  gl.bindBuffer(gl.ARRAY_BUFFER,buffers[0]);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[1]);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  for(const [name,size,offset] of [['position',3,0],['normal',3,12],['uv',2,24]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);
  }
  const angle=gl.getUniformLocation(program,'angle');
  gl.enable(gl.DEPTH_TEST);
  let frame=0,visible=false,turn=0,target=0,tilt=0,mouse=0;
  function paint(){
    frame=0;
    if(document.hidden||!visible)return;
    const rect=canvas.getBoundingClientRect();
    const w=Math.min(1728,Math.round(rect.width*Math.min(devicePixelRatio,1.6)));
    if(w!==canvas.width){canvas.width=w;canvas.height=Math.round(w/2);}
    gl.viewport(0,0,canvas.width,canvas.height);
    target=Math.max(-.42,Math.min(.42,(rect.top+rect.height/2)/innerHeight-.5));
    turn+=(target-turn)*.09;
    tilt+=(mouse-tilt)*.08;
    gl.uniform2f(angle,turn,tilt+.24);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    canvas.classList.add('painted');
    if(Math.abs(target-turn)+Math.abs(tilt-mouse)>.001)queue();
  }
  const queue=()=>{if(!frame && visible && !document.hidden)frame=requestAnimationFrame(paint)};
  const events=new AbortController();
  const opts={passive:true,signal:events.signal};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue()});
  observer.observe(canvas);
  window.addEventListener('scroll',queue,opts);
  window.addEventListener('resize',queue,opts);
  document.addEventListener('visibilitychange',queue,opts);
  canvas.addEventListener('pointermove',e=>{mouse=e.offsetY/canvas.clientHeight-.5;queue()},opts);
  canvas.addEventListener('pointerleave',()=>{mouse=0;queue()},opts);
  function cleanup(){
    events.abort();observer.disconnect();cancelAnimationFrame(frame);
    canvas.classList.remove('painted');
    buffers.forEach(buffer=>gl.deleteBuffer(buffer));
    gl.deleteProgram(program);
  }
  canvas.addEventListener('webglcontextlost',cleanup,opts);
  window.addEventListener('pagehide',cleanup,opts);return cleanup;
}
