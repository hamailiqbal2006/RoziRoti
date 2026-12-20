export type ShopLocationValue={shopAddress:string;shopLat:number|null;shopLng:number|null}
export function shopMapsUrl(shop:Partial<ShopLocationValue>){const query=shop.shopLat!=null&&shop.shopLng!=null?shop.shopLat+','+shop.shopLng:shop.shopAddress?.trim();return query?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query):null}
