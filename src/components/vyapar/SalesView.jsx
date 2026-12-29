import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Printer,
  Edit3,
  Trash2,
  ArrowRight,
  Truck,
  CheckCircle2,
  RotateCcw,
  Download,
  ReceiptIndianRupee,
  ShoppingCart,
  ArrowDownLeft,
} from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import { exportToCSV, formatDate, formatINR, todayISO } from '../../utils/formatters'

export default function SalesView({
  initialSubTab = 'invoices',
  onNewSale,
  onEditSale,
  onNewPayment,
  onPrintDoc,
}) {
  const {
    state,
    deleteInvoice,
    convertOrderToInvoice,
    updateOrderStatus,
    markOrdersRead,
    deletePayment,
    addReturn,
    addChallan,
    toggleChallanStatus,
  } = useStore()
  const { invoices, orders, payments, returns, challans, parties, items } = state

  const [subTab, setSubTab] = useState(initialSubTab)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  // Credit Note Modal
  const [returnModal, setReturnModal] = useState(false)
  const [retForm, setRetForm] = useState({
    partyId: parties[0]?.id || '',
    itemId: items[0]?.id || '',
    qty: 1,
    rate: items[0]?.salePrice || 0,
    gstRate: items[0]?.gstRate || 18,
    reason: 'Damaged pack returned by retailer',
    date: todayISO(),
  })

  // Delivery Challan Modal
  const [challanModal, setChallanModal] = useState(false)
  const [chlForm, setChlForm] = useState({
    partyId: parties[0]?.id || '',
    date: todayISO(),
    vehicleNo: 'GJ-01-HT-4821',
    driverName: 'Mahesh Bhai',
    driverPhone: '9825099881',
    tempLog: '-19°C',
    itemId: items[0]?.id || '',
    qty: 5,
    notes: 'Reefer van dispatch — verify seal on arrival.',
  })

  useEffect(() => {
    setSubTab(initialSubTab)
  }, [initialSubTab])

  useEffect(() => {
    if (subTab === 'orders') markOrdersRead()
  }, [subTab, markOrdersRead])

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false
      if (!q) return true
      return (
        i.number.toLowerCase().includes(q) ||
        i.partyName.toLowerCase().includes(q)
      )
    })
  }, [invoices, query, statusFilter])

  const paymentsIn = payments.filter((p) => p.type === 'in')
  const saleReturns = returns.filter((r) => r.kind === 'sale_return')
  const pendingOrders = orders.filter((o) => o.status === 'Pending')

  const handleSaveReturn = (e) => {
    e.preventDefault()
    const itm = items.find((i) => i.id === retForm.itemId)
    if (!retForm.partyId || !itm) return
    addReturn({
      kind: 'sale_return',
      partyId: retForm.partyId,
      date: retForm.date,
      reason: retForm.reason,
      lines: [
        {
          itemId: itm.id,
          name: itm.name,
          hsn: itm.hsn,
          unit: itm.unit,
          qty: Number(retForm.qty),
          rate: Number(retForm.rate || itm.salePrice),
          gstRate: Number(retForm.gstRate ?? itm.gstRate),
          discountPct: 0,
          taxInclusive: false,
        },
      ],
    })
    setReturnModal(false)
  }

  const handleSaveChallan = (e) => {
    e.preventDefault()
    const itm = items.find((i) => i.id === chlForm.itemId)
    if (!chlForm.partyId || !itm) return
    addChallan({
      partyId: chlForm.partyId,
      date: chlForm.date,
      vehicleNo: chlForm.vehicleNo,
      driverName: chlForm.driverName,
      driverPhone: chlForm.driverPhone,
      tempLog: chlForm.tempLog,
      notes: chlForm.notes,
      lines: [{ itemId: itm.id, name: itm.name, unit: itm.unit, qty: Number(chlForm.qty) }],
    })
    setChallanModal(false)
  }

  const exportSales = () => {
    exportToCSV(
      'gst-sales-invoices.csv',
      ['Invoice No', 'Date', 'Party', 'State', 'GSTIN', 'Qty', 'Gross', 'Scheme (Pre-GST)', 'Discount', 'Taxable', 'CGST', 'SGST', 'IGST', 'Grand Total', 'Paid', 'Status'],
      invoices.map((i) => [
        i.number,
        i.date,
        i.partyName,
        i.partyState,
        i.partyGstin || '',
        i.totalQty ?? (i.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0),
        i.subtotal ?? i.taxableTotal,
        i.totalScheme || 0,
        i.totalDiscount || 0,
        i.taxableTotal,
        i.cgstTotal,
        i.sgstTotal,
        i.igstTotal,
        i.grandTotal,
        i.paidAmount,
        i.status,
      ])
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Sale, Orders &amp; Billing
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tax invoices, storefront orders, payment receipts, credit notes &amp; reefer delivery challans
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'invoices' && (
            <>
              <button
                type="button"
                onClick={exportSales}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={onNewSale}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-sm"
              >
                <Plus className="w-4 h-4" /> New GST Invoice
              </button>
            </>
          )}
          {subTab === 'payments' && (
            <button
              type="button"
              onClick={() => onNewPayment('in')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" /> Record Payment In
            </button>
          )}
          {subTab === 'returns' && (
            <button
              type="button"
              onClick={() => setReturnModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
            >
              <Plus className="w-4 h-4" /> New Credit Note
            </button>
          )}
          {subTab === 'challans' && (
            <button
              type="button"
              onClick={() => setChallanModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> New Delivery Challan
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'invoices', label: `Tax Invoices (${invoices.length})`, icon: ReceiptIndianRupee },
              { id: 'orders', label: `Orders & Estimates (${pendingOrders.length})`, icon: ShoppingCart },
              { id: 'payments', label: `Payment In (${paymentsIn.length})`, icon: ArrowDownLeft },
              { id: 'returns', label: `Sale Returns (${saleReturns.length})`, icon: RotateCcw },
              { id: 'challans', label: `Delivery Challans (${challans.length})`, icon: Truck },
            ].map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
                    subTab === t.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              )
            })}
          </div>

          {subTab === 'invoices' && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Invoice # or party..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50 w-44"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
          )}
        </div>

        {/* TAX INVOICES */}
        {subTab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-3 text-left">Date / #</th>
                  <th className="py-2.5 px-3 text-left">Customer</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right text-amber-800">Scheme</th>
                  <th className="py-2.5 px-2 text-right text-emerald-700">Disc</th>
                  <th className="py-2.5 px-2 text-right">Taxable</th>
                  <th className="py-2.5 px-2 text-right">GST</th>
                  <th className="py-2.5 px-2 text-right">Total</th>
                  <th className="py-2.5 px-2 text-right">Bal</th>
                  <th className="py-2.5 px-2 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredInvoices.map((inv) => {
                  const bal = Math.max(0, Number(inv.grandTotal) - Number(inv.paidAmount))
                  const qty = inv.totalQty ?? (inv.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0)
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-indigo-700">{inv.number}</div>
                        <div className="text-[10px] text-slate-500">{formatDate(inv.date)}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{inv.partyName}</div>
                        <div className="text-[10px] text-slate-500">
                          {inv.partyState} · {inv.isInterState ? 'IGST' : 'CGST+SGST'}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-700">
                        {qty}
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-amber-800 whitespace-nowrap">
                        {Number(inv.totalScheme || 0) > 0 ? formatINR(inv.totalScheme, 0) : '-'}
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {Number(inv.totalDiscount || 0) > 0 ? formatINR(inv.totalDiscount, 0) : '-'}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-700">
                        {formatINR(inv.taxableTotal, 0)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-600">
                        {formatINR(inv.taxTotal, 0)}
                      </td>
                      <td className="py-3 px-2 text-right font-extrabold text-slate-900">
                        {formatINR(inv.grandTotal, 0)}
                      </td>
                      <td className="py-3 px-2 text-right font-bold text-rose-600">
                        {bal > 0 ? formatINR(bal, 0) : '-'}
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.status === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : inv.status === 'Partial'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPrintDoc(inv, 'TAX INVOICE')}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700"
                            title="Print GST Invoice / Thermal Receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditSale(inv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                            title="Edit Invoice"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete invoice ${inv.number}? Stock will be restored.`)) {
                                deleteInvoice(inv.id)
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Delete Invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No invoices found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ORDERS & ESTIMATES (includes Storefront incoming orders!) */}
        {subTab === 'orders' && (
          <div className="p-4 space-y-3">
            {orders.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                No orders yet. Place a test order from the public storefront!
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    ord.status === 'Pending'
                      ? 'bg-indigo-50/40 border-indigo-200'
                      : 'bg-slate-50/70 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{ord.number}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ord.source === 'Storefront'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {ord.source}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ord.status === 'Converted'
                            ? 'bg-emerald-100 text-emerald-700'
                            : ord.status === 'Cancelled'
                              ? 'bg-slate-200 text-slate-600'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ord.status}
                      </span>
                      <span className="text-xs text-slate-500">{formatDate(ord.date)}</span>
                    </div>
                    <div className="font-bold text-slate-800 text-sm">
                      {ord.customerName}{' '}
                      <span className="font-normal text-xs text-slate-500">
                        · {ord.customerType} · {ord.phone}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      {ord.lines.map((l) => `${l.qty}× ${l.name}`).join(' · ')}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold tabular-nums">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        Qty: {ord.totalQty ?? ord.lines.reduce((s, l) => s + Number(l.qty || 0), 0)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                        Scheme: {formatINR(ord.totalScheme || 0, 0)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Disc: {formatINR(ord.totalDiscount || 0, 0)}
                      </span>
                    </div>
                    {ord.deliverySlot && (
                      <div className="text-[11px] text-indigo-700 font-medium">
                        Slot: {ord.deliverySlot} {ord.address ? `· ${ord.address}` : ''}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums mr-2">
                      <div className="text-[10px] uppercase text-slate-500 font-bold">Est. Total</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {formatINR(ord.grandTotal)}
                      </div>
                    </div>
                    {ord.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const inv = convertOrderToInvoice(ord.id)
                            if (inv) onPrintDoc(inv, 'TAX INVOICE')
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm"
                        >
                          Convert to GST Invoice <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(ord.id, 'Cancelled')}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* PAYMENT IN */}
        {subTab === 'payments' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Receipt No.</th>
                  <th className="py-2.5 px-3 text-left">Party</th>
                  <th className="py-2.5 px-3 text-left">Mode / Ref</th>
                  <th className="py-2.5 px-3 text-right">Amount Received</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {paymentsIn.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600">{formatDate(p.date)}</td>
                    <td className="py-3 px-3 font-bold text-emerald-700">{p.number}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{p.partyName}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {p.mode} {p.refNo ? `· ${p.refNo}` : ''}
                      {p.note && <div className="text-[10px] text-slate-400">{p.note}</div>}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-emerald-700">
                      +{formatINR(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deletePayment(p.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {paymentsIn.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No payment-in receipts recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SALE RETURNS */}
        {subTab === 'returns' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Credit Note #</th>
                  <th className="py-2.5 px-3 text-left">Party</th>
                  <th className="py-2.5 px-3 text-left">Items / Reason</th>
                  <th className="py-2.5 px-4 text-right">Credit Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {saleReturns.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 text-slate-600">{formatDate(r.date)}</td>
                    <td className="py-3 px-3 font-bold text-amber-700">{r.number}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{r.partyName}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {r.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}
                      <div className="text-[10px] text-slate-400">{r.reason}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-amber-800">
                      {formatINR(r.grandTotal)}
                    </td>
                  </tr>
                ))}
                {saleReturns.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No sale returns (credit notes) yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* DELIVERY CHALLANS */}
        {subTab === 'challans' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {challans.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-extrabold text-sm text-slate-900">
                    {c.number} · <span className="text-indigo-700">{c.partyName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleChallanStatus(c.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      c.status === 'Delivered'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" /> {c.status}
                  </button>
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                  <span>{formatDate(c.date)}</span>
                  <span>Van: <strong>{c.vehicleNo}</strong></span>
                  <span>Temp: <strong className="text-sky-700">{c.tempLog}</strong></span>
                  <span>Driver: {c.driverName}</span>
                </div>
                <div className="text-xs font-medium text-slate-800 bg-white rounded-xl border border-slate-200 p-2.5">
                  {c.lines.map((l, idx) => (
                    <div key={idx}>
                      {l.qty} {l.unit} × {l.name}
                    </div>
                  ))}
                </div>
                {c.notes && <div className="text-[11px] text-slate-500">{c.notes}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Credit Note Modal */}
      <Modal
        open={returnModal}
        onClose={() => setReturnModal(false)}
        maxWidth="max-w-md"
        title="New Sale Return (Credit Note)"
        subtitle="Automatically restores stock & reduces customer receivable"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReturnModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="return-form"
              className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
            >
              Save Credit Note
            </button>
          </>
        }
      >
        <form id="return-form" onSubmit={handleSaveReturn} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Customer</label>
            <select
              value={retForm.partyId}
              onChange={(e) => setRetForm({ ...retForm, partyId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Item</label>
            <select
              value={retForm.itemId}
              onChange={(e) => {
                const it = items.find((x) => x.id === e.target.value)
                setRetForm({
                  ...retForm,
                  itemId: e.target.value,
                  rate: it?.salePrice || 0,
                  gstRate: it?.gstRate ?? 18,
                })
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={retForm.qty}
                onChange={(e) => setRetForm({ ...retForm, qty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Rate (₹)</label>
              <input
                type="number"
                min={0}
                value={retForm.rate}
                onChange={(e) => setRetForm({ ...retForm, rate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Reason</label>
            <input
              value={retForm.reason}
              onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </form>
      </Modal>

      {/* Delivery Challan Modal */}
      <Modal
        open={challanModal}
        onClose={() => setChallanModal(false)}
        maxWidth="max-w-md"
        title="New Reefer Delivery Challan"
        footer={
          <>
            <button
              type="button"
              onClick={() => setChallanModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="chl-form"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              Create Challan
            </button>
          </>
        }
      >
        <form id="chl-form" onSubmit={handleSaveChallan} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Party</label>
            <select
              value={chlForm.partyId}
              onChange={(e) => setChlForm({ ...chlForm, partyId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Vehicle No.</label>
              <input
                value={chlForm.vehicleNo}
                onChange={(e) => setChlForm({ ...chlForm, vehicleNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Freezer Temp</label>
              <input
                value={chlForm.tempLog}
                onChange={(e) => setChlForm({ ...chlForm, tempLog: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Driver Name</label>
              <input
                value={chlForm.driverName}
                onChange={(e) => setChlForm({ ...chlForm, driverName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Driver Phone</label>
              <input
                value={chlForm.driverPhone}
                onChange={(e) => setChlForm({ ...chlForm, driverPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Item</label>
              <select
                value={chlForm.itemId}
                onChange={(e) => setChlForm({ ...chlForm, itemId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={chlForm.qty}
                onChange={(e) => setChlForm({ ...chlForm, qty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
          </div>
          <input
            value={chlForm.notes}
            onChange={(e) => setChlForm({ ...chlForm, notes: e.target.value })}
            placeholder="Dispatch notes..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </form>
      </Modal>
    </div>
  )
}
