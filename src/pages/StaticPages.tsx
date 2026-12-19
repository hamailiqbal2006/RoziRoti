import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'

function EditorialPage({
  eyebrow,
  title,
  sections,
}: {
  eyebrow: string
  title: string
  sections: { heading: string; body: string }[]
}) {
  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-[4%] pt-28 pb-20">
        <span className="inline-flex rounded-full bg-[#DBF86D] px-3.5 py-1 text-xs font-bold text-[#161822] uppercase">
          {eyebrow}
        </span>
        <h1 className="rr-display-section mt-4 text-[#161822]">{title}</h1>
        <div className="mt-10 space-y-6">
          {sections.map((sec) => (
            <section key={sec.heading} className="rr-card p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-[#161822]">{sec.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#757781] sm:text-base">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function HelpPage() {
  const { t, i18n } = useTranslation()
  const isUr = i18n.language === 'ur'
  return (
    <EditorialPage
      eyebrow={t('footer.helpSupport')}
      title={isUr ? 'روزی روٹی کیسے کام کرتی ہے۔' : 'How Rozi Roti works.'}
      sections={
        isUr
          ? [
              {
                heading: 'کام کی درخواست',
                body: 'اکاؤنٹ بنائے بغیر قریبی ماہرین دیکھیں۔ کام کی درخواست یا پیغام بھیجنے کے لیے سائن ان کریں۔',
              },
              {
                heading: 'قیمت اور آف لائن ادائیگی',
                body: 'ماہر آپ کے کام کی تفصیل دیکھ کر PKR میں قیمت کی پیشکش بھیجتا ہے۔ کام مکمل ہونے پر ادائیگی براہِ راست آپس میں طے ہوتی ہے۔',
              },
            ]
          : [
              {
                heading: 'Requesting a service',
                body: 'Browse available professionals in your city without an account. Sign in when you are ready to request a visit or message a technician.',
              },
              {
                heading: 'Quotations & offline payments',
                body: 'Professionals review your task details and send a PKR quotation. Once accepted, your booking is confirmed and settled directly in person upon completion.',
              },
            ]
      }
    />
  )
}

export function PrivacyPage() {
  const { t, i18n } = useTranslation()
  const isUr = i18n.language === 'ur'
  return (
    <EditorialPage
      eyebrow={t('footer.privacy')}
      title={isUr ? 'مقام اور ذاتی معلومات کا تحفظ۔' : 'Location & personal privacy.'}
      sections={
        isUr
          ? [
              {
                heading: 'لوکیشن کی اجازت',
                body: 'براؤزر لوکیشن صرف آپ کے کلک کرنے پر طلب کی جاتی ہے۔ انکار کی صورت میں آپ دستی طور پر شہر اور علاقہ منتخب کر سکتے ہیں۔',
              },
              {
                heading: 'ذاتی پتہ کی رازداری',
                body: 'گھر یا دفتر کا مکمل پتہ صرف متعلقہ صارف اور منتخب ماہر کو نظر آتا ہے اور عوامی طور پر ظاہر نہیں کیا جاتا۔',
              },
            ]
          : [
              {
                heading: 'Location permission',
                body: 'Browser geolocation is requested only when you choose "Use my current location". Manual city and neighborhood selection always works if declined.',
              },
              {
                heading: 'Private residential addresses',
                body: 'Customer street addresses on service requests are restricted to the customer and assigned professional and are never shown publicly.',
              },
            ]
      }
    />
  )
}

export function TermsPage() {
  const { t, i18n } = useTranslation()
  const isUr = i18n.language === 'ur'
  return (
    <EditorialPage
      eyebrow={t('footer.terms')}
      title={isUr ? 'استعمال کی شرائط۔' : 'Marketplace responsibilities.'}
      sections={
        isUr
          ? [
              {
                heading: 'آزاد پیشہ ور افراد',
                body: 'پلیٹ فارم پر موجود ماہرین خود اپنی قیمتیں اور دستیابی طے کرتے ہیں۔',
              },
            ]
          : [
              {
                heading: 'Independent professionals',
                body: 'Professionals set their own quotations and service neighborhoods. Demo profiles are explicitly labeled.',
              },
            ]
      }
    />
  )
}

export function ContactPage() {
  const { t, i18n } = useTranslation()
  const isUr = i18n.language === 'ur'
  return (
    <EditorialPage
      eyebrow={t('footer.contact')}
      title={isUr ? 'رابطہ کریں۔' : 'Reach the team.'}
      sections={[
        {
          heading: isUr ? 'معاونت' : 'Pilot support',
          body: 'hello@roziroti.pk',
        },
      ]}
    />
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="min-h-dvh bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-[4%] pt-28 pb-24">
        <div className="rr-card p-8 sm:p-12">
          <span className="inline-flex rounded-full bg-[#DBF86D] px-3.5 py-1 text-xs font-bold text-[#161822] uppercase">
            404
          </span>
          <h1 className="rr-display-section mt-4">Page not found.</h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex min-h-12 items-center rounded-full bg-[#3044EE] px-6 text-sm font-bold text-[#FFFFFF]"
            >
              rozi roti.
            </Link>
            <Link
              to="/marketplace"
              className="inline-flex min-h-12 items-center rounded-full border border-[#DCDDD5] bg-[#FFFFFF] px-6 text-sm font-bold text-[#161822]"
            >
              {t('nav.exploreServices')}
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
