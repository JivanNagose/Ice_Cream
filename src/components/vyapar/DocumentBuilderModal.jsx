import { useMemo, useState, useEffect } from 'react'
import { Plus, Trash2, Calculator } from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import {
  formatINR,
  GST_RATES,
  INDIAN_STATES,
  PAYMENT_MODES,
  todayISO,
  daysFromNowISO,
} from '../../utils/formatters'
import { computeDocumentTotals, resolveAutoScheme } from '../../utils/gst'

export default function DocumentBuilderModal({
  open,
  onClose,
  kind = 'sale', // 'sale' | 'purchase'
  initialDoc = null,
}) {
  const { state, saveInvoice, savePurchase } = useStore()
  const { parties, items, settings, schemes = [] } = state
  const isSale = kind === 'sale'

  const filteredParties = useMemo(() => {
    const preferred = parties.filter((p) =>
      isSale ? p.type !== 'Supplier' : p.type !== 'Customer'
    )
    return preferred.length ? preferred : parties
  }, [parties, isSale])

  const buildEmptyLine = (targetPartyId = '', targetDate = todayISO()) => {
    const first = items[0]
    if (!first) {
      return {
        itemId: '',
        name: '',
        hsn: '21050000',
        unit: 'Box',
        qty: 1,
        rate: 0,
        schemePct: 0,
        schemeName: '',
        schemeManual: false,
        discountPct: 0,
        gstRate: 18,
        taxInclusive: false,
      }
    }
    const auto = isSale ? resolveAutoScheme(first, 1, schemes, targetPartyId, targetDate) : { schemePct: 0, schemeName: '' }
    return {
      itemId: first.id,
      name: first.name,
      hsn: first.hsn || '21050000',
      unit: first.unit,
      qty: 1,
      rate: isSale ? first.salePrice : first.purchasePrice,
      schemePct: auto.schemePct,
      schemeName: auto.schemeName,
      schemeManual: false,
      discountPct: 0,
      gstRate: first.gstRate ?? 18,
      taxInclusive: Boolean(first.taxInclusive),
    }
  }

  const [partyId, setPartyId] = useState('')
  const [partyState, setPartyState] = useState(settings.state)
  const [date, setDate] = useState(todayISO())
  const [dueDate, setDueDate] = useState(daysFromNowISO(7))
  const [lines, setLines] = useState([])
  const [billSchemePct, setBillSchemePct] = useState(0)
  const [extraDiscount, setExtraDiscount] = useState(0)
  const [applyRoundOff, setApplyRoundOff] = useState(true)
  const [paymentMode, setPaymentMode] = useState('Cash')
  const [paidAmount, setPaidAmount] = useState(0)
  const [autoPayFull, setAutoPayFull] = useState(true)
  const [vehicleNo, setVehicleNo] = useState('GJ-01-HT-4821')
  const [supplierBillNo, setSupplierBillNo] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    if (initialDoc) {
      setPartyId(initialDoc.partyId || '')
      setPartyState(initialDoc.partyState || settings.state)
      setDate(initialDoc.date || todayISO())
      setDueDate(initialDoc.dueDate || daysFromNowISO(7))
      setLines(
        initialDoc.lines?.length
          ? initialDoc.lines.map((l) => ({ schemePct: 0, schemeManual: true, ...l }))
          : [buildEmptyLine(initialDoc.partyId || '', initialDoc.date || todayISO())]
      )
      setBillSchemePct(initialDoc.billSchemePct ?? 0)
      setExtraDiscount(initialDoc.extraDiscount || 0)
      setApplyRoundOff(true)
      setPaymentMode(initialDoc.paymentMode || 'Credit')
      setPaidAmount(initialDoc.paidAmount || 0)
      setAutoPayFull(false)
      setVehicleNo(initialDoc.vehicleNo || '')
      setSupplierBillNo(initialDoc.supplierBillNo || '')
      setNotes(initialDoc.notes || '')
    } else {
      const defParty = filteredParties[0]
      const defDate = todayISO()
      setPartyId(defParty?.id || '')
      setPartyState(defParty?.state || settings.state)
      setDate(defDate)
      setDueDate(daysFromNowISO(7))
      setLines([buildEmptyLine(defParty?.id || '', defDate)])
      setBillSchemePct(0)
      setExtraDiscount(0)
      setApplyRoundOff(true)
      setPaymentMode('Cash')
      setPaidAmount(0)
      setAutoPayFull(false)
      setVehicleNo('GJ-01-HT-4821')
      setSupplierBillNo('')
      setNotes(isSale ? 'Delivered in -18°C insulated reefer van.' : '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialDoc, kind])

  const isInterState =
    String(partyState || '').toLowerCase() !== String(settings.state || '').toLowerCase()

  const totals = useMemo(
    () =>
      computeDocumentTotals(lines, {
        isInterState,
        applyRoundOff,
        extraDiscount,
        billSchemePct,
      }),
    [lines, isInterState, applyRoundOff, extraDiscount, billSchemePct]
  )

  useEffect(() => {
    if (autoPayFull) setPaidAmount(totals.grandTotal)
  }, [autoPayFull, totals.grandTotal])

  const handlePartyChange = (id) => {
    setPartyId(id)
    const p = parties.find((x) => x.id === id)
    if (p?.state) setPartyState(p.state)
    if (isSale) {
      setLines((prev) =>
        prev.map((l) => {
          if (l.schemeManual || !l.itemId) return l
          const itm = items.find((x) => x.id === l.itemId)
          if (!itm) return l
          const auto = resolveAutoScheme(itm, l.qty, schemes, id, date)
          return { ...l, schemePct: auto.schemePct, schemeName: auto.schemeName }
        })
      )
    }
  }

  const handleSelectItem = (idx, itemId) => {
    const itm = items.find((x) => x.id === itemId)
    if (!itm) return
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l
        const auto = isSale
          ? resolveAutoScheme(itm, l.qty || 1, schemes, partyId, date)
          : { schemePct: 0, schemeName: '' }
        return {
          ...l,
          itemId: itm.id,
          name: itm.name,
          hsn: itm.hsn || '21050000',
          unit: itm.unit,
          rate: isSale ? itm.salePrice : itm.purchasePrice,
          schemePct: auto.schemePct,
          schemeName: auto.schemeName,
          schemeManual: false,
          gstRate: itm.gstRate ?? 18,
          taxInclusive: Boolean(itm.taxInclusive),
        }
      })
    )
  }

  const updateLine = (idx, patch) => {
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l
        const next = { ...l, ...patch }
        // Re-resolve automatic scheme % when Qty changes (unless manually overridden)
        if (isSale && patch.qty !== undefined && !next.schemeManual && next.itemId) {
          const itm = items.find((x) => x.id === next.itemId)
          if (itm) {
            const auto = resolveAutoScheme(itm, next.qty, schemes, partyId, date)
            next.schemePct = auto.schemePct
            next.schemeName = auto.schemeName
          }
        }
        return next
      })
    )
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!partyId || lines.length === 0) return
    const validLines = lines.filter((l) => Number(l.qty) > 0 && l.name.trim())
    if (!validLines.length) return

    const finalPaid = paymentMode === 'Credit' ? 0 : Number(paidAmount || 0)
    const payload = {
      id: initialDoc?.id,
      number: initialDoc?.number,
      partyId,
      partyState,
      date,
      dueDate,
      lines: validLines,
      billSchemePct: Number(billSchemePct || 0),
      extraDiscount: Number(extraDiscount || 0),
      applyRoundOff,
      paymentMode,
      paidAmount: finalPaid,
      vehicleNo,
      supplierBillNo,
      notes,
    }
    if (isSale) saveInvoice(payload)
    else savePurchase(payload)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-5xl"
      title={
        initialDoc
          ? `Edit ${isSale ? 'Tax Invoice' : 'Purchase Bill'} (${initialDoc.number})`
          : isSale
            ? 'New GST Tax Invoice (Sale)'
            : 'New Purchase Bill (Stock In)'
      }
      subtitle={`Agency State: ${settings.state} · Tax Type auto-switches to ${
        isInterState ? 'IGST (Inter-state)' : 'CGST + SGST (Intra-state)'
      }`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="doc-builder-form"
            className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm ${
              isSale ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {initialDoc ? 'Save Changes' : isSale ? 'Save Tax Invoice' : 'Save Purchase Bill'} ·{' '}
            {formatINR(totals.grandTotal)}
          </button>
        </>
      }
    >
      <form id="doc-builder-form" onSubmit={handleSave} className="space-y-5">
        {/* Top Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              {isSale ? 'Customer / Party *' : 'Supplier / Depot *'}
            </label>
            <select
              required
              value={partyId}
              onChange={(e) => handlePartyChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="">Select party...</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.type} · {p.state})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Place of Supply (State)
            </label>
            <select
              value={partyState}
              onChange={(e) => setPartyState(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Bill Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
        </div>

        {/* GST Mode Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="inline-flex items-center gap-2 font-semibold text-slate-700">
            <Calculator className="w-4 h-4 text-indigo-600" />
            GST Mode:{' '}
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isInterState ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isInterState ? 'Inter-State · IGST' : 'Intra-State · CGST + SGST'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={applyRoundOff}
                onChange={(e) => setApplyRoundOff(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              Auto Round Off
            </label>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2 px-2.5 text-left min-w-[200px]">Ice Cream SKU / Item</th>
                  <th className="py-2 px-2 text-right w-18">Qty</th>
                  <th className="py-2 px-2 text-right w-22">Rate (₹)</th>
                  <th className="py-2 px-2 text-center w-18">Tax Type</th>
                  <th className="py-2 px-2 text-right w-24 text-amber-800">Scheme %</th>
                  <th className="py-2 px-2 text-right w-20">Disc %</th>
                  <th className="py-2 px-2 text-center w-18">GST%</th>
                  <th className="py-2 px-2.5 text-right w-24">Amount</th>
                  <th className="py-2 px-2 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {totals.lines.map((line, idx) => (
                  <tr key={idx} className="align-middle">
                    <td className="p-2">
                      <select
                        value={line.itemId}
                        onChange={(e) => handleSelectItem(idx, e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="">Custom item...</option>
                        {items.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} (Stock: {it.stock} {it.unit})
                          </option>
                        ))}
                      </select>
                      {!line.itemId && (
                        <input
                          type="text"
                          placeholder="Custom item name"
                          value={line.name}
                          onChange={(e) => updateLine(idx, { name: e.target.value })}
                          className="mt-1 w-full px-2 py-1 rounded border border-slate-200 text-xs"
                        />
                      )}
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={1}
                        step="any"
                        value={line.qty}
                        onChange={(e) => updateLine(idx, { qty: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-right tabular-nums"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={line.rate}
                        onChange={(e) => updateLine(idx, { rate: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-right tabular-nums"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => updateLine(idx, { taxInclusive: !line.taxInclusive })}
                        className={`px-1.5 py-1 rounded text-[10px] font-bold border ${
                          line.taxInclusive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                        title="Toggle With Tax / Without Tax"
                      >
                        {line.taxInclusive ? 'Incl.' : 'Excl.'}
                      </button>
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        value={line.schemePct ?? 0}
                        onChange={(e) =>
                          updateLine(idx, {
                            schemePct: e.target.value,
                            schemeManual: true,
                            schemeName: 'Manual override',
                          })
                        }
                        title={line.schemeName || 'Trade scheme % deducted BEFORE GST'}
                        className="w-full px-2 py-1.5 rounded-lg border border-amber-300 bg-amber-50/70 text-right tabular-nums text-amber-900 font-bold"
                      />
                      <div className="text-[9px] text-right mt-0.5 tabular-nums flex items-center justify-end gap-1">
                        {Number(line.schemeAmount || 0) > 0 && (
                          <span className="text-amber-800 font-semibold">
                            -{formatINR(line.schemeAmount, 0)}
                          </span>
                        )}
                        {!line.schemeManual && Number(line.schemePct || 0) > 0 && (
                          <span className="px-1 rounded bg-amber-200/80 text-amber-950 font-bold">
                            Auto
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        value={line.discountPct}
                        onChange={(e) => updateLine(idx, { discountPct: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-right tabular-nums"
                      />
                      {Number(line.discountAmount || 0) > 0 && (
                        <div className="text-[9px] text-right mt-0.5 text-emerald-700 font-semibold tabular-nums">
                          -{formatINR(line.discountAmount, 0)}
                        </div>
                      )}
                    </td>
                    <td className="p-2">
                      <select
                        value={line.gstRate}
                        onChange={(e) => updateLine(idx, { gstRate: Number(e.target.value) })}
                        className="w-full px-1.5 py-1.5 rounded-lg border border-slate-200 bg-white text-center"
                      >
                        {GST_RATES.map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(line.total)}
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-2.5 bg-slate-50 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, buildEmptyLine(partyId, date)])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>
        </div>

        {/* Bottom Payment & Summary Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => {
                    setPaymentMode(e.target.value)
                    if (e.target.value === 'Credit') {
                      setAutoPayFull(false)
                      setPaidAmount(0)
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">
                    {isSale ? 'Amount Received (₹)' : 'Amount Paid (₹)'}
                  </label>
                  {paymentMode !== 'Credit' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAutoPayFull(true)
                        setPaidAmount(totals.grandTotal)
                      }}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      Mark Full Paid
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  step="any"
                  disabled={paymentMode === 'Credit'}
                  value={paymentMode === 'Credit' ? 0 : paidAmount}
                  onChange={(e) => {
                    setAutoPayFull(false)
                    setPaidAmount(e.target.value)
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isSale ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Reefer Van / Vehicle No.
                  </label>
                  <input
                    type="text"
                    value={vehicleNo}
                    onChange={(e) => setVehicleNo(e.target.value)}
                    placeholder="GJ-01-HT-4821"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Supplier Bill / Ref No.
                  </label>
                  <input
                    type="text"
                    value={supplierBillNo}
                    onChange={(e) => setSupplierBillNo(e.target.value)}
                    placeholder="AM-88412"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-bold text-amber-700 uppercase mb-1">
                  Extra Bill Scheme (%) — Before GST
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={billSchemePct}
                  onChange={(e) => setBillSchemePct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/60 text-sm font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Extra Bill Discount (₹) — After GST
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={extraDiscount}
                  onChange={(e) => setExtraDiscount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Notes / Delivery Remarks
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm resize-none"
                placeholder="Dry ice slab count, unloading instructions..."
              />
            </div>
          </div>

          {/* Calculation Summary */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-2 tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Gross ({totals.totalQty} units)</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-amber-800 font-semibold">
              <span>
                Scheme Deducted (Pre-GST)
                {totals.billSchemePct > 0 ? ` · +${totals.billSchemePct}%` : ''}
              </span>
              <span>-{formatINR(totals.totalScheme)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Line Discount (%)</span>
              <span>-{formatINR(totals.totalPctDiscount)}</span>
            </div>
            <div className="flex justify-between text-slate-800 font-bold pt-1 border-t border-slate-200">
              <span>Taxable Value (GST Base)</span>
              <span>{formatINR(totals.taxableTotal)}</span>
            </div>
            {isInterState ? (
              <div className="flex justify-between text-slate-600">
                <span>IGST</span>
                <span>{formatINR(totals.igstTotal)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST</span>
                  <span>{formatINR(totals.cgstTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST</span>
                  <span>{formatINR(totals.sgstTotal)}</span>
                </div>
              </>
            )}
            {totals.extraDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Extra Discount (Post-GST)</span>
                <span>-{formatINR(totals.extraDiscount)}</span>
              </div>
            )}
            {totals.roundOff !== 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Round Off</span>
                <span>
                  {totals.roundOff > 0 ? '+' : ''}
                  {totals.roundOff.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-300 text-base font-extrabold text-slate-900">
              <span>Grand Total</span>
              <span>{formatINR(totals.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-xs pt-1">
              <span className="text-slate-600">Balance Due</span>
              <span
                className={`font-bold ${
                  totals.grandTotal - (paymentMode === 'Credit' ? 0 : Number(paidAmount || 0)) > 0
                    ? 'text-rose-600'
                    : 'text-emerald-700'
                }`}
              >
                {formatINR(
                  Math.max(
                    0,
                    totals.grandTotal - (paymentMode === 'Credit' ? 0 : Number(paidAmount || 0))
                  )
                )}
              </span>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}
