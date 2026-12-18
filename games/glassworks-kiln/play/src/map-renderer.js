import { PALETTE, ROOM_TYPE } from './config.js';
const FONT_UI='"Segoe UI", system-ui, sans-serif';
const ROOM_META=Object.freeze({
 [ROOM_TYPE.COMBAT]:{label:'Combat',color:'#c94426',glyph:'⚔'},
 [ROOM_TYPE.ELITE]:{label:'Elite',color:'#a82024',glyph:'✦'},
 [ROOM_TYPE.REST]:{label:'Anneal Rest',color:'#1f8a6e',glyph:'♨'},
 [ROOM_TYPE.SHOP]:{label:'Curio Shop',color:'#c98e1e',glyph:'◈'},
 [ROOM_TYPE.SHRINE]:{label:'Glass Shrine',color:'#7d42b5',glyph:'✧'},
 [ROOM_TYPE.BOSS]:{label:'Grand Kiln-Archon',color:'#d94c1a',glyph:'♛'},
});
function roundRect(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
export class MapRenderer{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.time=0;this.width=920;this.height=650;this.hoveredNodeId=null;this.nodeScreenCoords=new Map();
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(400,Math.round(rect.width||920)),h=Math.max(400,Math.round(rect.height||650));
  if(this.canvas.width!==Math.round(w*dpr)||this.canvas.height!==Math.round(h*dpr)){
   this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
  }
  this.ctx.setTransform(dpr,0,0,dpr,0,0);this.width=w;this.height=h;
 }
 toScreen(node){
  const padX=78,padTop=74,padBot=46;
  return{x:padX+node.x*(this.width-padX*2),y:padTop+node.y*(this.height-padTop-padBot)};
 }
 hitTest(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
  for(const[id,pt]of this.nodeScreenCoords.entries()){
   const dx=x-pt.x,dy=y-pt.y;if(dx*dx+dy*dy<=pt.r*pt.r)return id;
  }
  return null;
 }
 render(run,dt=0.016){
  this.time+=dt;this.resize();
  const ctx=this.ctx,w=this.width,h=this.height,map=run.map,reachable=new Set(run.getReachableNodeIds());
  ctx.fillStyle='#151822';ctx.fillRect(0,0,w,h);
  const mx=18,my=14,mw=w-36,mh=h-28;
  roundRect(ctx,mx,my,mw,mh,12);
  const paper=ctx.createLinearGradient(0,my,0,my+mh);
  paper.addColorStop(0,'#f4ebd7');paper.addColorStop(0.5,'#efe2c6');paper.addColorStop(1,'#e6d4b1');
  ctx.fillStyle=paper;ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle='#9e7436';ctx.stroke();
  roundRect(ctx,mx+7,my+7,mw-14,mh-14,8);
  ctx.lineWidth=1.2;ctx.strokeStyle='rgba(130, 92, 42, 0.48)';ctx.stroke();
  ctx.save();
  ctx.strokeStyle='rgba(122, 89, 48, 0.14)';ctx.lineWidth=1;
  for(let r=0;r<map.rows.length;r++){
   const sample=this.toScreen(map.rows[r][0]);
   ctx.beginPath();ctx.moveTo(mx+22,sample.y);ctx.lineTo(mx+mw-22,sample.y);ctx.stroke();
   ctx.font=`800 11px ${FONT_UI}`;ctx.fillStyle='rgba(84, 58, 32, 0.65)';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.fillText(`F${r+1}`,mx+24,sample.y);
  }
  ctx.font=`800 10px ${FONT_UI}`;ctx.textAlign='right';ctx.fillStyle='rgba(116, 72, 34, 0.56)';
  ctx.fillText('CROWN KILN',mx+mw-24,this.toScreen(map.rows[8][0]).y);
  ctx.fillText('PRISM GALLERY',mx+mw-24,this.toScreen(map.rows[5][0]).y);
  ctx.fillText('EMBER FOUNDRY',mx+mw-24,this.toScreen(map.rows[1][0]).y);
  ctx.restore();
  this.nodeScreenCoords.clear();
  for(const row of map.rows)for(const node of row){
   const pt=this.toScreen(node),r=node.type===ROOM_TYPE.BOSS?33:reachable.has(node.id)?23:19;
   this.nodeScreenCoords.set(node.id,{x:pt.x,y:pt.y,r});
  }
  for(const row of map.rows)for(const node of row){
   const from=this.nodeScreenCoords.get(node.id);
   for(const nextId of node.next){
    const to=this.nodeScreenCoords.get(nextId);
    const isDone=run.visitedIds.has(node.id)&&run.visitedIds.has(nextId);
    const isActive=node.id===run.currentNodeId&&reachable.has(nextId);
    const isPreview=reachable.has(node.id)&&map.byId.get(nextId);
    ctx.save();ctx.beginPath();
    const midY=(from.y+to.y)*0.5;
    ctx.moveTo(from.x,from.y);ctx.bezierCurveTo(from.x,midY,to.x,midY,to.x,to.y);
    if(isDone){
     ctx.strokeStyle='#b84b1e';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#f5c762';ctx.lineWidth=2.2;ctx.stroke();
    }else if(isActive){
     ctx.strokeStyle='#d96b1c';ctx.lineWidth=4.2;ctx.stroke();ctx.strokeStyle='#ffe07a';ctx.lineWidth=1.8;
     ctx.setLineDash([7,5]);ctx.lineDashOffset=-this.time*24;ctx.stroke();
    }else if(isPreview){
     ctx.strokeStyle='rgba(168, 108, 42, 0.55)';ctx.lineWidth=2.4;ctx.stroke();
    }else{
     ctx.strokeStyle='rgba(92, 68, 42, 0.36)';ctx.lineWidth=1.8;ctx.setLineDash([5,5]);ctx.stroke();
    }
    ctx.restore();
   }
  }
  for(const row of map.rows)for(const node of row){
   const pt=this.nodeScreenCoords.get(node.id),meta=ROOM_META[node.type]||ROOM_META[ROOM_TYPE.COMBAT];
   const isCurrent=node.id===run.currentNodeId,isVisited=run.visitedIds.has(node.id),isReachable=reachable.has(node.id);
   const isHovered=node.id===this.hoveredNodeId,isBoss=node.type===ROOM_TYPE.BOSS;
   ctx.save();
   if(isBoss)this.drawBossRadiantRing(ctx,pt.x,pt.y,pt.r);
   if(isReachable){
    const pulse=1+Math.sin(this.time*5.2)*0.14;
    ctx.fillStyle='rgba(232, 134, 38, 0.3)';ctx.beginPath();ctx.arc(pt.x,pt.y,(pt.r+9)*pulse,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d86c2a';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r+5,0,Math.PI*2);ctx.stroke();
   }
   if(isCurrent){
    ctx.fillStyle='rgba(30, 118, 148, 0.25)';ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r+10,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=PALETTE.temper;ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r+5,0,Math.PI*2);ctx.stroke();
   }
   ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2);
   if(isBoss){
    const bg=ctx.createRadialGradient(pt.x,pt.y-6,4,pt.x,pt.y,pt.r);
    bg.addColorStop(0,'#ff8e2b');bg.addColorStop(0.58,'#bd3419');bg.addColorStop(1,'#5e1414');ctx.fillStyle=bg;
   }else{
    ctx.fillStyle=isVisited&&!isCurrent?'#cbb58c':isReachable||isCurrent?meta.color:'#332826';
   }
   ctx.fill();
   ctx.lineWidth=isBoss?3.5:isHovered||isReachable?3:2;
   ctx.strokeStyle=isBoss?'#ffe794':isReachable?'#fff1b5':isCurrent?'#6be3ff':'#c99748';ctx.stroke();
   if(isBoss){
    this.drawBossCrownSilhouette(ctx,pt.x,pt.y);
   }else{
    ctx.font=`800 16px ${FONT_UI}`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=isVisited&&!isCurrent?'#634c33':'#fff8ec';ctx.fillText(meta.glyph,pt.x,pt.y+1);
   }
   if(isVisited&&!isCurrent){
    const sx=pt.x+pt.r*0.65,sy=pt.y-pt.r*0.65;
    ctx.fillStyle='#a82c24';ctx.beginPath();ctx.arc(sx,sy,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff5dc';ctx.font=`900 10px ${FONT_UI}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✓',sx,sy+0.5);
   }
   if(isBoss){
    this.drawTag(ctx,pt.x,pt.y-48,'APEX BOSS · GRAND KILN-ARCHON','#7c1c18','#ffe8a8');
   }else if(isCurrent){
    this.drawRightTag(ctx,pt.x+34,pt.y,'YOU ARE HERE','#174e66','#dff9ff',mx+mw-18);
   }else if(isReachable){
    this.drawTag(ctx,pt.x,pt.y-31,node.type===ROOM_TYPE.ELITE?'ELITE · HIGH RISK':meta.label.toUpperCase(),'#241a15','#ffe599');
   }
   ctx.restore();
  }
 }
 drawBossRadiantRing(ctx,x,y,r){
  const glow=ctx.createRadialGradient(x,y,r*0.6,x,y,r+24);
  glow.addColorStop(0,'rgba(255, 206, 78, 0.52)');glow.addColorStop(0.6,'rgba(217, 102, 26, 0.22)');glow.addColorStop(1,'rgba(217, 102, 26, 0)');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r+24,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(186, 120, 26, 0.78)';ctx.lineWidth=2;
  for(let i=0;i<12;i++){
   const a=(Math.PI*2*i)/12+this.time*0.18,r0=r+4,r1=r+(i%2===0?15:10);
   ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);ctx.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);ctx.stroke();
  }
  ctx.strokeStyle='#d99a2b';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(x,y,r+6,0,Math.PI*2);ctx.stroke();
 }
 drawBossCrownSilhouette(ctx,x,y){
  ctx.fillStyle='#fff0b8';ctx.strokeStyle='#521b0c';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(x-16,y+12);ctx.lineTo(x-18,y-6);ctx.lineTo(x-8,y+1);ctx.lineTo(x,y-16);
  ctx.lineTo(x+8,y+1);ctx.lineTo(x+18,y-6);ctx.lineTo(x+16,y+12);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#d94c1a';ctx.beginPath();ctx.arc(x,y+11,5.5,Math.PI,0,false);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffe585';ctx.beginPath();ctx.arc(x,y-5,2.6,0,Math.PI*2);ctx.fill();
 }
 drawTag(ctx,x,y,text,bg,fg){
  ctx.save();ctx.font=`800 10.5px ${FONT_UI}`;
  const w=ctx.measureText(text).width+16;
  roundRect(ctx,x-w/2,y-10,w,20,10);ctx.fillStyle=bg;ctx.fill();
  ctx.lineWidth=1.4;ctx.strokeStyle='#c99748';ctx.stroke();
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+0.5);ctx.restore();
 }
 drawRightTag(ctx,x,y,text,bg,fg,maxRight){
  ctx.save();ctx.font=`800 10.5px ${FONT_UI}`;
  const w=ctx.measureText(text).width+18,h=22,flipLeft=x+w>maxRight,bx=flipLeft?x-68-w:x;
  ctx.fillStyle=bg;ctx.strokeStyle='#c99748';ctx.lineWidth=1.4;ctx.beginPath();
  if(flipLeft){ctx.moveTo(bx+w-1,y-5);ctx.lineTo(bx+w+7,y);ctx.lineTo(bx+w-1,y+5);}
  else{ctx.moveTo(bx+1,y-5);ctx.lineTo(bx-7,y);ctx.lineTo(bx+1,y+5);}
  ctx.closePath();ctx.fill();ctx.stroke();
  roundRect(ctx,bx,y-h/2,w,h,10);ctx.fillStyle=bg;ctx.fill();ctx.stroke();
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,bx+w/2,y+0.5);ctx.restore();
 }
}
