import type { WorkerProfile } from '../types/domain'
const aliases:Record<string,string[]>={
 electrical:['electric','electrician','electrical','fan','pankha','pankhe','پنکھا','پنکھے','بجلی','bijli','wiring','wire','switch','socket','light','bulb','ups','solar','inverter','breaker','کرنٹ'],
 mechanics:['mechanic','car','bike','motorcycle','gaari','gari','گاڑی','موٹر سائیکل','engine','tyre','puncture','پھٹ','موٹر مکینک'],
 plumbing:['plumb','plumber','pipe','nal','nalkay','نل','پائپ','پانی','pani','leak','leakage','sewer','drain','tap','sanitary','bathroom','water pump'],
 'ac-repair':['ac','air conditioner','air conditioning','اے سی','cooling','gas refill','thanda','cooler'],
 carpentry:['carpenter','carpentry','darwaza','darwaze','door','دروازہ','دروازے','furniture','wood','lakri','لکڑی','almari','almirah','الماری','bed','table','chair','ترکھان'],
 painting:['paint','painter','painting','rang','رنگ','رنگائی','deewar','دیوار','wall','whitewash'],
 cleaning:['clean','cleaning','safai','صفائی','جھاڑو','jharoo','washroom','dust','sweep'],
 'appliance-repair':['appliance','washing machine','machine','مشین','washing','fridge','refrigerator','فریج','فریزر','freezer','microwave','oven','مائیکرو ویو','iron','استری','dryer','موٹر','motor']
}
export function normalizeSearch(s:string){return s.toLowerCase().normalize('NFKC').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
export function serviceMatches(query:string,worker:WorkerProfile,categoryNames:string[]=[]){
 const q=normalizeSearch(query);if(!q)return true
 const haystack=normalizeSearch([worker.fullName,worker.profession,worker.bio,...worker.skills,...worker.categorySlugs,...categoryNames].join(' '))
 if(haystack.includes(q))return true
 const recognized=Object.entries(aliases).filter(([,words])=>words.some(word=>(' '+q+' ').includes(' '+normalizeSearch(word)+' '))).map(([slug])=>slug)
 if(recognized.length)return worker.categorySlugs.some(slug=>recognized.includes(slug))
 return q.split(' ').every(word=>haystack.includes(word))
}
