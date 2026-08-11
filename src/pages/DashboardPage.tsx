import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Invoice, Customer, Service, Inventory } from '../lib/supabase'
import Icon from '../components/Icon'
import { Card, Badge, Button } from '../components/ui'
import { useTheme } from '../contexts/ThemeContext'

interface Props { lang: Lang }

interface DashboardStats {
  todayRevenue: number
  totalRevenue: number
  pendingPayments: number
  todayAppointments: number
  completedAppointments: number
  totalCustomers: number
  lowStockCount: number
}

function StatCard({
  iconName,
  label,
  value,
  sub,
  color = '#22c55e',
}: {
  iconName: string
  label: string
  value: string | number
  sub?: string
  color?: string
}) {
  const { isDark } = useTheme()
  return (
    <Card className="p-4 flex flex-col justify-between hoverEffect">
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}
        >
          <Icon name={iconName} size={18} color={color} />
        </div>
        {sub && (
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}
          >
            {sub}
          </span>
        )}
      </div>
      <div>
        <div
          className="text-2xl font-bold mb-0.5"
          style={{ fontFamily: 'Playfair Display, serif', color: isDark ? '#ffffff' : '#0F172A' }}
        >
          {value}
        </div>
        <div className="text-xs" style={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#64748B' }}>{label}</div>
      </div>
    </Card>
  )
}

