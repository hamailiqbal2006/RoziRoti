import { describe, expect, it } from 'vitest'
import { serviceMatches } from '../lib/serviceSearch'
import { shopMapsUrl } from '../lib/shopLocation'
import type { WorkerProfile } from '../types/domain'
const worker=(slug:string)=>({fullName:'Ali',profession:slug,bio:'',skills:[],categorySlugs:[slug]} as unknown as WorkerProfile)
describe('multilingual marketplace',()=>{
  it.each([['pankha kharab hai','electrical'],['پنکھا خراب ہے','electrical'],['machine jal gayi hai','appliance-repair'],['darwaza banwana hai','carpentry'],['door repair','carpentry'],['پانی کا نل خراب ہے','plumbing']])('matches %s to %s',(query,slug)=>{
    expect(serviceMatches(query,worker(slug))).toBe(true)
    expect(serviceMatches(query,worker('cleaning'))).toBe(false)
  })
  it('builds a public shop navigation link only when there is an address or coordinates',()=>{
    expect(shopMapsUrl({shopLat:28.42,shopLng:70.3})).toBe('https://www.google.com/maps/search/?api=1&query=28.42%2C70.3')
    expect(shopMapsUrl({})).toBeNull()
  })
})
