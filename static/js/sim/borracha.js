/* Placa hiperelástica com furo, presa entre duas garras. Simulação de origem: hiperelastico-lamec.html, do LAMEC.
   Membrana neo-Hookeana incompressível em estado plano de tensões, com simetria nos dois eixos (L/H = 1,5 e furo de 0,38 H).
   borracha.json guarda 65 equilíbrios de um quadrante, resolvidos por elementos finitos não lineares (Newton-Raphson).
   Cada triângulo tem uma cor: a tensão de von Mises, calculada aqui a partir do gradiente de deformação. */
SIM.registra('borracha', ({ num, L: TX }) => {
  let triangles, frames, elements;
  const L=320,x0=56,axis=184,scale=L/1.5,limit=2.6,maxStress=21.514;
  const palette=['#276ba9','#227eb4','#1b93bc','#19a9b6','#29bcae','#52d5ad','#9ed469','#d8d84b','#f1b93a','#f79032','#f16736','#ea4441'];
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const right=lambda=>x0+L*lambda;
  const monta=()=>triangles.map(([i,j,k])=>{
   const [a,b]=frames[0][i],[x,y]=frames[0][j],[u,v]=frames[0][k];
   const det=(x-a)*(v-b)-(y-b)*(u-a);
   return [i,j,k,(v-b)/det,(a-u)/det,(b-y)/det,(x-a)/det]
  });
  function sample(lambda){
   const pos=clamp((lambda-1)*40,0,64),index=Math.min(Math.floor(pos),63);
   const s=pos-index;
   const nodes=frames[index].map(([x,y],i)=>{
    const [u,v]=frames[index+1][i];
    return [x+s*(u-x),y+s*(v-y)]
   });
   const stresses=elements.map(([i,j,k,p,q,r,s])=>{
    const [x,y]=nodes[i],[u,v]=nodes[j],[a,b]=nodes[k];
    // F = Ds inv(Dm), constante em um triângulo linear.
    const f11=(u-x)*p+(a-x)*r, f12=(u-x)*q+(a-x)*s;
    const f21=(v-y)*p+(b-y)*r, f22=(v-y)*q+(b-y)*s;
    const J=f11*f22-f12*f21;
    // lambda_z=1/J. Condição sigma_zz=0. Tensões de Cauchy em unidades de mu.
    const a11=f11*f11+f12*f12-1/(J*J),a22=f21*f21+f22*f22-1/(J*J);
    const a12=f11*f21+f12*f22;
    return Math.sqrt(a11*a11-a11*a22+a22*a22+3*a12*a12)
   });
   return {nodes,stresses}
  }
  function paint(c,lambda){
   const {nodes,stresses}=sample(lambda);
   const mid=x0+.5*L*lambda;
   c.lineJoin='round';c.lineCap='round';
   c.lineWidth=1.12;c.strokeStyle='#073f51';
   // Faixas discretas fixas. Um valor por elemento e uma cor por faixa.
   const fills=stresses.map(v=>palette[Math.min(palette.length-1,Math.floor(palette.length*Math.sqrt(v/maxStress)))]);
   for(const dir of [-1,1])for(const side of [-1,1]){
    const vertices=nodes.map(([x,y])=>[mid+dir*x*scale,axis+side*y*scale]);
    for(let t=0;t<triangles.length;t++){
     const [i,j,k]=triangles[t];
     c.beginPath();c.moveTo(...vertices[i]);c.lineTo(...vertices[j]);c.lineTo(...vertices[k]);c.closePath();
     c.fillStyle=fills[t];c.fill();c.stroke()
    }
   }
   const end=right(lambda);
   for(const x of [x0-25,end-1]){
    c.fillStyle='#f0f6f5';c.beginPath();c.roundRect(x,axis-128,26,256,5);c.fill()
   }
   const x=end+43;
   c.strokeStyle='#e2d34b';c.lineWidth=6;
   c.beginPath();c.moveTo(x,axis);c.lineTo(x+36,axis);
   c.moveTo(x+22,axis-14);c.lineTo(x+36,axis);c.lineTo(x+22,axis+14);c.stroke()
  }
  return {
    rotulo: TX('Puxe a borracha e solte', 'Pull the rubber and let go'), inicio: 0, ciclo: 1.8, volta: 'elastico', vista: [1000, 300], curso: .512, dados: true,
    legenda: TX('Placa de borracha com um furo, esticada por uma garra. O furo se alonga e as cores mostram a tensão em cada triângulo da malha.', 'Rubber sheet with a hole, stretched by a grip. The hole gets longer and colours show the stress in each mesh triangle.'),
    escala: { rotulo: TX('Tensão', 'Stress'), de: '0', ate: TX('Máx.', 'Max.'), cores: palette },
    prepara: j => { triangles = j.tri; frames = j.quadros.map(q => Array.from({ length: q.length / 2 }, (_, i) => [q[2 * i] / 1e6, q[2 * i + 1] / 1e6])); elements = monta() },
    leitura: t => TX('Alongamento: ', 'Stretch: ') + num(1 + (limit - 1) * t, 2) + '×',
    desenha: (c, t) => { c.translate(0, -34); paint(c, 1 + (limit - 1) * t) }
  };
});
