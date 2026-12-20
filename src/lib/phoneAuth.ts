// Pakistani mobile numbers: canonical E.164 representation used for Auth.
export function normalizePakistaniPhone(value:string):string|null {
  const clean=value.replace(/[\s()-]/g,'')
  const match=/^(?:\+92|92|0)(3\d{9})$/.exec(clean)
  return match?'+92'+match[1]:null
}
