export class ParticleSystem{constructor(seed=1){this.items=[];this.seed=seed>>>0}
 random(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296}
 emit(x,y,color='#cf8841',count=7,power=150){for(let i=0;i<count;i++){let a=this.random()*Math.PI*2,s=25+this.random()*power;this.items.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-35,life:.35+this.random()*.75,max:.8,color,size:1.3+this.random()*2.8})}}
 shock(x,y){this.items.push({x,y,life:.5,max:.5,r:8,ring:true,color:'#d85a31'})}
 step(dt){for(const p of this.items){p.life-=dt;if(p.ring)p.r+=500*dt;else{p.vy+=220*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}}this.items=this.items.filter(p=>p.life>0)}
 draw(ctx){for(const p of this.items){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.strokeStyle=p.color;ctx.fillStyle=p.color;if(p.ring){ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.lineWidth=2;ctx.stroke()}else{ctx.fillRect(p.x,p.y,p.size,p.size)}}ctx.globalAlpha=1}}
