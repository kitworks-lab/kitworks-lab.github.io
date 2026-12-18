import {MATERIALS} from '../config.js';
export function materialFor(type){return MATERIALS[type]||MATERIALS.wood}
export function memberCost(type,length){return Math.round(materialFor(type).cost*Math.max(.4,length/100))}
export function fractureLimit(type){return type==='steel'?.035:type==='rope'?.08:type==='spring'?.055:.028}
