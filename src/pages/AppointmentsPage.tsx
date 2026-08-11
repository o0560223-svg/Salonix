import { useEffect, useState } from 'react'
import { supabase, Customer, Staff, Service } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button, Badge, Modal, Card, Select, useToast } from '../components/ui'

interface Props { lang?: 'ar' | 'en' }

const statusVariants: Record<string, 'info' | 'warning' | 'success' | 'danger' | 'neutral'> = {
  scheduled: 'info',
  in_progress: 'warning',
  completed: 'success',
  cancelled: 'danger',
  no_show: 'neutral',
}

const statusLabels: Record<string, { ar: string; en: string }> = {
  scheduled: { ar: 'مجدول', en: 'Scheduled' },
  in_progress: { ar: 'جاري تنفيذ الخدمة', en: 'In Progress' },
  completed: { ar: 'مكتمل', en: 'Completed' },
  cancelled: { ar: 'ملغي', en: 'Cancelled' },
  no_show: { ar: 'لم يحضر', en: 'No Show' },
}

export function AppointmentsPage({ lang = 'ar' }: Props) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const { showToast } = useToast()

  const [appointments, setAppointments] = useState<any[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    customer_id: '',
    staff_id: '',
    service_id: '',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '10:00',
    duration_minutes: 30,
    notes: '',
    status: 'scheduled',
  })

  const [searchCustomer, setSearchCustomer] = useState('')
  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchCustomer.toLowerCase()) ||
    c.phone.includes(searchCustomer)
  )

  useEffect(() => { loadStaticData() }, [])
  useEffect(() => { loadAppointmentsForDate() }, [selectedDate])

  async function loadStaticData() {
    try {
      const [customersRes, staffRes, servicesRes] = await Promise.all([
        supabase.from('customers').select('*').order('name'),
        supabase.from('staff').select('*').eq('active', true).order('name_ar'),
        supabase.from('services').select('*').eq('active', true).order('name_ar'),
      ])

      setCustomers(customersRes.data || [])
      setStaff(staffRes.data || [])
      setServices(servicesRes.data || [])
      setLoading(false)
    } catch (error) {
      console.error('Error loading data:', error)
      setLoading(false)
    }
  }

  async function loadAppointmentsForDate() {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          customers:customer_id (name, phone),
          staff:staff_id (name_ar, name_en),
          services:service_id (name_ar, name_en, duration, price)
        `)
        .eq('appointment_date', selectedDate)
        .order('appointment_time', { ascending: true })

      if (error) throw error
      setAppointments(data || [])
    } catch (error) {
      console.error('Error loading appointments:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!form.customer_id || !form.service_id || !form.appointment_date || !form.appointment_time) {
      showToast(isRtl ? 'الرجاء ملء الحقول المطلوبة' : 'Please fill all required fields', 'error')
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        const { error } = await supabase
          .from('appointments')
          .update({
            ...form,
            staff_id: form.staff_id || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId)

        if (error) throw error
        showToast(isRtl ? 'تم تحديث الموعد' : 'Appointment updated', 'success')
      } else {
        const { error } = await supabase
          .from('appointments')
          .insert([{
            ...form,
            staff_id: form.staff_id || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }])

        if (error) throw error
        showToast(isRtl ? 'تم إنشاء الموعد بنجاح' : 'Appointment booked successfully', 'success')
      }

      resetForm()
      setShowModal(false)
      loadAppointmentsForDate()
    } catch (error: any) {
      showToast(error.message || 'Error saving appointment', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(isRtl ? 'هل أنت تأكد من حذف هذا الموعد؟' : 'Are you sure you want to delete this appointment?')) return

    try {
      const { error } = await supabase.from('appointments').delete().eq('id', id)
      if (error) throw error
      showToast(isRtl ? 'تم حذف الموعد' : 'Appointment deleted', 'info')
      loadAppointmentsForDate()
    } catch (error: any) {
      showToast(error.message || 'Error deleting', 'error')
    }
  }

  async function handleStatusChange(id: string, newStatus: string) {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (error) throw error
      showToast(isRtl ? 'تم تغيير حالة الموعد' : 'Status updated', 'success')
      loadAppointmentsForDate()
    } catch (error: any) {
      showToast(error.message || 'Error updating status', 'error')
    }
  }

  // Create Invoice from Appointment Checkout
  async function handleQuickCheckout(apt: any) {
    try {
      const invoiceNumber = `INV-${Date.now()}`
      const servicePrice = Number(apt.services?.price || 0)
      const subtotal = servicePrice
      const vat = subtotal * 0.15
      const total = subtotal + vat

      const { data: invData, error: invError } = await supabase
        .from('invoices')
        .insert([{
          invoice_number: invoiceNumber,
          customer_id: apt.customer_id,
          appointment_id: apt.id,
          customer_name: apt.customers?.name || (isRtl ? 'عميل' : 'Customer'),
          subtotal: subtotal,
          discount: 0,
          vat: vat,
          total: total,
          payment_method: 'card',
          status: 'unpaid',
          outstanding_balance: total,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }])
        .select()

      if (invError) throw invError

      const invoiceId = invData[0].id
      await supabase.from('invoice_items').insert([{
        invoice_id: invoiceId,
        service_id: apt.service_id,
        item_type: 'service',
        description: apt.services?.name_ar || 'Service',
        quantity: 1,
        unit_price: servicePrice,
        discount: 0,
        tax: vat,
        total: total,
        created_at: new Date().toISOString(),
      }])

      await supabase.from('appointments').update({ status: 'completed' }).eq('id', apt.id)

      showToast(isRtl ? `تم إنشاء الفاتورة ${invoiceNumber} وإكمال الموعد` : `Invoice ${invoiceNumber} created & appointment completed`, 'success')
      loadAppointmentsForDate()
    } catch (error: any) {
      showToast(error.message || 'Error creating invoice from appointment', 'error')
    }
  }

  function resetForm() {
    setForm({
      customer_id: '',
      staff_id: '',
      service_id: '',
      appointment_date: selectedDate,
      appointment_time: '10:00',
      duration_minutes: 30,
      notes: '',
      status: 'scheduled',
    })
    setEditingId(null)
    setSearchCustomer('')
  }

  function openEdit(appointment: any) {
    setForm({
      customer_id: appointment.customer_id,
      staff_id: appointment.staff_id || '',
      service_id: appointment.service_id,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      duration_minutes: appointment.duration_minutes,
      notes: appointment.notes || '',
      status: appointment.status,
    })
    setEditingId(appointment.id)
    setShowModal(true)
  }

  return (
    <div className="space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Add / Edit Appointment Modal */}
      {showModal && (
        <Modal
          title={editingId ? (isRtl ? 'تعديل موعد' : 'Edit Appointment') : (isRtl ? 'حجز موعد جديد' : 'New Appointment')}
          onClose={() => setShowModal(false)}
          size="lg"
        >
          <div className="space-y-4" dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Customer Section */}
            <div className="p-3.5 rounded-2xl bg-white/4 border border-white/6 space-y-3">
              <label className="block text-xs font-semibold text-white/80">{isRtl ? 'اختيار العميل *' : 'Select Customer *'}</label>
              <Input
                placeholder={isRtl ? 'ابحث بالاسم أو رقم الجوال...' : 'Search by name or phone...'}
                value={searchCustomer}
                onChange={(e) => setSearchCustomer(e.target.value)}
                icon={<Icon name="search" size={15} />}
              />
              {searchCustomer && (
                <div className="rounded-xl border border-white/10 max-h-36 overflow-y-auto bg-[#162032] divide-y divide-white/6 text-xs">
                  {filteredCustomers.length === 0 ? (
                    <div className="p-3 text-white/40">{isRtl ? 'لا يوجد نتائج' : 'No customers found'}</div>
                  ) : (
                    filteredCustomers.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => {
                          setForm({ ...form, customer_id: c.id })
                          setSearchCustomer('')
                        }}
                        className="p-2.5 hover:bg-white/5 cursor-pointer flex justify-between items-center"
                      >
                        <span className="font-semibold text-white">{c.name}</span>
                        <span className="text-white/40 font-mono" dir="ltr">{c.phone}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
              {form.customer_id && (
                <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                  ✓ {isRtl ? 'العميل المختار:' : 'Selected Client:'} {customers.find(c => c.id === form.customer_id)?.name}
                </div>
              )}
            </div>

            {/* Service & Staff Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label={isRtl ? 'الخدمة المطلوبة *' : 'Service *'}
                value={form.service_id}
                onChange={(e) => {
                  const srv = services.find(s => s.id === e.target.value)
                  setForm({
                    ...form,
                    service_id: e.target.value,
                    duration_minutes: srv?.duration || 30,
                  })
                }}
              >
                <option value="">{isRtl ? '-- اختر الخدمة --' : '-- Select Service --'}</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_ar} ({s.duration} min • {s.price} {cur})
                  </option>
                ))}
              </Select>

              <Select
                label={isRtl ? 'الموظف / الأخصائية' : 'Staff / Specialist'}
                value={form.staff_id}
                onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
              >
                <option value="">{isRtl ? '-- اختياري (أي موظف) --' : '-- Optional (Any staff) --'}</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name_ar} ({s.role_ar})
                  </option>
                ))}
              </Select>
            </div>

            {/* Date, Time & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label={isRtl ? 'التاريخ *' : 'Date *'}
                type="date"
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
              />
              <Input
                label={isRtl ? 'وقت الحجز *' : 'Time *'}
                type="time"
                value={form.appointment_time}
                onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
              />
              <Input
                label={isRtl ? 'المدة (دقيقة)' : 'Duration (min)'}
                type="number"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: parseInt(e.target.value) || 30 })}
              />
            </div>

            {/* Status Select */}
            <Select
              label={isRtl ? 'حالة الموعد' : 'Appointment Status'}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v[isRtl ? 'ar' : 'en'] }))}
            />

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1">{isRtl ? 'ملاحظات إضافية' : 'Notes'}</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={isRtl ? 'أي تفاصيل خاصة بالحجز...' : 'Special instructions...'}
                className="input-field w-full rounded-xl p-3 text-sm min-h-20"
                style={{ fontFamily: ff }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="primary" size="md" onClick={handleSave} loading={saving} fullWidth>
                {isRtl ? 'حفظ الموعد' : 'Save Appointment'}
              </Button>
              <Button variant="ghost" size="md" onClick={() => setShowModal(false)} disabled={saving} fullWidth>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'جدول المواعيد والحجوزات' : 'Appointments & Schedule'}
          </h1>
          <p className="text-xs text-white/50 mt-1" style={{ fontFamily: ff }}>
            {isRtl ? 'إدارة حجز الخدمات والموظفين' : 'Manage client bookings and staff schedule'}
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => { resetForm(); setShowModal(true) }} icon={<Icon name="plus" size={16} />}>
          {isRtl ? 'موعد جديد' : 'New Appointment'}
        </Button>
      </div>

      {/* Date Bar & Controls */}
      <Card className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E11D6A]/10 border border-[#E11D6A]/20 flex items-center justify-center">
            <Icon name="calendar" size={20} color="#E11D6A" />
          </div>
          <div>
            <div className="text-white font-bold text-sm" style={{ fontFamily: ff }}>
              {new Date(selectedDate).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div className="text-xs text-white/40">{appointments.length} {isRtl ? 'مواعيد مسجلة اليوم' : 'bookings today'}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const d = new Date(selectedDate)
              d.setDate(d.getDate() - 1)
              setSelectedDate(d.toISOString().split('T')[0])
            }}
          >
            {isRtl ? '← اليوم السابق' : '← Previous'}
          </Button>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto py-1.5 text-xs"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const d = new Date(selectedDate)
              d.setDate(d.getDate() + 1)
              setSelectedDate(d.toISOString().split('T')[0])
            }}
          >
            {isRtl ? 'اليوم التالي →' : 'Next →'}
          </Button>
        </div>
      </Card>

      {/* Appointments List / Schedule View */}
      <Card className="p-5">
        {loading ? (
          <div className="p-12 text-center text-xs text-white/40">{isRtl ? 'جارٍ تحميل جدول المواعيد...' : 'Loading schedule...'}</div>
        ) : appointments.length === 0 ? (
          <div className="p-12 text-center">
            <Icon name="calendar" size={40} color="rgba(255,255,255,0.2)" className="mx-auto mb-3" />
            <h3 className="text-white font-semibold text-base mb-1">{isRtl ? 'لا توجد مواعيد بهذا التاريخ' : 'No appointments on this date'}</h3>
            <p className="text-xs text-white/40 max-w-sm mx-auto mb-4">{isRtl ? 'قم بإضافة موعد جديد للعميل أو اختر تاريخاً آخر' : 'Book a new appointment or pick another date'}</p>
            <Button variant="primary" size="sm" onClick={() => { resetForm(); setShowModal(true) }}>
              {isRtl ? '+ إضافة موعد الآن' : '+ Book Appointment'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl bg-white/4 border border-white/6 hover:border-white/15 transition-all gap-4"
              >
                {/* Left Time & Customer Info */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="px-3 py-2 rounded-xl bg-white/6 border border-white/10 text-center shrink-0 font-mono text-sm font-bold text-white">
                    {apt.appointment_time}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm truncate">{apt.customers?.name}</span>
                      <span className="text-xs text-white/40 font-mono" dir="ltr">{apt.customers?.phone}</span>
                    </div>
                    <div className="text-xs text-white/60 mt-0.5">
                      <span className="font-medium text-[#E11D6A]">{apt.services?.name_ar}</span> • {apt.duration_minutes} {isRtl ? 'دقيقة' : 'min'} ({Number(apt.services?.price || 0).toLocaleString()} {cur})
                    </div>
                    {apt.staff && (
                      <div className="text-[11px] text-white/40 mt-0.5">
                        👤 {isRtl ? 'الموظفة' : 'Staff'}: {apt.staff.name_ar}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Status & Actions */}
                <div className="flex items-center gap-2 flex-wrap shrink-0 justify-end">
                  <Badge variant={statusVariants[apt.status] || 'neutral'} dot>
                    {statusLabels[apt.status]?.[isRtl ? 'ar' : 'en'] || apt.status}
                  </Badge>

                  {/* Status Dropdown */}
                  <Select
                    value={apt.status}
                    onChange={(e) => handleStatusChange(apt.id, e.target.value)}
                    className="py-1 px-2.5 text-xs w-auto rounded-lg"
                    options={Object.entries(statusLabels).map(([k, v]) => ({ value: k, label: v[isRtl ? 'ar' : 'en'] }))}
                  />

                  {/* Quick Invoice / Checkout Button */}
                  {apt.status !== 'cancelled' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleQuickCheckout(apt)}
                      icon={<Icon name="pos" size={14} />}
                    >
                      {isRtl ? 'محاسبة / فاتورة' : 'Checkout'}
                    </Button>
                  )}

                  <Button variant="ghost" size="sm" onClick={() => openEdit(apt)} icon={<Icon name="edit" size={14} />}>
                    {isRtl ? 'تعديل' : 'Edit'}
                  </Button>

                  <Button variant="ghost" size="sm" onClick={() => handleDelete(apt.id)} className="text-red-400 hover:bg-red-500/10">
                    <Icon name="trash" size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

