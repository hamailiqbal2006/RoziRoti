import { Crosshair, MapPin, X } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../../context/useApp'
import { getAreasForCity, PAKISTAN_CITIES } from '../../data/catalog'

interface LocationModalProps {
  open: boolean
  onClose: () => void
}

export function LocationModal({ open, onClose }: LocationModalProps) {
  const { t } = useTranslation()
  const { location, locationStatus, setLocation, detectBrowserLocation } = useApp()
  const activeCity = PAKISTAN_CITIES.find((c) => c.id === location.cityId) ?? PAKISTAN_CITIES[0]
  const cityAreas = getAreasForCity(activeCity.id)

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#161822]/60 p-0 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-[24px] border border-[#DCDDD5] bg-[#FFFFFF] p-6 shadow-2xl sm:rounded-[24px] sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#DCDDD5] pb-4">
          <div>
            <span className="inline-flex rounded-full bg-[#DBF86D] px-3 py-0.5 text-[11px] font-bold text-[#161822]">
              {t('location.eyebrow')}
            </span>
            <h2
              id="location-modal-title"
              className="mt-2 font-display text-2xl font-bold text-[#161822]"
            >
              {t('location.title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('location.close')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#DCDDD5] bg-[#F6F6F1] text-[#161822] transition-colors hover:border-[#3044EE]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => void detectBrowserLocation()}
            disabled={locationStatus === 'detecting'}
            className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#3044EE] px-5 py-3 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#161822] disabled:opacity-60"
          >
            <Crosshair className="h-4 w-4" />
            {locationStatus === 'detecting' ? t('location.detecting') : t('location.useGps')}
          </button>

          {locationStatus === 'denied' && (
            <p className="mt-3 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-2.5 text-xs font-medium text-[#161822]">
              {t('location.denied')}
            </p>
          )}
          {locationStatus === 'unavailable' && (
            <p className="mt-3 rounded-2xl border border-[#DCDDD5] bg-[#F6F6F1] px-4 py-2.5 text-xs font-medium text-[#161822]">
              {t('location.unavailable')}
            </p>
          )}
          {locationStatus === 'detected' && (
            <p className="mt-3 rounded-2xl bg-[#DBF86D]/60 px-4 py-2.5 text-xs font-bold text-[#161822]">
              {t('location.detected')}
            </p>
          )}
        </div>

        <div className="mt-6">
          <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
            {t('location.cityLabel')}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PAKISTAN_CITIES.map((city) => {
              const selected = city.id === activeCity.id
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    const firstArea = getAreasForCity(city.id)[0]?.id ?? null
                    setLocation({
                      cityId: city.id,
                      areaId: firstArea,
                      source: 'manual',
                    })
                  }}
                  className={`min-h-11 rounded-2xl border px-3.5 py-2 text-start text-sm font-bold transition-colors ${
                    selected
                      ? 'border-[#3044EE] bg-[#3044EE] text-[#FFFFFF]'
                      : 'border-[#DCDDD5] bg-[#F6F6F1] text-[#161822] hover:border-[#3044EE]'
                  }`}
                >
                  {t(`cities.${city.id}`, { defaultValue: city.name })}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-wider text-[#757781] uppercase">
              {t('location.areaLabel', {
                city: t(`cities.${activeCity.id}`, { defaultValue: activeCity.name }),
              })}
            </p>
            <button
              type="button"
              onClick={() => {
                setLocation({ cityId: activeCity.id, areaId: null, source: 'manual' })
                onClose()
              }}
              className="text-xs font-bold text-[#3044EE] underline underline-offset-4"
            >
              {t('location.allAreasInCity', {
                city: t(`cities.${activeCity.id}`, { defaultValue: activeCity.name }),
              })}
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {cityAreas.map((area) => {
              const selected = location.areaId === area.id
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => {
                    setLocation({
                      cityId: activeCity.id,
                      areaId: area.id,
                      source: 'manual',
                    })
                    onClose()
                  }}
                  className={`flex min-h-11 items-center gap-2 rounded-2xl border px-4 py-2.5 text-start text-sm font-semibold transition-colors ${
                    selected
                      ? 'border-[#3044EE] bg-[#DBF86D] text-[#161822]'
                      : 'border-[#DCDDD5] bg-[#F6F6F1] text-[#161822] hover:border-[#3044EE]'
                  }`}
                >
                  <MapPin className="h-4 w-4 shrink-0 text-[#3044EE]" />
                  <span>{area.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
