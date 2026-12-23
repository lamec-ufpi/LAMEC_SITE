/* Vibração no solo vista de cima, com muros de gabião. Simulação de origem: ondas-gabioes.html, do LAMEC.
   Método das imagens e soma de fasores, só com reflexões de primeira ordem: cada muro deixa passar metade da amplitude.
   As frentes azuis são a onda resultante; os arcos finos em laranja são a parte que volta. */
SIM.registra('ondas', ({ num, L: TX }) => {
  const blue='#50beff',orange='#f6a044',TAU=Math.PI*2;
  let ctx,feito='',n=2,w,h,x0,x1,y,bar,centers,wallLayer,size,lambda;
  let time=.875;
  const gain=.5,reflection=.48,duration=1.6;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ramp=x=>{const t=clamp(x);return t*t*(3-2*t)};
  function layout(c){
   // refaz tamanhos e desenha os muros uma vez só, enquanto a tela e o número de muros não mudam
   ctx=c;const e=c.getTransform(),chave=[w,h,n,e.a].join();if(chave===feito)return;feito=chave;
   x0=.07*w;x1=.886*w;y=h*.5;size=Math.min(1.35,Math.max(.63,w/859));
   bar=Math.max(11,.0295*w);lambda=.074*w;
   centers=Array.from({length:n},(_,i)=>w*(.4775+(i-(n-1)/2)*.109));
   wallLayer=document.createElement('canvas');wallLayer.width=Math.round(w*e.a);wallLayer.height=Math.round(h*e.a);
   const g=wallLayer.getContext('2d');g.setTransform(e.a,0,0,e.a,0,0);
   centers.forEach((u,i)=>gabion(g,u,i))
  }
  function poly(c,pts,fill,line,width=1){
   c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fillStyle=fill;c.fill();
   if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  // Malha triangular fixa durante a propagação
  function gabion(c,x,i){
   let seed=19+i*173;const random=()=>((seed=seed*16807%2147483647)/2147483647);
   const palette=['#2975a9','#21899c','#21acaa','#48cfae','#6bd5ac','#dcd248','#f0ae32','#ea8432','#ed5346'];
   const H=.81*h,top=y-H/2,rows=2*Math.round(H/(bar*1.55)),left=x-bar/2;
   let prev;
   for(let r=0;r<=rows;r++){
    const t=top+r*H/rows;
    const row=[[left,t],[left+bar*(.34+.32*random()),t+((r%2)?bar*(random()-.5)*.58:0)],[left+bar,t]];
    if(prev)for(let k=0;k<2;k++){
     const a=prev[k],b=prev[k+1],d=row[k],e=row[k+1];
     for(let tri of (random()<.5?[[a,b,d],[b,d,e]]:[[a,b,e],[a,d,e]])){
      const heat=1-Math.abs((r-.5)/rows*2-1);
      const v=Math.round(Math.max(0,Math.min(8,heat*6.8+4.5*(random()-.5))));
      poly(c,tri,palette[v],'#0c5361',.85)
     }
    }
    prev=row
   }
   c.strokeStyle='#063846';c.lineWidth=1.4;c.strokeRect(left,top,bar,H);
   for(let j=2;j<rows;j+=2){c.beginPath();c.moveTo(left,top+j*H/rows);c.lineTo(left+bar,top+j*H/rows);c.stroke()}
  }
  function disc(x,r,fill){
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill()
  }
  function ring(x,r,color,width){
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  // Vista superior. Comprimentos em pixels. O slider mede o avanço da primeira
  // frente em frações da largura. A fonte emite uma crista a cada comprimento de onda.
  // Métodos das imagens e superposição de fasores. Só reflexões de primeira ordem.
  // Não há perturbação aleatória: sem retorno, o raio da crista permanece r.
  function fronts(zone,r,lead){
   const lo=centers[zone-1]??0,hi=centers[zone]??w;
   if(r<lo-x0-bar||r>Math.hypot(Math.max(hi-x0,x0),y)+bar)return;
   const strength=gain**zone, k=TAU/lambda;
   const extent=r>y+bar?Math.asin((y+bar)/r):Math.PI;
   const steps=Math.max(48,Math.ceil(2*r*extent/1.75));
   const weight=ramp((r-10*size)/(10*size));
   if(!weight)return;
   ctx.lineWidth=Math.max(1.1,(1.05+3.05*strength)*size);
   ctx.strokeStyle=blue;
   ctx.globalAlpha=weight*[1,.65,.39,.22][zone];
   ctx.beginPath();
   let inPath=false;
   for(let i=0;i<=steps;i++){
    const angle=(i/steps*2-1)*extent,dx=Math.cos(angle),dy=Math.sin(angle);
    const px=x0+r*dx, py=r*dy;
    if(px<lo-bar||px>hi+bar||Math.abs(py)>y+bar){inPath=false;continue}
    // Atraso de cada imagem em relação à crista circular não perturbada.
    // A onda refletida por um muro mais distante atravessa os intermediários duas vezes.
    let re=1,im=0;
    for(let j=zone;j<n;j++){
     const d=2*centers[j]-x0-px;
     const reflected=Math.sqrt(d*d+py*py);
     if(reflected>=lead)continue;
     const ratio=reflection*gain**(2*(j-zone))*ramp((lead-reflected)/(.48*lambda));
     const phase=k*(reflected-r);
     re+=ratio*Math.cos(phase);im+=ratio*Math.sin(phase)
    }
    const radius=r-Math.atan2(im,re)/k;
    const x=x0+radius*dx,v=y+radius*dy;
    if(!inPath){ctx.moveTo(x,v);inPath=true}else ctx.lineTo(x,v)
   }
   ctx.stroke()
  }
  function waves(){
   const lead=time*w;
   for(let j=0;j<=n;j++){
    const lo=centers[j-1]??0,hi=centers[j]??w;
    ctx.save();ctx.beginPath();ctx.rect(lo,0,hi-lo,h);ctx.clip();
    for(let r=lead;r>0;r-=lambda)fronts(j,r,lead);
    // Traço auxiliar laranja da componente que volta, muito mais discreto que a resultante.
    ctx.lineWidth=Math.max(.9,1.35*size);ctx.strokeStyle=orange;
    for(let l=j;l<n;l++){
     const image=2*centers[l]-x0;
     for(let r=lead;r>image-hi;r-=lambda){
      const distance=r-(image-hi);
      const fade=1-.82*ramp((distance/w-.09)/.23);
      ctx.globalAlpha=.28*fade*gain**(2*l-j);
      ctx.beginPath();ctx.arc(image,y,r,Math.PI/2,Math.PI*1.5);ctx.stroke()
     }
    }
    ctx.restore()
   }
   // A borda do desenho se dissolve no fundo sem recortar os arcos bruscamente.
   for(const vertical of [false,true]){
    const grad=ctx.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
    const edge=vertical?.105:.033;
    for(const [p,col] of [[0,'#000'],[edge,'#0000'],[1-edge,'#0000'],[1,'#000']])grad.addColorStop(p,col);
    ctx.fillStyle=grad;ctx.globalCompositeOperation='destination-out';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over'
   }
  }
  // apaga um disco para a fonte e o receptor não ficarem riscados pelas ondas
  function hole(x,r){ctx.globalCompositeOperation='destination-out';disc(x,r,'#000');ctx.globalCompositeOperation='source-over'}
  function draw(){
   ctx.strokeStyle='#99d0dc52';ctx.setLineDash([3,5]);ctx.lineWidth=1.1;
   ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();ctx.setLineDash([]);
   waves();ctx.drawImage(wallLayer,0,0,w,h);
   const reached=time*w>=x1-x0;
   const crest=(x)=>Math.pow(.5+.5*Math.cos(TAU*(time*w-x+x0)/lambda),6);
   hole(x0,20*size);disc(x0,15.5*size,'#ef504a');disc(x0,6*size,'#fff9ef');
   ring(x0,(19+1.5*crest(x0))*size,'#f0655a9e',1.55*size);
   hole(x1,17*size);ring(x1,15*size,'#effaf9',2.35*size);
   const hit=reached?crest(x1)*gain**n:0;
   disc(x1,(7+4*hit)*size,reached?'#71c8ec':'#7396a0');
   if(hit>.005)ring(x1,(18+19*hit)*size,'#67caffad',1.6*size);
  }
  const pct = () => num(100 * gain ** n, 1).replace(/[.,]0$/, '') + '%';
  return {
    rotulo: TX('Tempo', 'Time'), inicio: .62, ciclo: 11.4, volta: 'recomeca', vista: [1000, 500], livre: true,
    opcoes: { rotulo: TX('Muros', 'Walls'), itens: [[1, '1'], [2, '2'], [3, '3']], inicial: 2 },
    legenda: TX('Solo visto de cima. Frentes azuis saem da fonte vermelha e enfraquecem a cada muro de gabião. Arcos laranja são a onda que volta. O círculo branco é o receptor.', 'Ground seen from above. Blue fronts leave the red source and weaken at each gabion wall. Orange arcs are the reflected wave. The white circle is the receiver.'),
    leitura: (t, o) => { n = o; time = t * duration; return time * w >= x1 - x0 ? TX('Amplitude no receptor: ', 'Amplitude at the receiver: ') + pct() : time * w < centers[0] ? TX('A onda avança até os muros', 'The wave moves towards the walls') : TX('Em laranja, a onda que volta', 'In orange, the reflected wave') },
    desenha: (c, t, o, W, H) => { n = o; time = t * duration; w = W; h = H; layout(c); draw() }
  };
});
