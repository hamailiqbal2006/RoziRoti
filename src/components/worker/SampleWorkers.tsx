import { MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CategoryIcon } from '../brand/CategoryIcon'
import { getCityById } from '../../data/catalog'
import { serviceMatches } from '../../lib/serviceSearch'
import type { ServiceCategory, WorkerProfile } from '../../types/domain'

const sampleNames = [
  ['Ahmed Raza', 'احمد رضا'], ['Bilal Hussain', 'بلال حسین'],
  ['Kamran Ali', 'کامران علی'], ['Imran Malik', 'عمران ملک'],
  ['Usman Shah', 'عثمان شاہ'], ['Salman Ahmed', 'سلمان احمد'],
  ['Adeel Khan', 'عدیل خان'], ['Hassan Raza', 'حسن رضا'],
  ['Nadeem Akhtar', 'ندیم اختر'], ['Farhan Ali', 'فرحان علی'],
  ['Rashid Iqbal', 'راشد اقبال'], ['Saad Hassan', 'سعد حسن'],
  ['Asif Mahmood', 'آصف محمود'], ['Zain Ahmed', 'زین احمد'],
  ['Tariq Javed', 'طارق جاوید'], ['Waqas Ali', 'وقاص علی'],
] as const

// Fictional display examples only. No auth account, database record, rating,
// messaging, booking link or claim of real availability is created.
function sampleWorkers(cityId: string, categories: ServiceCategory[]): WorkerProfile[] {
  if (!getCityById(cityId)) return []
  return categories.filter(c => c.active).flatMap((category, index) =>
    [0, 1].map(slot => {
      const name = sampleNames[(index * 2 + slot) % sampleNames.length]
      return {
        userId: 'sample-' + cityId + '-' + category.slug + '-' + slot,
        fullName: name[0],
        profession: category.name,
        bio: '',
        yearsExperience: 0,
        skills: category.sampleJobs ?? [],
        categorySlugs: [category.slug],
        cityId, serviceAreaIds: [cityId + ':all'],
        available: false, pricingNote: '', startingPricePkr: null,
        portfolio: [], verificationStatus: 'unverified', isDemo: true,
        updatedAt: '',
      }
    }),
  )
}

export function SampleWorkers({ cityId, categories, category, query, limit }: {
  cityId: string; categories: ServiceCategory[]; category: string; query: string; limit?: number
}) {
  const { t, i18n } = useTranslation()
  const ur = i18n.language === 'ur'
  const city = t('cities.' + cityId, { defaultValue: getCityById(cityId)?.name ?? cityId })
  const examples = sampleWorkers(cityId, categories)
    .filter(w => category === 'all' || w.categorySlugs.includes(category))
    .filter(w => !query.trim() || serviceMatches(query, w, w.categorySlugs.map(slug => t('categories.' + slug, { defaultValue: slug }))))
    .slice(0, limit)
  if (!examples.length) return null
  return (
    <section aria-label={ur ? 'نمونہ کارکن' : 'Sample workers'} className="mt-10 border-t border-[#DCDDD5] pt-6">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{ur ? 'نمونہ کارکن' : 'Sample workers'}</h2>
        <p className="mt-2 text-sm text-[#686A73]">{ur ? 'یہ صرف فرضی مثالیں ہیں۔ ان سے رابطہ یا کام کی درخواست نہیں کی جا سکتی۔' : 'Fictional examples for demonstration only. These profiles cannot be contacted or hired.'}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {examples.map(w => {
          const name = ur ? sampleNames.find(n => n[0] === w.fullName)?.[1] ?? w.fullName : w.fullName
          const trade = t('categories.' + w.categorySlugs[0], { defaultValue: w.profession })
          return <article key={w.userId} className="overflow-hidden rounded-[24px] border border-[#DCDDD5] bg-white">
            <div className="flex items-center justify-between gap-2 bg-[#E9ECFF] px-5 py-4">
              <CategoryIcon slug={w.categorySlugs[0]} className="size-7 text-[#3044EE]"/>
              <span className="rounded-full border border-[#3044EE]/20 bg-white px-3 py-1 text-xs font-bold text-[#3044EE]">{ur ? 'فرضی پروفائل' : 'DEMO PROFILE'}</span>
            </div>
            <div className="flex items-center gap-4 p-5">
              <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#161822] text-lg font-bold text-[#DBF86D]">{w.fullName.split(' ').map(n => n[0]).join('')}</div>
              <div className="min-w-0">
                <h3 className="break-words font-display text-xl font-bold">{name}</h3>
                <p className="mt-1 text-sm font-medium">{trade}</p>
                <p className="mt-2 flex items-center gap-1 text-xs text-[#686A73]"><MapPin className="size-4 shrink-0 text-[#3044EE]"/>{city}</p>
              </div>
            </div>
          </article>
        })}
      </div>
    </section>
  )
}
