import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Customer, Service, Staff, Appointment, Invoice, InvoiceItem } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button, Card, Select, Badge, Modal, useToast } from '../components/ui'
import { useTheme } from '../contexts/ThemeContext'
import { ThermalReceipt } from '../components/ThermalReceipt'

interface Props {
  lang?: Lang
}

interface SelectedItem {
  id: string
  item_type: 'service' | 'product'
  service_id?: string
  product_id?: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  tax: number
  total: number
  staff_id?: string
}

export function CreateInvoicePage({ lang = 'ar' }: Props) {
  const { isDark } = useTheme()
  const { showToast } = useToast()
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  // Data sources
  const [customers, setCustomers] = useState<Customer[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [inventory, setInventory] = useState<any[]>([])
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

  // Tax Controls (Determined by salon owner or cashier toggle)
  const [applyTax, setApplyTax] = useState(true)
  const [taxRate, setTaxRate] = useState(15)

  // Steps: 1 = Customer, 2 = Items & Staff, 3 = Payment & Summary, 4 = Success
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1)

  // Form State
  const [isWalkIn, setIsWalkIn] = useState(false)
  const [searchCustomer, setSearchCustomer] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)

  // Line items
  const [items, setItems] = useState<SelectedItem[]>([])
  const [itemType, setItemType] = useState<'service' | 'product'>('service')
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [itemQty, setItemQty] = useState(1)
  const [itemStaffId, setItemStaffId] = useState('')

  // Quick Add Customer modal
  const [showAddCustomer, setShowAddCustomer] = useState(false)
  const [newCustName, setNewCustName] = useState('')
  const [newCustPhone, setNewCustPhone] = useState('')
  const [addingCust, setAddingCust] = useState(false)

  // Payment details
  const [discount, setDiscount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState<string>('card')
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('paid')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Created invoice state for step 4
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null)
  const [createdItems, setCreatedItems] = useState<InvoiceItem[]>([])
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [salonName, setSalonName] = useState('Salonix')
  const printRef = useRef<HTMLDivElement>(null)

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)
  const totalAfterDiscount = Math.max(subtotal - discount, 0)
  const vat = applyTax ? totalAfterDiscount * (taxRate / 100) : 0
  const grandTotal = totalAfterDiscount + vat

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (selectedCustomer) {
      loadCustomerAppointments(selectedCustomer.id)
    } else {
      setAppointments([])
      setSelectedAppointment(null)
    }
  }, [selectedCustomer])

  async function loadInitialData() {
    setLoading(true)
    try {
      const [custRes, servRes, invRes, staffRes, settingsRes] = await Promise.all([
        supabase.from('customers').select('*').order('name'),
        supabase.from('services').select('*').eq('active', true).order('name_ar'),
        supabase.from('inventory').select('*').eq('active', true).order('name_ar'),
        supabase.from('staff').select('*').eq('active', true).order('name_ar'),
        supabase.from('salon_settings').select('*').limit(1).maybeSingle(),
      ])

      setCustomers(custRes.data || [])
      setServices(servRes.data || [])
      setInventory(invRes.data || [])
      setStaffList(staffRes.data || [])
      if (settingsRes.data) {
        setSalonName(isRtl ? settingsRes.data.salon_name_ar : settingsRes.data.salon_name_en)
        if (settingsRes.data.tax_enabled !== undefined) {
          setApplyTax(settingsRes.data.tax_enabled)
        }
        if (settingsRes.data.tax_rate !== undefined) {
          setTaxRate(settingsRes.data.tax_rate)
        }
      }
    } catch (err: any) {
      console.error('Error loading invoice wizard data:', err)
      showToast(err.message || (isRtl ? 'حدث خطأ أثناء تحميل البيانات' : 'Error loading data'), 'error')
    } finally {
      setLoading(false)
    }
  }

  async function loadCustomerAppointments(customerId: string) {
    try {
      const { data } = await supabase
        .from('appointments')
        .select('*')
        .eq('customer_id', customerId)
        .neq('status', 'invoiced')
        .order('appointment_date', { ascending: false })

      setAppointments(data || [])
    } catch (err) {
      console.error('Error loading appointments:', err)
    }
  }

  // Handle Quick Add Customer
  async function handleCreateCustomer() {
    if (!newCustName.trim() || !newCustPhone.trim()) {
      showToast(isRtl ? 'يرجى إدخال اسم ورقم هاتف العميل' : 'Please enter customer name and phone', 'error')
      return
    }
    setAddingCust(true)
    try {
      const { data, error } = await supabase
        .from('customers')
        .insert({
          name: newCustName.trim(),
          phone: newCustPhone.trim(),
          gender: 'female',
          city_ar: 'الرياض',
          loyalty_points: 0,
        })
        .select()
        .single()

      if (error) throw error
      showToast(isRtl ? 'تم إضافة العميل بنجاح' : 'Customer added successfully', 'success')
      setCustomers(prev => [data, ...prev])
      setSelectedCustomer(data)
      setIsWalkIn(false)
      setShowAddCustomer(false)
      setNewCustName('')
      setNewCustPhone('')
    } catch (err: any) {
      showToast(err.message || (isRtl ? 'فشل إضافة العميل' : 'Failed to add customer'), 'error')
    } finally {
      setAddingCust(false)
    }
  }

  // Handle Adding Item to Cart
  function handleAddItem() {
    if (itemType === 'service') {
      if (!selectedServiceId) {
        showToast(isRtl ? 'اختر خدمة مضافة' : 'Please select a service', 'warning')
        return
      }
      const service = services.find(s => s.id === selectedServiceId)
      if (!service) return

      const unitPrice = Number(service.price || 0)
      const itemSub = unitPrice * itemQty
      const itemTax = applyTax ? itemSub * (taxRate / 100) : 0

      const newItem: SelectedItem = {
        id: Math.random().toString(36).substring(2, 9),
        item_type: 'service',
        service_id: service.id,
        description: isRtl ? service.name_ar : service.name_en,
        quantity: itemQty,
        unit_price: unitPrice,
        discount: 0,
        tax: itemTax,
        total: itemSub + itemTax,
        staff_id: itemStaffId || undefined,
      }

      setItems(prev => [...prev, newItem])
      setSelectedServiceId('')
    } else {
      if (!selectedProductId) {
        showToast(isRtl ? 'اختر منتجاً من المخزون' : 'Please select a product', 'warning')
        return
      }
      const prod = inventory.find(p => p.id === selectedProductId)
      if (!prod) return

      const unitPrice = Number(prod.sell_price || 0)
      const itemSub = unitPrice * itemQty
      const itemTax = applyTax ? itemSub * (taxRate / 100) : 0

      const newItem: SelectedItem = {
        id: Math.random().toString(36).substring(2, 9),
        item_type: 'product',
        product_id: prod.id,
        description: isRtl ? prod.name_ar : prod.name_en,
        quantity: itemQty,
        unit_price: unitPrice,
        discount: 0,
        tax: itemTax,
        total: itemSub + itemTax,
        staff_id: itemStaffId || undefined,
      }

      setItems(prev => [...prev, newItem])
      setSelectedProductId('')
    }
    setItemQty(1)
  }

  function handleRemoveItem(id: string) {
    setItems(prev => prev.filter(i => i.id !== id))
  }

  // Handle appointment auto-add
  function handleSelectAppointment(apt: Appointment) {
    setSelectedAppointment(apt)
    const service = services.find(s => s.id === apt.service_id)
    if (service && !items.some(i => i.service_id === apt.service_id)) {
      const unitPrice = Number(service.price || 0)
      const itemSub = unitPrice * 1
      const itemTax = applyTax ? itemSub * (taxRate / 100) : 0
      setItems(prev => [
        ...prev,
        {
          id: Math.random().toString(36).substring(2, 9),
          item_type: 'service',
          service_id: service.id,
          description: isRtl ? service.name_ar : service.name_en,
          quantity: 1,
          unit_price: unitPrice,
          discount: 0,
          tax: itemTax,
          total: itemSub + itemTax,
          staff_id: apt.staff_id || undefined,
        },
      ])
      showToast(isRtl ? 'تم إضافة خدمة الموعد تلقائياً' : 'Appointment service added', 'info')
    }
  }

  // Create Invoice Submission to Supabase
  async function handleCreateInvoice() {
    if (!isWalkIn && !selectedCustomer) {
      showToast(isRtl ? 'يرجى تحديد العميل أو اختيار عميل عابر' : 'Please select a customer or walk-in option', 'error')
      setCurrentStep(1)
      return
    }

    if (items.length === 0) {
      showToast(isRtl ? 'يرجى إضافة خدمة أو منتج واحد على الأقل' : 'Please add at least one line item', 'error')
      setCurrentStep(2)
      return
    }

    setSubmitting(true)
    try {
      const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`
      const customerName = isWalkIn ? (isRtl ? 'عميل عابر' : 'Walk-in Client') : (selectedCustomer?.name || (isRtl ? 'عميل عابر' : 'Walk-in Client'))
      const customerId = !isWalkIn && selectedCustomer ? selectedCustomer.id : null

      const payload: any = {
        invoice_number: invoiceNumber,
        customer_name: customerName,
        subtotal: subtotal,
        discount: discount,
        vat: vat,
        total: grandTotal,
        payment_method: paymentMethod,
        status: paymentStatus,
        outstanding_balance: paymentStatus === 'paid' ? 0 : grandTotal,
        tax_status: applyTax ? 'active' : 'exempt',
        zatca_status: 'under_development',
      }

      if (customerId) payload.customer_id = customerId
      if (selectedAppointment?.id) payload.appointment_id = selectedAppointment.id
      if (items[0]?.staff_id) payload.staff_id = items[0].staff_id

      let invoiceData: any = null
      let currentPayload = { ...payload }
      let invoiceError: any = null

      for (let attempt = 0; attempt < 6; attempt++) {
        const res = await supabase
          .from('invoices')
          .insert(currentPayload)
          .select('*')
          .single()

        if (!res.error && res.data) {
          invoiceData = res.data
          invoiceError = null
          break
        }

        invoiceError = res.error
        if (res.error?.message?.includes('schema cache')) {
          const match = res.error.message.match(/Could not find the '([^']+)' column/)
          if (match && match[1]) {
            const missingColumn = match[1]
            console.warn(`Database schema cache missing column '${missingColumn}'. Stripping and retrying...`)
            delete currentPayload[missingColumn]
            continue
          }
        }
        break
      }

      if (invoiceError) throw invoiceError
      if (!invoiceData) throw new Error(isRtl ? 'تعذر إنشاء الفاتورة في قاعدة البيانات' : 'Failed to return inserted invoice')

      // Insert Invoice Items safely
      const itemsToInsert = items.map(it => ({
        invoice_id: invoiceData.id,
        service_id: it.service_id || null,
        product_id: it.product_id || null,
        item_type: it.item_type,
        description: it.description,
        quantity: it.quantity,
        unit_price: it.unit_price,
        discount: it.discount || 0,
        tax: it.tax || 0,
        total: it.total,
        created_at: new Date().toISOString(),
      }))

      const { error: itemsError } = await supabase.from('invoice_items').insert(itemsToInsert)
      if (itemsError) throw itemsError

      // Update appointment status if linked
      if (selectedAppointment) {
        await supabase
          .from('appointments')
          .update({ status: 'invoiced', updated_at: new Date().toISOString() })
          .eq('id', selectedAppointment.id)
      }

      // Update loyalty points if paid & customer exists
      if (paymentStatus === 'paid' && selectedCustomer) {
        const addedPoints = Math.floor(grandTotal)
        await supabase
          .from('customers')
          .update({ loyalty_points: (selectedCustomer.loyalty_points || 0) + addedPoints })
          .eq('id', selectedCustomer.id)
      }

      // Fetch inserted items for print preview
      const { data: insertedItems } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceData.id)

      setCreatedInvoice(invoiceData)
      setCreatedItems(insertedItems || [])
      setCurrentStep(4)
      showToast(isRtl ? `✓ تم إنشاء الفاتورة بنجاح: ${invoiceNumber}` : `Invoice created: ${invoiceNumber}`, 'success')
    } catch (err: any) {
      console.error('Invoice creation failure details:', err)
      const errTxt = err.message || (isRtl ? 'حدث خطأ أثناء إنشاء الفاتورة' : 'Error creating invoice')
      showToast(errTxt, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // Print Receipt handler
  function handlePrintReceipt() {
    if (!createdInvoice) return
    const win = window.open('', '_blank', 'width=420,height=680')
    if (!win) return
    win.document.write(`
      <html dir="${isRtl ? 'rtl' : 'ltr'}">
      <head>
        <title>Receipt ${createdInvoice.invoice_number}</title>
        <meta charset="UTF-8">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: ${isRtl ? "'Noto Sans Arabic', sans-serif" : "'Outfit', sans-serif"}; direction: ${isRtl ? 'rtl' : 'ltr'}; padding: 12px; font-size: 12px; color: #111; }
          .receipt { width: 290px; margin: 0 auto; padding: 14px; border: 1px solid #ddd; border-radius: 8px; }
          .center { text-align: center; }
          .logo { width: 36px; height: 36px; background: #E11D6A; border-radius: 8px; color: #fff; margin: 0 auto 6px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; }
          .row { display: flex; justify-content: space-between; padding: 3px 0; }
          .divider { border-top: 1px dashed #bbb; margin: 8px 0; }
          .total { font-weight: 700; font-size: 14px; border-top: 1.5px solid #111; padding-top: 6px; margin-top: 4px; }
          .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #dcfce7; color: #166534; }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="center">
            <div class="logo">S</div>
            <div style="font-size:15px;font-weight:700;">${salonName}</div>
            <div style="font-size:11px;color:#555;margin-top:2px;">${isRtl ? 'فاتورة ضريبية مبسطة' : 'Simplified Invoice'}</div>
            <div style="font-size:11px;color:#555;">${createdInvoice.invoice_number}</div>
          </div>
          <div class="divider"></div>
          <div class="row"><span>${isRtl ? 'العميل:' : 'Customer:'}</span><strong>${createdInvoice.customer_name}</strong></div>
          <div class="row"><span>${isRtl ? 'التاريخ:' : 'Date:'}</span><span>${new Date(createdInvoice.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</span></div>
          <div class="row"><span>${isRtl ? 'طريقة الدفع:' : 'Payment:'}</span><span>${createdInvoice.payment_method}</span></div>
          <div class="divider"></div>
          ${createdItems.map(i => `<div class="row"><span>${i.description} (x${i.quantity})</span><span>${Number(i.total).toFixed(2)} ${cur}</span></div>`).join('')}
          <div class="divider"></div>
          <div class="row"><span>${isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span><span>${Number(createdInvoice.subtotal).toFixed(2)} ${cur}</span></div>
          ${Number(createdInvoice.discount || 0) > 0 ? `<div class="row"><span>${isRtl ? 'الخصم:' : 'Discount:'}</span><span>-${Number(createdInvoice.discount).toFixed(2)} ${cur}</span></div>` : ''}
          <div class="row"><span>${isRtl ? `الضريبة (${applyTax ? taxRate : 0}%):` : `VAT (${applyTax ? taxRate : 0}%):`}</span><span>${Number(createdInvoice.vat || 0).toFixed(2)} ${cur}</span></div>
          <div class="row total"><span>${isRtl ? 'الإجمالي الكلي:' : 'Total:'}</span><span style="color:#E11D6A">${Number(createdInvoice.total).toFixed(2)} ${cur}</span></div>
          <div class="center" style="margin-top:10px;"><span class="badge">${createdInvoice.status.toUpperCase()}</span></div>
          <div class="center" style="margin-top:12px;font-size:10px;color:#777;">${isRtl ? 'شكراً لزيارتكم — سالونيكس' : 'Thank you — Salonix'}</div>
        </div>
        <script>window.onload=()=>{window.print();window.close();}<\/script>
      </body>
      </html>
    `)
    win.document.close()
  }

  function resetWizard() {
    setCurrentStep(1)
    setSelectedCustomer(null)
    setIsWalkIn(false)
    setSelectedAppointment(null)
    setItems([])
    setDiscount(0)
    setNotes('')
    setCreatedInvoice(null)
    setCreatedItems([])
    setPaymentStatus('paid')
    setPaymentMethod('card')
  }

  const filteredCustomers = searchCustomer
    ? customers.filter(c => c.name.toLowerCase().includes(searchCustomer.toLowerCase()) || c.phone.includes(searchCustomer))
    : []

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#E11D6A] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-white/50">{isRtl ? 'جارٍ تحميل نظام الفواتير...' : 'Loading invoice system...'}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Quick Add Customer Modal */}
      {showAddCustomer && (
        <Modal
          title={isRtl ? 'إضافة عميل جديد' : 'Quick Add Customer'}
          onClose={() => setShowAddCustomer(false)}
          size="md"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'الاسم الكامل *' : 'Full Name *'}</label>
              <Input
                placeholder={isRtl ? 'مثال: نورة الشمري' : 'e.g. Sara Ahmed'}
                value={newCustName}
                onChange={e => setNewCustName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'رقم الجوال *' : 'Phone Number *'}</label>
              <Input
                placeholder="05XXXXXXXX"
                value={newCustPhone}
                onChange={e => setNewCustPhone(e.target.value)}
                dir="ltr"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="primary" size="md" onClick={handleCreateCustomer} loading={addingCust} fullWidth>
                {isRtl ? 'حفظ واختيار العميل' : 'Save & Select'}
              </Button>
              <Button variant="ghost" size="md" onClick={() => setShowAddCustomer(false)} disabled={addingCust} fullWidth>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Page Header & Wizard Steps Progress Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'إنشاء فاتورة جديدة' : 'Create New Invoice'}
          </h1>
          <p className="text-xs text-white/50 mt-1" style={{ fontFamily: ff }}>
            {isRtl ? 'إصدار فواتير المبيعات وتتبع الحسابات بسهولة' : 'Issue sales invoices and track financials seamlessly'}
          </p>
        </div>

        {/* Wizard Steps Navigation */}
        <div className="flex items-center gap-2 bg-white/4 p-1.5 rounded-2xl border border-white/8">
          {[
            { step: 1, label: isRtl ? '١. العميل' : '1. Client', icon: 'user' },
            { step: 2, label: isRtl ? '٢. الخدمات' : '2. Items', icon: 'scissors' },
            { step: 3, label: isRtl ? '٣. الدفع والضريبة' : '3. Payment & Tax', icon: 'money' },
            { step: 4, label: isRtl ? '٤. طباعة' : '4. Receipt', icon: 'print' },
          ].map(st => {
            const isActive = currentStep === st.step
            const isDone = currentStep > st.step
            return (
              <button
                key={st.step}
                onClick={() => {
                  if (st.step < currentStep || (st.step === 2 && (selectedCustomer || isWalkIn)) || (st.step === 3 && items.length > 0)) {
                    setCurrentStep(st.step as any)
                  }
                }}
                disabled={st.step > currentStep && ((st.step === 2 && !selectedCustomer && !isWalkIn) || (st.step === 3 && items.length === 0))}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#E11D6A] text-white shadow-lg shadow-[#E11D6A]/30'
                    : isDone
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-white/40 opacity-60 cursor-not-allowed'
                }`}
                style={{ fontFamily: ff }}
              >
                <Icon name={isDone ? 'check' : st.icon} size={14} />
                <span>{st.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── STEP 1: CUSTOMER SELECTION ────────────────────────────────────────── */}
      {currentStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Main selection box */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#E11D6A]/10 flex items-center justify-center">
                    <Icon name="user" size={17} color="#E11D6A" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-base">{isRtl ? 'اختيار العميل' : 'Select Customer'}</h3>
                    <p className="text-xs text-white/40">{isRtl ? 'حدد عميل مسجل أو اختر عميل عابر بدون بيانات' : 'Select existing client or proceed as walk-in'}</p>
                  </div>
                </div>

                <Button variant="outline" size="sm" onClick={() => setShowAddCustomer(true)} icon={<Icon name="plus" size={14} />}>
                  {isRtl ? 'عميل جديد' : 'New Client'}
                </Button>
              </div>

              {/* Walk-in vs Selected Option toggle */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => { setIsWalkIn(true); setSelectedCustomer(null); setSelectedAppointment(null) }}
                  className={`p-4 rounded-2xl border text-start transition-all ${
                    isWalkIn
                      ? 'bg-[#E11D6A]/10 border-[#E11D6A] text-white shadow-lg shadow-[#E11D6A]/10'
                      : 'bg-white/3 border-white/8 text-white/60 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-white">{isRtl ? '🚶‍♂️ عميل عابر (بدون تسجيل)' : '🚶‍♂️ Walk-in Customer'}</span>
                    {isWalkIn && <Badge variant="pink" dot>{isRtl ? 'محدد' : 'Selected'}</Badge>}
                  </div>
                  <p className="text-xs text-white/40">{isRtl ? 'سريع للدفع الفوري بالنقد أو الشبكة' : 'Quick cashier payment'}</p>
                </button>

                <button
                  type="button"
                  onClick={() => setIsWalkIn(false)}
                  className={`p-4 rounded-2xl border text-start transition-all ${
                    !isWalkIn && selectedCustomer
                      ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                      : 'bg-white/3 border-white/8 text-white/60 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm text-white">{isRtl ? '👤 عميل مسجل بالنظام' : '👤 Registered Customer'}</span>
                    {!isWalkIn && selectedCustomer && <Badge variant="success" dot>{selectedCustomer.name}</Badge>}
                  </div>
                  <p className="text-xs text-white/40">{isRtl ? 'لإضافة نقاط الولاء وتتبع السجل' : 'Track loyalty points & history'}</p>
                </button>
              </div>

              {/* Customer Search input if registered option active */}
              {!isWalkIn && (
                <div className="space-y-4">
                  {selectedCustomer ? (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#E11D6A] to-pink-400 flex items-center justify-center font-bold text-white text-base">
                          {selectedCustomer.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-white text-sm">{selectedCustomer.name}</div>
                          <div className="text-xs text-white/50">{selectedCustomer.phone} • {selectedCustomer.city_ar || 'الرياض'}</div>
                          <div className="text-[11px] text-amber-400 font-semibold mt-0.5">⭐ {selectedCustomer.loyalty_points || 0} {isRtl ? 'نقطة ولاء' : 'loyalty points'}</div>
                        </div>
                      </div>

                      <Button variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>
                        {isRtl ? 'تغيير' : 'Change'}
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <Input
                        placeholder={isRtl ? 'ابحث باسم العميل أو رقم الجوال...' : 'Search by name or phone...'}
                        value={searchCustomer}
                        onChange={e => setSearchCustomer(e.target.value)}
                        icon={<Icon name="search" size={16} />}
                      />

                      {searchCustomer && (
                        <div className="mt-2 rounded-2xl bg-[#162032] border border-white/10 max-h-60 overflow-y-auto divide-y divide-white/6">
                          {filteredCustomers.length === 0 ? (
                            <div className="p-4 text-center text-xs text-white/40">{isRtl ? 'لا يوجد عميل بهذا الاسم' : 'No customer found'}</div>
                          ) : (
                            filteredCustomers.map(c => (
                              <button
                                key={c.id}
                                onClick={() => { setSelectedCustomer(c); setSearchCustomer('') }}
                                className="w-full p-3 flex items-center justify-between text-start hover:bg-white/5 transition-colors"
                              >
                                <div>
                                  <div className="font-bold text-sm text-white">{c.name}</div>
                                  <div className="text-xs text-white/50">{c.phone}</div>
                                </div>
                                <span className="text-xs text-amber-400 font-semibold">{c.loyalty_points || 0} pts</span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Linked Appointments Box */}
            {selectedCustomer && appointments.length > 0 && (
              <Card className="p-4 bg-blue-500/5 border-blue-500/20">
                <div className="flex items-center gap-2 mb-3">
                  <Icon name="calendar" size={16} color="#60A5FA" />
                  <h4 className="text-sm font-bold text-blue-300">{isRtl ? 'مواعيد غير ممدودة بفاتورة للعميل' : 'Pending Appointments'}</h4>
                </div>
                <div className="space-y-2">
                  {appointments.map(apt => (
                    <div
                      key={apt.id}
                      onClick={() => handleSelectAppointment(apt)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                        selectedAppointment?.id === apt.id
                          ? 'bg-blue-500/20 border-blue-400 text-white'
                          : 'bg-white/3 border-white/8 hover:border-blue-400/50'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{apt.appointment_date} @ {apt.appointment_time}</div>
                        <div className="text-[11px] text-white/60">{isRtl ? 'الحالة:' : 'Status:'} {apt.status}</div>
                      </div>
                      <Badge variant={selectedAppointment?.id === apt.id ? 'primary' : 'neutral'}>
                        {selectedAppointment?.id === apt.id ? (isRtl ? 'مربوط' : 'Linked') : (isRtl ? 'ربط بالفاتورة' : 'Link')}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Right Summary Preview Card */}
          <div>
            <Card className="p-5 sticky top-4 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'ملخص الخطوة الأولى' : 'Step 1 Summary'}</h3>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/50">{isRtl ? 'نوع العميل:' : 'Customer Type:'}</span>
                  <span className="font-bold text-white">{isWalkIn ? (isRtl ? 'عميل عابر' : 'Walk-in') : (selectedCustomer?.name || (isRtl ? 'لم يحدد' : 'Not selected'))}</span>
                </div>
                {selectedCustomer && (
                  <div className="flex justify-between">
                    <span className="text-white/50">{isRtl ? 'رقم الجوال:' : 'Phone:'}</span>
                    <span className="font-semibold text-white/80">{selectedCustomer.phone}</span>
                  </div>
                )}
                {selectedAppointment && (
                  <div className="flex justify-between text-blue-300">
                    <span>{isRtl ? 'الموعد المربوط:' : 'Linked Appointment:'}</span>
                    <span>{selectedAppointment.appointment_date}</span>
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="md"
                fullWidth
                disabled={!isWalkIn && !selectedCustomer}
                onClick={() => setCurrentStep(2)}
                icon={<Icon name="arrow-right" size={16} />}
              >
                {isRtl ? 'المتابعة لـ إضافة الخدمات ⬅️' : 'Next: Add Items ➡️'}
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* ── STEP 2: ITEMS & SERVICES SELECTION ────────────────────────────────── */}
      {currentStep === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {/* Add Item Panel */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold text-base">{isRtl ? 'إضافة خدمة أو منتج' : 'Add Item'}</h3>
                {/* Item Type tabs */}
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/8">
                  <button
                    type="button"
                    onClick={() => setItemType('service')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      itemType === 'service' ? 'bg-[#E11D6A] text-white' : 'text-white/50 hover:text-white'
                    }`}
                  >
                    {isRtl ? '✂️ خدمة' : '✂️ Service'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemType('product')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      itemType === 'product' ? 'bg-[#E11D6A] text-white' : 'text-white/50 hover:text-white'
                    }`}
                  >
                    {isRtl ? '🧴 منتج' : '🧴 Product'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Selection Dropdown */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">
                    {itemType === 'service' ? (isRtl ? 'اختر الخدمة *' : 'Select Service *') : (isRtl ? 'اختر المنتج *' : 'Select Product *')}
                  </label>
                  {itemType === 'service' ? (
                    <Select
                      value={selectedServiceId}
                      onChange={e => setSelectedServiceId(e.target.value)}
                      options={[
                        { value: '', label: isRtl ? '-- اختر خدمة من القائمة --' : '-- Select a service --' },
                        ...services.map(s => ({ value: s.id, label: `${s.name_ar} (${s.price} ${cur})` }))
                      ]}
                    />
                  ) : (
                    <Select
                      value={selectedProductId}
                      onChange={e => setSelectedProductId(e.target.value)}
                      options={[
                        { value: '', label: isRtl ? '-- اختر منتجاً من المخزون --' : '-- Select a product --' },
                        ...inventory.map(p => ({ value: p.id, label: `${p.name_ar} (${p.sell_price} ${cur}) - المتاح: ${p.quantity}` }))
                      ]}
                    />
                  )}
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'الكمية *' : 'Quantity *'}</label>
                  <Input
                    type="number"
                    min="1"
                    value={itemQty}
                    onChange={e => setItemQty(Math.max(parseInt(e.target.value) || 1, 1))}
                  />
                </div>
              </div>

              {/* Staff selection per item */}
              <div className="mt-3">
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'الموظفة المقدمة للخدمة (اختياري)' : 'Staff Member (Optional)'}</label>
                <Select
                  value={itemStaffId}
                  onChange={e => setItemStaffId(e.target.value)}
                  options={[
                    { value: '', label: isRtl ? '-- اختيار الموظف --' : '-- Select staff --' },
                    ...staffList.map(st => ({ value: st.id, label: `${st.name_ar} (${st.role_ar})` }))
                  ]}
                />
              </div>

              <div className="mt-4 flex justify-end">
                <Button variant="primary" size="md" onClick={handleAddItem} icon={<Icon name="plus" size={16} />}>
                  {isRtl ? 'إضافة إلى الفاتورة' : 'Add Item'}
                </Button>
              </div>
            </Card>

            {/* Selected Items List */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold text-base">{isRtl ? 'العناصر المضافة بالفاتورة' : 'Invoice Line Items'}</h3>
                <Badge variant="pink">{items.length} {isRtl ? 'عنصر' : 'items'}</Badge>
              </div>

              {items.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl">
                  <Icon name="scissors" size={32} color="rgba(255,255,255,0.2)" className="mx-auto mb-2" />
                  <p className="text-xs text-white/40">{isRtl ? 'لم تضف أي خدمات أو منتجات بعد' : 'No items added yet'}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((it, idx) => (
                    <div key={it.id} className="p-3.5 rounded-2xl bg-white/4 border border-white/8 flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{idx + 1}. {it.description}</span>
                          <Badge variant={it.item_type === 'service' ? 'purple' : 'success'} className="text-[10px]">
                            {it.item_type === 'service' ? (isRtl ? 'خدمة' : 'Service') : (isRtl ? 'منتج' : 'Product')}
                          </Badge>
                        </div>
                        <div className="text-xs text-white/50 mt-1">
                          {it.quantity} × {it.unit_price.toFixed(2)} {cur}
                          {it.staff_id && ` • الموظف: ${staffList.find(s => s.id === it.staff_id)?.name_ar || ''}`}
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <div className="font-bold text-emerald-400 text-sm">{it.total.toFixed(2)} {cur}</div>
                        <button
                          onClick={() => handleRemoveItem(it.id)}
                          className="text-xs text-red-400 hover:underline mt-1"
                        >
                          {isRtl ? 'حذف' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Right Summary */}
          <div>
            <Card className="p-5 sticky top-4 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'ملخص العناصر' : 'Items Summary'}</h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/50">{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                  <span className="font-bold text-white">{subtotal.toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">{isRtl ? `الضريبة المتوقعة (${applyTax ? taxRate : 0}%):` : `Estimated VAT (${applyTax ? taxRate : 0}%):`}</span>
                  <span className="font-semibold text-white/80">{(subtotal * (applyTax ? taxRate / 100 : 0)).toFixed(2)} {cur}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white border-t border-white/8 pt-2">
                  <span>{isRtl ? 'الإجمالي التقديري:' : 'Est. Total:'}</span>
                  <span className="text-[#E11D6A]">{(subtotal * (1 + (applyTax ? taxRate / 100 : 0))).toFixed(2)} {cur}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="ghost" size="md" onClick={() => setCurrentStep(1)} fullWidth>
                  {isRtl ? 'السابق' : 'Back'}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={items.length === 0}
                  onClick={() => setCurrentStep(3)}
                  fullWidth
                >
                  {isRtl ? 'الدفع ⬅️' : 'Payment ➡️'}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── STEP 3: PAYMENT & FINAL SUMMARY ───────────────────────────────────── */}
      {currentStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'طريقة الدفع والضريبة والتفاصيل' : 'Payment & Tax Details'}</h3>

              {/* Tax Toggle Section (Salon Owner / Cashier Tax Setting) */}
              <div className="p-4 rounded-2xl bg-white/4 border border-white/8 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-white">{isRtl ? 'تطبيق ضريبة القيمة المضافة على هذه الفاتورة' : 'Apply VAT Tax on Invoice'}</div>
                    <div className="text-xs text-white/50">{isRtl ? `النسبة المعتمدة: ${taxRate}%` : `Tax Rate: ${taxRate}%`}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setApplyTax(!applyTax)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      applyTax
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-white/5 text-white/40 border border-white/10'
                    }`}
                  >
                    {applyTax ? (isRtl ? '✅ ضريبة مضافة (15%)' : '✅ VAT Applied (15%)') : (isRtl ? '🚫 بدون ضريبة (0%)' : '🚫 No Tax (0%)')}
                  </button>
                </div>

                {applyTax && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-white/60">{isRtl ? 'تعديل نسبة الضريبة:' : 'Adjust Tax Rate:'}</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={taxRate}
                      onChange={e => setTaxRate(parseFloat(e.target.value) || 0)}
                      className="w-20 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white text-center"
                    />
                    <span className="text-xs text-white/50">%</span>
                  </div>
                )}
              </div>

              {/* Payment Method dropdown */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'طريقة الدفع *' : 'Payment Method *'}</label>
                <Select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  options={[
                    { value: 'card', label: isRtl ? '💳 بطاقة (شبكة / مدى)' : '💳 Card' },
                    { value: 'cash', label: isRtl ? '💵 نقداً (كاش)' : '💵 Cash' },
                    { value: 'transfer', label: isRtl ? '🏦 تحويل بنكي' : '🏦 Bank Transfer' },
                    { value: 'stcpay', label: isRtl ? '📱 STC Pay' : '📱 STC Pay' },
                    { value: 'tabby', label: isRtl ? '🔄 تابي (Tabby)' : '🔄 Tabby' },
                  ]}
                />
              </div>

              {/* Payment Status (Paid / Unpaid) */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'حالة السداد *' : 'Payment Status *'}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('paid')}
                    className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${
                      paymentStatus === 'paid'
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                        : 'bg-white/3 border-white/8 text-white/50'
                    }`}
                  >
                    {isRtl ? '✅ مدفوعة بالكامل' : '✅ Paid in Full'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentStatus('unpaid')}
                    className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${
                      paymentStatus === 'unpaid'
                        ? 'bg-amber-500/15 border-amber-500 text-amber-400'
                        : 'bg-white/3 border-white/8 text-white/50'
                    }`}
                  >
                    {isRtl ? '⏳ غير مدفوعة (ذمم)' : '⏳ Unpaid / Pending'}
                  </button>
                </div>
              </div>

              {/* Discount Input */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'قيمة الخصم (ر.س)' : 'Discount Amount (SAR)'}</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0.00"
                  value={discount}
                  onChange={e => setDiscount(Math.max(parseFloat(e.target.value) || 0, 0))}
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'ملاحظات الفاتورة' : 'Invoice Notes'}</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={isRtl ? 'أدخل أي ملاحظات إضافية هنا...' : 'Enter optional notes...'}
                  className="input-field w-full rounded-xl p-3 text-sm min-h-20"
                  style={{ fontFamily: ff }}
                />
              </div>
            </Card>
          </div>

          {/* Right Final Invoice Breakdown */}
          <div>
            <Card className="p-5 sticky top-4 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'الحساب النهائي للفاتورة' : 'Final Invoice Calculation'}</h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-white/70">
                  <span>{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                  <span>{subtotal.toFixed(2)} {cur}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>{isRtl ? 'الخصم:' : 'Discount:'}</span>
                    <span>-{discount.toFixed(2)} {cur}</span>
                  </div>
                )}

                <div className="flex justify-between text-white/70">
                  <span>{isRtl ? `الضريبة (${applyTax ? taxRate : 0}%):` : `VAT (${applyTax ? taxRate : 0}%):`}</span>
                  <span>{vat.toFixed(2)} {cur}</span>
                </div>

                <div className="flex justify-between text-base font-bold text-white border-t border-white/10 pt-3">
                  <span>{isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
                  <span className="text-[#E11D6A]">{grandTotal.toFixed(2)} {cur}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-3">
                <Button variant="ghost" size="md" onClick={() => setCurrentStep(2)} disabled={submitting} fullWidth>
                  {isRtl ? 'تعديل العناصر' : 'Edit Items'}
                </Button>

                <Button
                  variant="primary"
                  size="md"
                  onClick={handleCreateInvoice}
                  loading={submitting}
                  fullWidth
                  icon={<Icon name="check" size={16} />}
                >
                  {isRtl ? '✓ إصدار الفاتورة' : '✓ Create Invoice'}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── STEP 4: SUCCESS & PRINT RECEIPT VIEW ───────────────────────────────── */}
      {currentStep === 4 && createdInvoice && (
        <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
          <Card className="p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto text-2xl font-bold">
              ✓
            </div>

            <div>
              <h2 className="text-white font-bold text-xl">{isRtl ? 'تم إنشاء الفاتورة بنجاح!' : 'Invoice Created Successfully!'}</h2>
              <p className="text-xs text-white/50 mt-1">{isRtl ? 'رقم الفاتورة المسجلة في النظام:' : 'Invoice reference number:'}</p>
              <div className="font-mono text-lg font-bold text-emerald-400 mt-1">{createdInvoice.invoice_number}</div>
            </div>

            {/* On-screen receipt card summary */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/8 text-start text-xs space-y-2">
              <div className="flex justify-between border-b border-white/6 pb-2">
                <span className="text-white/50">{isRtl ? 'العميل:' : 'Customer:'}</span>
                <span className="font-bold text-white">{createdInvoice.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">{isRtl ? 'طريقة الدفع:' : 'Payment:'}</span>
                <span className="font-semibold text-white/80">{createdInvoice.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">{isRtl ? 'الحالة:' : 'Status:'}</span>
                <Badge variant={createdInvoice.status === 'paid' ? 'success' : 'warning'}>{createdInvoice.status}</Badge>
              </div>
              <div className="flex justify-between border-t border-white/6 pt-2 font-bold text-sm text-white">
                <span>{isRtl ? 'الإجمالي الكلي:' : 'Total Amount:'}</span>
                <span className="text-[#E11D6A]">{Number(createdInvoice.total).toFixed(2)} {cur}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowPrintModal(true)}
                icon={<Icon name="print" size={16} />}
                fullWidth
              >
                {isRtl ? '🖨️ معاينة وطباعة الفاتورة' : '🖨️ Preview & Print Receipt'}
              </Button>

              <Button
                variant="outline"
                size="md"
                onClick={resetWizard}
                icon={<Icon name="plus" size={16} />}
                fullWidth
              >
                {isRtl ? 'إنشاء فاتورة جديدة' : 'Create Another Invoice'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Direct Thermal Receipt Print Modal */}
      {showPrintModal && createdInvoice && (
        <ThermalReceipt
          invoice={createdInvoice}
          items={createdItems}
          salonName={salonName}
          lang={lang}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  )
}