export default function DashboardPage({ lang }: Props) {
  const { isDark } = useTheme()
  const isRtl = lang === 'ar'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats>({
    todayRevenue: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    todayAppointments: 0,
    completedAppointments: 0,
    totalCustomers: 0,
    lowStockCount: 0,
  })

  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([])
  const [todayBookings, setTodayBookings] = useState<any[]>([])
  const [topServices, setTopServices] = useState<Service[]>([])
  const [lowStockItems, setLowStockItems] = useState<Inventory[]>([])

  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true)
      const todayStr = new Date().toISOString().split('T')[0]

      const [invRes, custRes, aptRes, servRes, invenRes] = await Promise.all([
        supabase.from('invoices').select('*').order('created_at', { ascending: false }),
        supabase.from('customers').select('id'),
        supabase
          .from('appointments')
          .select('*, customers:customer_id(name), services:service_id(name_ar, name_en, price)')
          .eq('appointment_date', todayStr)
          .order('appointment_time', { ascending: true }),
        supabase.from('services').select('*').limit(5),
        supabase.from('inventory').select('*'),
      ])

      const invoicesData: Invoice[] = invRes.data ?? []
      const activeInvoices = invoicesData.filter(i => i.status !== 'cancelled')

      // Real calculations
      const todayInvoices = invoicesData.filter(i => i.created_at?.slice(0, 10) === todayStr)
      const todayRev = todayInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + Number(i.total || 0), 0)
      const totalRev = invoicesData.filter(i => i.status === 'paid').reduce((sum, i) => sum + Number(i.total || 0), 0)
      const pending = activeInvoices.reduce((sum, i) => sum + Number(i.outstanding_balance || 0), 0)

      const bookings = aptRes.data ?? []
      const completedBookings = bookings.filter(b => b.status === 'completed').length

      const inventoryData: Inventory[] = invenRes.data ?? []
      const lowStock = inventoryData.filter(item => Number(item.quantity) <= Number(item.min_quantity || 5))

      setStats({
        todayRevenue: todayRev,
        totalRevenue: totalRev,
        pendingPayments: pending,
        todayAppointments: bookings.length,
        completedAppointments: completedBookings,
        totalCustomers: custRes.data?.length ?? 0,
        lowStockCount: lowStock.length,
      })

      setRecentInvoices(invoicesData.slice(0, 6))
      setTodayBookings(bookings.slice(0, 5))
      setTopServices((servRes.data as Service[]) ?? [])
      setLowStockItems(lowStock.slice(0, 4))

      setLoading(false)
    }

    fetchDashboardData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-white/50">
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin border-[#E11D6A]" />
      </div>
    )
  }

  const pmethodLabels: Record<string, string> = {
    card: isRtl ? 'شبكة' : 'Card',
    cash: isRtl ? 'كاش' : 'Cash',
    transfer: isRtl ? 'تحويل' : 'Transfer',
    stcpay: 'STC Pay',
  }

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Dashboard Top Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'لوحة التحكم الرئيسية' : 'Enterprise Salon Overview'}
          </h1>
          <p className="text-xs text-white/50 mt-1" style={{ fontFamily: ff }}>
            {isRtl ? 'تحليلات الأداء والمواعيد المباشرة' : 'Live salon performance & booking metrics'}
          </p>
        </div>

        {/* Quick Action Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="pink" dot>
            {isRtl ? 'نظام متكامل' : 'Enterprise SaaS'}
          </Badge>
          <Badge variant="warning" dot>
            {isRtl ? 'الفوترة قيد التطوير' : 'E-Invoicing Under Dev'}
          </Badge>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          iconName="trending"
          label={isRtl ? 'إيرادات اليوم' : "Today's Revenue"}
          value={`${stats.todayRevenue.toLocaleString()} ${cur}`}
          sub={isRtl ? 'اليوم' : 'Today'}
          color="#E11D6A"
        />
        <StatCard
          iconName="money"
          label={isRtl ? 'إجمالي المقبوضات' : 'Total Revenue'}
          value={`${stats.totalRevenue.toLocaleString()} ${cur}`}
          color="#22c55e"
        />
        <StatCard
          iconName="calendar"
          label={isRtl ? 'مواعيد اليوم' : "Today's Bookings"}
          value={stats.todayAppointments}
          sub={`${stats.completedAppointments} ${isRtl ? 'مكتمل' : 'completed'}`}
          color="#3B82F6"
        />
        <StatCard
          iconName="invoice"
          label={isRtl ? 'الرصيد المتبقي المعلق' : 'Pending Payments'}
          value={`${stats.pendingPayments.toLocaleString()} ${cur}`}
          color="#F59E0B"
        />
      </div>

      {/* Operations Grid: Today's Bookings & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Appointments Timeline */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold text-base" style={{ fontFamily: 'Playfair Display, serif' }}>
              {isRtl ? 'مواعيد اليوم المباشرة' : "Today's Schedule"}
            </h3>
            <span className="text-xs text-white/40">{todayBookings.length} {isRtl ? 'حجوزات' : 'bookings'}</span>
          </div>

          {todayBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد مواعيد مسجلة لليوم' : 'No bookings scheduled for today'}</div>
          ) : (
            <div className="space-y-2.5">
              {todayBookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/6 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white bg-white/10 px-2 py-1 rounded-lg">{b.appointment_time}</span>
                    <div>
                      <div className="font-bold text-white">{b.customers?.name}</div>
                      <div className="text-white/50">{b.services?.name_ar} ({b.services?.price} {cur})</div>
                    </div>
                  </div>
                  <Badge variant={b.status === 'completed' ? 'success' : b.status === 'scheduled' ? 'info' : 'warning'}>
                    {b.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Low Stock Alerts & Quick Stats */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <h3 className="text-white font-semibold text-base" style={{ fontFamily: 'Playfair Display, serif' }}>
              {isRtl ? 'تنبيهات المخزون المنخفض' : 'Low Stock Alerts'}
            </h3>
            <Badge variant={stats.lowStockCount > 0 ? 'danger' : 'success'}>
              {stats.lowStockCount} {isRtl ? 'منتجات' : 'items'}
            </Badge>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-emerald-400 font-medium">✓ {isRtl ? 'جميع المنتجات متوفرة بكميات ممتازة' : 'All products stock levels healthy'}</div>
          ) : (
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs">
                  <span className="font-semibold text-white">{isRtl ? item.name_ar : item.name_en}</span>
                  <span className="text-red-300 font-mono font-bold">{item.quantity} {item.unit}</span>
                </div>
              ))}
            </div>
          )}

          {/* Quick Service Performance */}
          <div className="pt-3 border-t border-white/8">
            <div className="text-xs text-white/50 mb-2 font-semibold">{isRtl ? 'أبرز الخدمات بالترتيب' : 'Top Services'}</div>
            <div className="space-y-1.5">
              {topServices.map((s) => (
                <div key={s.id} className="flex justify-between text-xs text-white/70">
                  <span>{s.name_ar}</span>
                  <span className="font-semibold text-emerald-400">{s.price} {cur}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Invoices Table */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-white/6 flex items-center justify-between">
          <h3 className="text-white font-semibold text-base" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'أحدث الفواتير المسجلة' : 'Recent Invoices'}
          </h3>
          <span className="text-xs text-white/40">{recentInvoices.length} {isRtl ? 'فواتير' : 'invoices'}</span>
        </div>

        {recentInvoices.length === 0 ? (
          <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد فواتير بعد' : 'No invoices created yet'}</div>
        ) : (
          <div className="table-responsive-container">
            <table className="w-full text-xs text-start">
              <thead className="bg-white/4 border-b border-white/6">
                <tr>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'رقم الفاتورة' : 'Invoice #'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'العميل' : 'Customer'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'طريقة الدفع' : 'Payment'}</th>
                  <th className="p-3.5 text-end text-white/40 font-semibold">{isRtl ? 'الإجمالي' : 'Total'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'التاريخ' : 'Date'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/3 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-white">{inv.invoice_number}</td>
                    <td className="p-3.5 font-semibold text-white">{inv.customer_name}</td>
                    <td className="p-3.5 text-white/70">{pmethodLabels[inv.payment_method] || inv.payment_method}</td>
                    <td className="p-3.5 text-end font-bold text-emerald-400">{Number(inv.total).toLocaleString()} {cur}</td>
                    <td className="p-3.5 text-center">
                      <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'cancelled' ? 'danger' : 'warning'}>
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-white/40">{new Date(inv.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

