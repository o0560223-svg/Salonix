import { useState } from 'react'
import type { Lang } from '../lib/supabase'

interface Props { lang: Lang }

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8)
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const MOCK_BOOKINGS = [
  { day: 0, hour: 9, name_ar: 'نورة عبدالله', name_en: 'Noura A.', service_ar: 'قص شعر', service_en: 'Haircut', color: '#E11D6A', duration: 1 },
  { day: 1, hour: 10, name_ar: 'سارة الغامدي', name_en: 'Sara G.', service_ar: 'صبغة', service_en: 'Hair Color', color: '#8B5CF6', duration: 2 },
  { day: 2, hour: 11, name_ar: 'ريم السبيعي', name_en: 'Reem S.', service_ar: 'مانيكير', service_en: 'Manicure', color: '#06B6D4', duration: 1 },
  { day: 3, hour: 14, name_ar: 'منى الشهراني', name_en: 'Mona Sh.', service_ar: 'تسريح', service_en: 'Blowout', color: '#F59E0B', duration: 1 },
  { day: 4, hour: 9, name_ar: 'لمى القحطاني', name_en: 'Lama Q.', service_ar: 'كيراتين', service_en: 'Keratin', color: '#22c55e', duration: 3 },
]

export default function CalendarPage({ lang }: Props) {
  const [today] = useState(new Date())
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const days = isRtl ? DAYS_AR : DAYS_EN

  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    return d
  })

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'التقويم' : 'Calendar'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {today.toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
          style={{ background: 'rgba(225,29,106,0.1)', color: '#E11D6A', border: '1px solid rgba(225,29,106,0.2)', fontFamily: ff }}
        >
          📅 {isRtl ? 'هذا الأسبوع' : 'This Week'}
        </div>
      </div>

      {/* Week grid */}
      <div className="rounded-2xl overflow-hidden" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
        {/* Day headers */}
        <div className="grid" style={{ gridTemplateColumns: '60px repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <div />
          {weekDates.map((d, i) => {
            const isToday = d.toDateString() === today.toDateString()
            return (
              <div key={i} className="py-3 text-center">
                <div className="text-xs mb-1" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
                  {days[i]}
                </div>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold mx-auto"
                  style={{
                    background: isToday ? '#E11D6A' : 'transparent',
                    color: isToday ? '#fff' : 'rgba(255,255,255,0.7)',
                    fontFamily: 'Outfit, sans-serif',
                  }}
                >
                  {d.getDate()}
                </div>
              </div>
            )
          })}
        </div>

        {/* Time slots */}
        <div className="overflow-y-auto" style={{ maxHeight: 480 }}>
          {HOURS.map(hour => (
            <div
              key={hour}
              className="grid"
              style={{ gridTemplateColumns: '60px repeat(7, 1fr)', borderBottom: '1px solid rgba(255,255,255,0.04)', minHeight: 56 }}
            >
              <div className="flex items-start justify-center pt-2 text-xs" style={{ color: 'rgba(255,255,255,0.25)', fontFamily: 'Outfit, sans-serif' }}>
                {hour}:00
              </div>
              {Array.from({ length: 7 }, (_, dayIdx) => {
                const booking = MOCK_BOOKINGS.find(b => b.day === dayIdx && b.hour === hour)
                return (
                  <div key={dayIdx} className="relative p-1" style={{ borderLeft: '1px solid rgba(255,255,255,0.04)' }}>
                    {booking && (
                      <div
                        className="rounded-lg px-2 py-1.5 cursor-pointer transition-opacity hover:opacity-80"
                        style={{
                          background: `${booking.color}18`,
                          border: `1px solid ${booking.color}30`,
                          minHeight: 44 * booking.duration,
                        }}
                      >
                        <div className="text-xs font-semibold truncate" style={{ color: booking.color, fontFamily: ff }}>
                          {isRtl ? booking.name_ar : booking.name_en}
                        </div>
                        <div className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.45)', fontFamily: ff }}>
                          {isRtl ? booking.service_ar : booking.service_en}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
