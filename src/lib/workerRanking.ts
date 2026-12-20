import type { Review, WorkerProfile } from '../types/domain'
export function workerRating(id:string,reviews:Review[]){const list=reviews.filter(r=>r.workerId===id);return {count:list.length,average:list.length?list.reduce((n,r)=>n+r.rating,0)/list.length:0}}
export function compareWorkers(a:WorkerProfile,b:WorkerProfile,reviews:Review[]){if(a.available!==b.available)return a.available?-1:1;const ar=workerRating(a.userId,reviews),br=workerRating(b.userId,reviews);return br.average-ar.average||br.count-ar.count||b.yearsExperience-a.yearsExperience||a.fullName.localeCompare(b.fullName)}
