/* Torre offshore sob ondas regulares, com a água cortada até o fundo. Simulação de origem: torre-offshore-lamec.html, do LAMEC.
   Modelo didático: onda regular e resposta de flexão em um modo, em regime permanente. A flecha está amplificada. */
SIM.registra('torre', ({ L: TX }) => {
  const TAU=Math.PI*2, ink='#063e51';
  const co=Math.cos(.443),si=Math.sin(.443),e=.35;
  const deck=308,H=398,L=367,D=180,sea=174,amp=32;
  const palette=['#2867a8','#227fb4','#199dad','#22b8ad','#51d9b8','#add867','#e6d643','#f4ac30','#ef7134','#ed4944'];
  const clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const tint=(hex,k)=>{let a=parseInt(hex.slice(1),16);return 'rgb('+[a>>16,(a>>8)&255,a&255].map(v=>Math.round(clip(k*v,0,255))).join(',')+')'};
  const noise=(i,j,t=0)=>{const v=Math.sin(i*127.1+j*311.7+t*193.77)*43758.5453;return v-Math.floor(v)};
  const P=(x,z,h)=>[500+x*co+z*si,461+e*(z*co-x*si)-h];
  let c,theta,tip;
  function path(points){
   c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j])
  }
  function poly(points,color,stroke=color,width=.65){
   path(points);c.closePath();c.fillStyle=color;c.fill();if(width){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function line(points,color,width=1){
   path(points);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function elevation(x,z){
   return sea+amp*Math.cos(TAU*x/370-theta)
  }
  function water(x,z){return P(x,z,elevation(x,z))}
  function slab(){
   const nx=4,nz=2;
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const vertex=(a,b)=>P(L*(2*a/nx-1),D*(2*b/nz-1),0);
    const a=vertex(i,j),b=vertex(i+1,j),d=vertex(i,j+1),f=vertex(i+1,j+1);
    poly([a,b,d],tint('#476c7e',.91+.18*noise(i,j)));
    poly([d,b,f],tint('#476c7e',.91+.18*noise(i,j,2)))
   }
   // Faces posteriores do bloco de água.
   for(let side of [0,1]){
    const pos=s=>side?[L,D*(2*s-1)]:[L*(2*s-1),-D];
    const edge=side?[water(...pos(0)),water(...pos(1))]:seaGrid[0];
    poly([...edge,P(...pos(1),0),P(...pos(0),0)],side?'#13537b':'#155f87')
   }
  }
  function face(){
   for(let side of [0,1]){
    const pos=s=>side?[L*(2*s-1),D]:[-L,D*(2*s-1)];
    const edge=side?seaGrid[nz]:[water(...pos(0)),water(...pos(1))];
    const outline=[...edge,P(...pos(1),0),P(...pos(0),0)];
    poly(outline,side?'#0878ae66':'#064d829e', '#61c5dc35',1.1);
    line(edge,'#5ce2cf',2.6)
   }
  }
  // Coordenadas e conectividade constantes ao longo do ciclo.
  const nx=18,nz=5;
  const seaGrid=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
   const x=L*(2*(i+(i===0||i===nx||j===0||j===nz?0:.25*(noise(i,j)-.5)))/nx-1);
   const z=D*(2*(j+(j===0||j===nz?0:.36*(noise(i,j,4)-.5)))/nz-1);
   const p=P(x,z,sea);
   p.level=p[1];p.phase=TAU*x/370;
   return p
  }));
  function moveWater(){
   for(const row of seaGrid)for(const p of row)p[1]=p.level-amp*Math.cos(p.phase-theta)
  }
  function surface(){
   function facet(a,b,d,rand){
    const ang=(a.phase+b.phase+d.phase)/3-theta;
    const t=clip(.5+.365*Math.cos(ang)-.20*Math.sin(ang)+.21*(rand-.5));
    const color='rgb('+[Math.round(10+46*t),Math.round(120+83*t),Math.round(148+39*t)]+')';
    poly([a,b,d],color,'#115f765e',.85)
   }
   let prev=seaGrid[0];
   for(let j=1;j<=nz;j++){
    const row=seaGrid[j];
    for(let i=0;i<nx;i++){
     const [a,b,f,d]=[prev[i],prev[i+1],row[i+1],row[i]];
     if(noise(i,j,5)<.5){facet(a,b,d,noise(i,j));facet(d,b,f,noise(i,j,1))}
     else{facet(a,b,f,noise(i,j));facet(a,f,d,noise(i,j,1))}
    }
    prev=row
   }
  }
  const modal=h=>{let s=h/H;return s*s*(3-s)/2};
  const deflection=h=>tip*modal(h);
  const slope=h=>tip*1.5*(h/H)*(2-h/H)/H;
  function joint(h,r,t,off=0){
   // Seções normais à linha média deformada.
   const a=Math.atan(slope(h)),dx=r*Math.cos(t);
   return P(deflection(h)+dx*Math.cos(a)+off*Math.sin(a),r*Math.sin(t),h-dx*Math.sin(a)+off*Math.cos(a))
  }
  const count=8;
  function rim(h,r,off=0){return Array.from({length:count},(_,i)=>joint(h,r,TAU*i/count+.443,off))}
  function lit(i){return .86+.16*Math.cos(TAU*(i+.5)/count-2.207)}
  function shell(h,r,low,high,paint,top=null){
   const base=rim(h,r,low),up=rim(h,r,high);
   for(let i=0;i<count;i++){
    const j=(i+1)%count,t=(i+.5)*TAU/count;
    if(Math.sin(t)<0)continue;
    poly([base[i],base[j],up[j],up[i]],tint(paint,lit(i)))
   }
   if(top)poly(up,top)
  }
  function shaft(start=0){
   const rings=12;
   let bottom=rim(start,32-6*start/H);
   for(let j=0;j<rings;j++){
    const h=(j+1)*H/rings;
    if(h<=start)continue;
    const up=rim(h,32-6*h/H);
    for(let i=0;i<count;i++){
     const k=(i+1)%count;
     const a=bottom[i],b=bottom[k],d=up[i],f=up[k];
     if(Math.sin((i+.5)*TAU/count)<0)continue;
     const tris=(i+j)%2?[[a,b,d],[d,b,f]]:[[a,b,f],[a,f,d]];
     tris.forEach((tri,m)=>{
      const q=Math.abs(deflection(h-H/rings*(m?.33:.67)))/68;
      const v=Math.round(clip(q**.78*9.7+1.8*(noise(i,j,m)-.5),0,9));
      poly(tri,tint(palette[v],lit(i)+.06),ink,.92)
     })
    }
    bottom=up
   }
  }
  function platform(){
   shell(deck,66,-10,0,'#d8e7ea','#f3f7ee')
  }
  function cap(){
   poly(rim(H,26),'#f6f9ef')
  }
  // Linha de interseção da superfície livre com a face visível da torre.
  function contact(){
   const pts=[];
   for(let i=0;i<=4;i++){
    const t=.443+i*Math.PI/4;
    let h=sea;
    for(let it=0;it<6;it++){
     const dx=(32-6*h/H)*Math.cos(t),a=Math.atan(slope(h));
     h=elevation(deflection(h)+dx*Math.cos(a),0)+dx*Math.sin(a)
    }
    pts.push(joint(h,32-6*h/H,t))
   }
   return pts.reverse()
  }
  function render(context,phase){
   c=context;theta=TAU*phase;
   // Solução harmônica em regime permanente, normalizada pelo pico.
   // Defasagem do oscilador com razão de frequências r e amortecimento zeta.
   const r=.91,zeta=.095,lag=Math.atan2(2*zeta*r,1-r*r);
   tip=68*Math.cos(theta-lag);
   c.lineJoin='round';c.lineCap='round';
   moveWater();slab();surface();
   const seam=contact(),edge=[[310,seam[0][1]],...seam,[700,seam.at(-1)[1]]];
   c.save();
   path([...edge,[700,600],[310,600]]);c.closePath();c.clip();
   c.globalAlpha=.78;shaft();
   c.restore();face();
   c.save();
   path([[310,0],[700,0],...edge.reverse()]);c.closePath();c.clip();
   shaft();c.restore();
   line(seam,'#86eadc',1.65);
   c.save();c.setLineDash([5,6]);line([P(0,0,H+10),P(0,0,sea+amp*Math.cos(theta))],'#b8e5ea98',1.55);c.restore();
   platform();
   shaft(deck);cap()
  }
  const ONDAS = 4;        // quantas ondas passam enquanto o slider vai de uma ponta à outra
  return {
    rotulo: TX('Tempo', 'Time'), inicio: .034, ciclo: 26, volta: 'emenda', vista: [1000, 606],
    legenda: TX('Torre presa no fundo do mar. A onda passa e a torre se curva. A linha tracejada é a posição de repouso, e as cores mostram o quanto cada trecho saiu do lugar.', 'Tower fixed to the seabed. The wave passes and the tower bends. The dashed line is the rest position, and colours show how far each part has moved.'),
    escala: { rotulo: TX('Deslocamento', 'Displacement'), de: '0', ate: TX('Máx.', 'Max.'), cores: palette },
    leitura: t => { const f = Math.cos(TAU * t * ONDAS - Math.atan2(2 * .095 * .91, 1 - .91 * .91)); return Math.abs(f) < .25 ? TX('A torre passa pela posição de repouso', 'The tower passes its rest position') : f > 0 ? TX('A torre se curva para a frente', 'The tower bends forward') : TX('A torre se curva para trás', 'The tower bends back') },
    desenha: (c, t) => render(c, t * ONDAS % 1)
  };
});
