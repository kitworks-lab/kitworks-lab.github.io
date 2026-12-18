import {PRESET_NAMES,CHALLENGE_LIST} from '../config.js';
const part=(type,x,y,extra={})=>({type,x,y,...extra});
const terrainFor=index=>index===1?[{x:0,y:500},{x:1280,y:500}]:index===3?[{x:0,y:500},{x:1280,y:500}]:[{x:0,y:490},{x:260,y:490},{x:330,y:660},{x:950,y:660},{x:1020,y:490},{x:1280,y:490}];
const bridge=(nodes,members,parts,{rover=true,budget=650}={})=>{
 const n=(x,y,fixed=false,mass=1)=>{nodes.push({x,y,fixed,mass});return nodes.length-1},m=(type,a,b,extra={})=>members.push({type,a,b,cost:24,designStress:type==='steel'?.64:.58,...extra});
 const deck=[n(300,490,true),n(520,490),n(740,490),n(960,490,true)],top=[n(410,230),n(630,190),n(850,230)];
 for(let i=0;i<3;i++)m(i===1?'steel':'wood',deck[i],deck[i+1],{deck:true,designStress:.64});
 m('steel',top[0],top[1]);m('steel',top[1],top[2]);
 for(let i=0;i<3;i++){m(i===1?'wood':'steel',deck[i],top[i]);m('steel',top[i],deck[i+1]);}
 // Crossed stays are braided cable; the shorter Warren web carries compression.
 m('rope',top[0],deck[2],{designStress:.4});m('rope',top[2],deck[1],{designStress:.4});
 parts.push(part('anchor',300,490),part('anchor',960,490));
 if(rover)parts.push(part('rover',365,450,{cost:60,autoDrive:false,mass:5,width:94,thrust:true}));
 return{deck,top};
};
const tower=(nodes,members,x,yBase,{stories=3,step=78,material='wood'}={})=>{
 const left=[],right=[];for(let i=0;i<=stories;i++){let y=yBase-i*step;left.push(nodes.push({x:x-52,y,fixed:i===0})-1);right.push(nodes.push({x:x+52,y,fixed:i===0})-1)}
 for(let i=0;i<stories;i++){members.push({type:material,a:left[i],b:left[i+1],designStress:.48},{type:'steel',a:right[i],b:right[i+1],designStress:.56},{type:'wood',a:left[i+1],b:right[i+1],designStress:.52},{type:'steel',a:left[i],b:right[i+1],designStress:.48},{type:'steel',a:right[i],b:left[i+1],designStress:.48})}
 return{left,right,top:[left.at(-1),right.at(-1)]};
};
export function challengeBlueprint(index=0){const nodes=[],members=[],parts=[],terrain=terrainFor(index);let name=CHALLENGE_LIST[index]?.[0]||'Canyon Crossing',budget=CHALLENGE_LIST[index]?.[3]||650;
 if(index===0){bridge(nodes,members,parts,{rover:true,budget});}
 if(index===1){const base=terrain[0].y;for(let i=0;i<3;i++){let x=240+i*130;nodes.push({x,y:base-12,fixed:true},{x:x+90,y:base-12},{x:x+45,y:base-90});let z=nodes.length-3;members.push({type:'wood',a:z,b:z+1,designStress:.35},{type:'steel',a:z,b:z+2,designStress:.42},{type:'steel',a:z+2,b:z+1,designStress:.42})}for(let i=0;i<3;i++)parts.push(part('crate',785+i*34,base-24,{mass:2}));parts.push(part('weight',420,310,{mass:9,launchable:true}),part('anchor',240,500))}
 if(index===2){const n=(x,y,fixed=false)=>{nodes.push({x,y,fixed});return nodes.length-1},a=n(280,480,true),b=n(420,420),c=n(520,330),d=n(390,330),e=n(500,430),f=n(850,330),g=n(930,420),h=n(1000,480,true),i=n(980,330);members.push({type:'steel',a,b,deck:true,designStress:.58},{type:'wood',a:b,b:c,deck:true,designStress:.6},{type:'steel',a,b:d,designStress:.48},{type:'steel',a:d,b:b,designStress:.48},{type:'steel',a:b,b:e,designStress:.52},{type:'steel',a:e,b:c,designStress:.52},{type:'steel',a:f,b:g,deck:true,designStress:.55},{type:'wood',a:g,b:h,deck:true,designStress:.58},{type:'steel',a:f,b:i,designStress:.48},{type:'steel',a:i,b:g,designStress:.48},{type:'steel',a:g,b:e,designStress:.52});parts.push(part('rover',330,445,{cost:60,mass:5,thrust:true,autoDrive:true}),part('anchor',280,480),part('anchor',1000,480))}
 if(index===3){tower(nodes,members,610,500,{stories:3,step:78});let mast=[nodes.push({x:320,y:500,fixed:true})-1,nodes.push({x:370,y:500,fixed:true})-1,nodes.push({x:320,y:230,fixed:true})-1,nodes.push({x:370,y:230,fixed:true})-1],crane=[nodes.push({x:420,y:230,fixed:true})-1,nodes.push({x:800,y:230,fixed:true})-1,nodes.push({x:700,y:240})-1],ball=nodes.push({x:760,y:365,mass:10})-1;members.push({type:'steel',a:mast[0],b:mast[2],designStress:.45},{type:'steel',a:mast[1],b:mast[3],designStress:.45},{type:'steel',a:mast[0],b:mast[3],designStress:.45},{type:'steel',a:mast[1],b:mast[2],designStress:.45},{type:'steel',a:mast[2],b:mast[3],designStress:.45},{type:'steel',a:mast[3],b:crane[0],designStress:.45},{type:'steel',a:crane[0],b:crane[2],designStress:.45},{type:'steel',a:crane[2],b:crane[1],designStress:.45},{type:'rope',a:crane[2],b:ball,designStress:.32});parts.push(part('keg',558,478,{mass:3}),part('weight',760,365,{mass:10,pendulum:true,mount:ball}),part('crate',680,390,{mass:2}),part('stone',550,470,{mass:8}),part('thruster',1040,300,{angle:0,auto:true}),part('anchor',558,500))}
 if(index===4){const a=nodes.push({x:280,y:490,fixed:true})-1,b=nodes.push({x:1000,y:490,fixed:true})-1,c=nodes.push({x:640,y:250})-1;members.push({type:'rope',a,b:c,designStress:.4},{type:'rope',a:b,b:c,designStress:.4});parts.push(part('weight',640,250,{mass:6,payload:true,mount:c}),part('rover',380,450,{cost:60,mass:4}),part('anchor',280,490),part('anchor',1000,490))}
 return{nodes,members,parts,terrain,name,budget,challenge:index};
}
function siegeYard(){const bp=challengeBlueprint(0);bp.name=PRESET_NAMES[0];bp.budget=1250;
 // West bluff counterweight trebuchet, anchored at the shoulder of the canyon.
 const n=bp.nodes.length;bp.challenge=-1;bp.nodes.push({x:230,y:490,fixed:true},{x:400,y:490,fixed:true},{x:315,y:290,fixed:true},{x:220,y:155},{x:463,y:420},{x:315,y:402},{x:253,y:425},{x:371,y:425},{x:377,y:432,mass:9});
 bp.members.push({type:'steel',a:n,b:n+1,designStress:.5},{type:'wood',a:n,b:n+2,designStress:.6},{type:'wood',a:n+2,b:n+1,designStress:.6},{type:'wood',a:n+2,b:n+3,designStress:.62},{type:'steel',a:n+3,b:n+4,designStress:.58},{type:'rope',a:n+4,b:n+5,designStress:.4},{type:'wood',a:n+5,b:n+6},{type:'wood',a:n+5,b:n+7},{type:'steel',a:n+6,b:n+7},{type:'rope',a:n+2,b:n+8,designStress:.42});
 tower(bp.nodes,bp.members,1090,490,{stories:3,step:68});bp.parts=bp.parts.filter(p=>p.type!=='rover');let car=part('rover',505,450,{cost:60,mass:5,thrust:true,autoDrive:true});bp.parts.push(part('weight',510,255,{mass:12,launched:true,vx:530,vy:-550,cost:36}),part('weight',377,432,{mass:9,counterweight:true,mount:n+8,cost:36}),car,part('fort',1090,490,{stories:3,cost:94}));for(const m of bp.members)m.cost=7;
 return bp;
}
export function presetBlueprint(index=0){if(index===0)return siegeYard();if(index===4){const bp=challengeBlueprint(3);bp.name=PRESET_NAMES[4];bp.challenge=-1;bp.budget=1250;return bp}const bp=challengeBlueprint(index===1?0:index===2?2:4);bp.challenge=-1;bp.name=PRESET_NAMES[index]||PRESET_NAMES[0];bp.budget=1250;if(index===3){bp.parts.push(part('weight',720,300,{mass:10,swing:true}),part('rover',500,445,{cost:60,mass:4}))}return bp}
export function allChallenges(){return CHALLENGE_LIST.map((_,i)=>challengeBlueprint(i))}
export function allPresets(){return PRESET_NAMES.map((_,i)=>presetBlueprint(i))}
