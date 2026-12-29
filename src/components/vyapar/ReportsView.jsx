import { useEffect, useMemo, useState } from 'react'
import { Download, Printer, FileSpreadsheet } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { exportToCSV, formatDate, formatINR, todayISO } from '../../utils/formatters'
import { round2 } from '../../utils/gst'

export default function ReportsView({ initialSubTab = 'pnl' }) {
  const { state, partyBalances } = useStore()
  const { invoices, purchases, expenses, payments, items, parties, returns } = state

  const [tab, setTab] = useState(initialSubTab)
  const [dayBookDate, setDayBookDate] = useState(todayISO())

  useEffect(() => {
    setTab(initialSubTab)
  }, [initialSubTab])

  // Profit & Loss computation
  const pnl = useMemo(() => {
    const grossBeforeDeductions = invoices.reduce(
      (s, i) => s + Number(i.subtotal ?? i.taxableTotal ?? 0),
      0
    )
    const totalScheme = invoices.reduce((s, i) => s + Number(i.totalScheme || 0), 0)
    const totalDiscount = invoices.reduce((s, i) => s + Number(i.totalDiscount || 0), 0)
    const grossSalesTaxable = invoices.reduce((s, i) => s + Number(i.taxableTotal || 0), 0)
    const saleReturns = returns
      .filter((r) => r.kind === 'sale_return')
      .reduce((s, r) => s + Number(r.grandTotal || 0), 0)
    const purchaseTotalTaxable = purchases.reduce((s, p) => s + Number(p.taxableTotal || 0), 0)
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)

    let cogs = 0
    invoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        const itm = items.find((i) => i.id === l.itemId)
        cogs += Number(l.qty || 0) * Number(itm?.purchasePrice ?? l.rate * 0.82)
      })
    })
    const grossProfit = grossSalesTaxable - saleReturns - cogs
    const netProfit = grossProfit - totalExpenses

    const expByCat = {}
    expenses.forEach((e) => {
      expByCat[e.category] = (expByCat[e.category] || 0) + Number(e.amount || 0)
    })

    return {
      grossBeforeDeductions: round2(grossBeforeDeductions),
      totalScheme: round2(totalScheme),
      totalDiscount: round2(totalDiscount),
      grossSalesTaxable: round2(grossSalesTaxable),
      saleReturns: round2(saleReturns),
      purchaseTotalTaxable: round2(purchaseTotalTaxable),
      cogs: round2(cogs),
      grossProfit: round2(grossProfit),
      totalExpenses: round2(totalExpenses),
      netProfit: round2(netProfit),
      expByCat,
    }
  }, [invoices, purchases, expenses, returns, items])

  // GST Summary (GSTR-1 Sales Output vs GSTR-2 Purchase Input)
  const gstReport = useMemo(() => {
    const outTax = invoices.reduce(
      (acc, i) => ({
        taxable: acc.taxable + Number(i.taxableTotal || 0),
        cgst: acc.cgst + Number(i.cgstTotal || 0),
        sgst: acc.sgst + Number(i.sgstTotal || 0),
        igst: acc.igst + Number(i.igstTotal || 0),
        total: acc.total + Number(i.taxTotal || 0),
      }),
      { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
    )
    const inTax = purchases.reduce(
      (acc, p) => ({
        taxable: acc.taxable + Number(p.taxableTotal || 0),
        cgst: acc.cgst + Number(p.cgstTotal || 0),
        sgst: acc.sgst + Number(p.sgstTotal || 0),
        igst: acc.igst + Number(p.igstTotal || 0),
        total: acc.total + Number(p.taxTotal || 0),
      }),
      { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
    )
    const hsnMap = {}
    invoices.forEach((inv) => {
      ;(inv.hsnSummary || []).forEach((h) => {
        const key = `${h.hsn}_${h.gstRate}`
        if (!hsnMap[key]) {
          hsnMap[key] = { hsn: h.hsn, gstRate: h.gstRate, taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
        }
        hsnMap[key].taxable += h.taxableValue
        hsnMap[key].cgst += h.cgst
        hsnMap[key].sgst += h.sgst
        hsnMap[key].igst += h.igst
        hsnMap[key].total += h.taxAmount
      })
    })
    return {
      outTax,
      inTax,
      netPayable: round2(outTax.total - inTax.total),
      hsnRows: Object.values(hsnMap),
    }
  }, [invoices, purchases])

  // Day Book entries
  const dayBookEntries = useMemo(() => {
    const list = []
    invoices
      .filter((i) => i.date === dayBookDate)
      .forEach((i) =>
        list.push({ type: 'Sale Invoice', ref: i.number, party: i.partyName, moneyIn: i.paidAmount, moneyOut: 0, total: i.grandTotal })
      )
    purchases
      .filter((p) => p.date === dayBookDate)
      .forEach((p) =>
        list.push({ type: 'Purchase Bill', ref: p.number, party: p.partyName, moneyIn: 0, moneyOut: p.paidAmount, total: p.grandTotal })
      )
    payments
      .filter((p) => p.date === dayBookDate)
      .forEach((p) =>
        list.push({
          type: p.type === 'in' ? 'Payment In' : 'Payment Out',
          ref: p.number,
          party: p.partyName,
          moneyIn: p.type === 'in' ? p.amount : 0,
          moneyOut: p.type === 'out' ? p.amount : 0,
          total: p.amount,
        })
      )
    expenses
      .filter((e) => e.date === dayBookDate)
      .forEach((e) =>
        list.push({ type: 'Expense', ref: e.category, party: e.title, moneyIn: 0, moneyOut: e.amount, total: e.amount })
      )
    return list
  }, [dayBookDate, invoices, purchases, payments, expenses])

  const exportCurrentCSV = () => {
    if (tab === 'gst') {
      exportToCSV(
        'gstr1-hsn-summary.csv',
        ['HSN', 'GST %', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Total Tax'],
        gstReport.hsnRows.map((h) => [h.hsn, h.gstRate, round2(h.taxable), round2(h.cgst), round2(h.sgst), round2(h.igst), round2(h.total)])
      )
    } else if (tab === 'sales') {
      exportToCSV(
        'sales-report.csv',
        ['Date', 'Invoice', 'Party', 'Qty', 'Gross', 'Scheme (Pre-GST)', 'Discount', 'Taxable', 'GST', 'Total', 'Paid', 'Status'],
        invoices.map((i) => [
          i.date,
          i.number,
          i.partyName,
          i.totalQty ?? (i.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0),
          i.subtotal ?? i.taxableTotal,
          i.totalScheme || 0,
          i.totalDiscount || 0,
          i.taxableTotal,
          i.taxTotal,
          i.grandTotal,
          i.paidAmount,
          i.status,
        ])
      )
    } else if (tab === 'stock') {
      exportToCSV(
        'stock-valuation.csv',
        ['SKU', 'Item', 'Qty', 'Unit', 'Cost Rate', 'Cost Value', 'Sale Rate', 'Sale Value'],
        items.map((i) => [i.sku, i.name, i.stock, i.unit, i.purchasePrice, i.stock * i.purchasePrice, i.salePrice, i.stock * i.salePrice])
      )
    } else if (tab === 'parties') {
      exportToCSV(
        'party-outstanding-report.csv',
        ['Party', 'Type', 'State', 'Phone', 'Balance', 'Dr/Cr'],
        parties.map((p) => {
          const b = partyBalances[p.id] || 0
          return [p.name, p.type, p.state, p.phone, Math.abs(b), b >= 0 ? 'To Receive' : 'To Pay']
        })
      )
    } else {
      exportToCSV(
        'profit-and-loss.csv',
        ['Particulars', 'Amount (INR)'],
        [
          ['Taxable Sales Revenue', pnl.grossSalesTaxable],
          ['Less: Sale Returns', -pnl.saleReturns],
          ['Less: Cost of Goods Sold (COGS)', -pnl.cogs],
          ['Gross Profit', pnl.grossProfit],
          ['Less: Operating Expenses', -pnl.totalExpenses],
          ['Net Profit', pnl.netProfit],
        ]
      )
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Jivan Business Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Profit &amp; Loss, GST Summary (GSTR-1/2), Stock Valuation, Party Aging &amp; Day Book
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCurrentCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap gap-1.5 no-print">
          {[
            { id: 'pnl', label: 'Profit & Loss' },
            { id: 'gst', label: 'GST Summary (GSTR-1/2)' },
            { id: 'sales', label: 'Sales Register' },
            { id: 'stock', label: 'Stock Summary' },
            { id: 'parties', label: 'Party Outstanding' },
            { id: 'daybook', label: 'Day Book' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* PROFIT & LOSS */}
        {tab === 'pnl' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-4">
                <div className="text-[11px] font-bold uppercase text-indigo-700">Net Taxable Sales</div>
                <div className="text-2xl font-extrabold text-indigo-950 tabular-nums mt-1">
                  {formatINR(pnl.grossSalesTaxable - pnl.saleReturns)}
                </div>
              </div>
              <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4">
                <div className="text-[11px] font-bold uppercase text-sky-700">Gross Profit (Before Exp.)</div>
                <div className="text-2xl font-extrabold text-sky-950 tabular-nums mt-1">
                  {formatINR(pnl.grossProfit)}
                </div>
              </div>
              <div
                className={`rounded-2xl border p-4 ${
                  pnl.netProfit >= 0
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <div
                  className={`text-[11px] font-bold uppercase ${
                    pnl.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  Net Profit / (Loss)
                </div>
                <div
                  className={`text-2xl font-extrabold tabular-nums mt-1 ${
                    pnl.netProfit >= 0 ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  {formatINR(pnl.netProfit)}
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm tabular-nums">
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-slate-50 font-bold">
                    <td className="py-3 px-5">Gross Sale Value (Qty × Rate)</td>
                    <td className="py-3 px-5 text-right">{formatINR(pnl.grossBeforeDeductions)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 pl-9 text-amber-800 font-semibold">Less: Scheme Deductions (Pre-GST %)</td>
                    <td className="py-2.5 px-5 text-right text-amber-800 font-semibold">-{formatINR(pnl.totalScheme)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 pl-9 text-emerald-700 font-semibold">Less: Trade / Cash Discounts</td>
                    <td className="py-2.5 px-5 text-right text-emerald-700 font-semibold">-{formatINR(pnl.totalDiscount)}</td>
                  </tr>
                  <tr className="bg-slate-50/70 font-bold">
                    <td className="py-2.5 px-5">Net Taxable Sale Revenue (excl. GST)</td>
                    <td className="py-2.5 px-5 text-right">{formatINR(pnl.grossSalesTaxable)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 pl-9 text-slate-600">Less: Sale Returns (Credit Notes)</td>
                    <td className="py-2.5 px-5 text-right text-rose-600">-{formatINR(pnl.saleReturns)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-5 pl-9 text-slate-600">Less: Cost of Goods Sold (COGS at Purchase Price)</td>
                    <td className="py-2.5 px-5 text-right text-rose-600">-{formatINR(pnl.cogs)}</td>
                  </tr>
                  <tr className="bg-sky-50/70 font-extrabold">
                    <td className="py-3 px-5">Gross Profit</td>
                    <td className="py-3 px-5 text-right text-sky-900">{formatINR(pnl.grossProfit)}</td>
                  </tr>
                  {Object.entries(pnl.expByCat).map(([cat, amt]) => (
                    <tr key={cat}>
                      <td className="py-2 px-5 pl-9 text-slate-600">Expense · {cat}</td>
                      <td className="py-2 px-5 text-right text-rose-600">-{formatINR(amt)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-900 text-white font-extrabold text-base">
                    <td className="py-3.5 px-5">Net Profit / (Loss)</td>
                    <td className="py-3.5 px-5 text-right">{formatINR(pnl.netProfit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* GST SUMMARY */}
        {tab === 'gst' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4">
                <div className="text-[11px] font-bold uppercase text-indigo-700">Output GST (Sales · GSTR-1)</div>
                <div className="text-2xl font-extrabold text-indigo-950 tabular-nums mt-1">
                  {formatINR(gstReport.outTax.total)}
                </div>
                <div className="text-[11px] text-slate-600 mt-1 tabular-nums">
                  CGST {formatINR(gstReport.outTax.cgst, 0)} · SGST {formatINR(gstReport.outTax.sgst, 0)} · IGST {formatINR(gstReport.outTax.igst, 0)}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                <div className="text-[11px] font-bold uppercase text-emerald-700">Input Tax Credit (Purchases)</div>
                <div className="text-2xl font-extrabold text-emerald-950 tabular-nums mt-1">
                  {formatINR(gstReport.inTax.total)}
                </div>
                <div className="text-[11px] text-slate-600 mt-1 tabular-nums">
                  On taxable purchases {formatINR(gstReport.inTax.taxable, 0)}
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                <div className="text-[11px] font-bold uppercase text-amber-800">Net GST Payable / (ITC Credit)</div>
                <div className="text-2xl font-extrabold text-amber-950 tabular-nums mt-1">
                  {formatINR(gstReport.netPayable)}
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  {gstReport.netPayable >= 0 ? 'Payable to Govt.' : 'Available ITC carry-forward'}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" /> HSN-Wise Sales Summary (GSTR-1 Table 12)
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-200">
                      <th className="py-2.5 px-4 text-left">HSN Code</th>
                      <th className="py-2.5 px-3 text-center">GST Rate</th>
                      <th className="py-2.5 px-3 text-right">Taxable Value</th>
                      <th className="py-2.5 px-3 text-right">CGST</th>
                      <th className="py-2.5 px-3 text-right">SGST</th>
                      <th className="py-2.5 px-3 text-right">IGST</th>
                      <th className="py-2.5 px-4 text-right">Total Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {gstReport.hsnRows.map((h, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-4 font-bold">{h.hsn}</td>
                        <td className="py-2.5 px-3 text-center">{h.gstRate}%</td>
                        <td className="py-2.5 px-3 text-right">{formatINR(h.taxable)}</td>
                        <td className="py-2.5 px-3 text-right">{formatINR(h.cgst)}</td>
                        <td className="py-2.5 px-3 text-right">{formatINR(h.sgst)}</td>
                        <td className="py-2.5 px-3 text-right">{formatINR(h.igst)}</td>
                        <td className="py-2.5 px-4 text-right font-bold">{formatINR(h.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SALES REGISTER */}
        {tab === 'sales' && (() => {
          const sumQty = invoices.reduce((s, i) => s + Number(i.totalQty ?? (i.lines || []).reduce((ls, l) => ls + Number(l.qty || 0), 0)), 0)
          const sumScheme = invoices.reduce((s, i) => s + Number(i.totalScheme || 0), 0)
          const sumDisc = invoices.reduce((s, i) => s + Number(i.totalDiscount || 0), 0)
          const sumTaxable = invoices.reduce((s, i) => s + Number(i.taxableTotal || 0), 0)
          const sumTax = invoices.reduce((s, i) => s + Number(i.taxTotal || 0), 0)
          const sumTotal = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0)
          const sumPaid = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0)
          return (
            <div className="overflow-x-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-200">
                    <th className="py-2.5 px-3 text-left">Date</th>
                    <th className="py-2.5 px-3 text-left">Invoice #</th>
                    <th className="py-2.5 px-3 text-left">Party</th>
                    <th className="py-2.5 px-2 text-right">Qty</th>
                    <th className="py-2.5 px-2 text-right text-amber-800">Scheme</th>
                    <th className="py-2.5 px-2 text-right text-emerald-700">Disc</th>
                    <th className="py-2.5 px-2 text-right">Taxable</th>
                    <th className="py-2.5 px-2 text-right">GST</th>
                    <th className="py-2.5 px-2 text-right">Grand Total</th>
                    <th className="py-2.5 px-3 text-right">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((i) => {
                    const qty = i.totalQty ?? (i.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0)
                    return (
                      <tr key={i.id}>
                        <td className="py-2.5 px-3 whitespace-nowrap">{formatDate(i.date)}</td>
                        <td className="py-2.5 px-3 font-bold text-indigo-700 whitespace-nowrap">{i.number}</td>
                        <td className="py-2.5 px-3 font-medium">{i.partyName}</td>
                        <td className="py-2.5 px-2 text-right font-semibold">{qty}</td>
                        <td className="py-2.5 px-2 text-right text-amber-800 font-semibold">{formatINR(i.totalScheme || 0, 0)}</td>
                        <td className="py-2.5 px-2 text-right text-emerald-700 font-semibold">{formatINR(i.totalDiscount || 0, 0)}</td>
                        <td className="py-2.5 px-2 text-right">{formatINR(i.taxableTotal)}</td>
                        <td className="py-2.5 px-2 text-right">{formatINR(i.taxTotal)}</td>
                        <td className="py-2.5 px-2 text-right font-bold">{formatINR(i.grandTotal)}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{formatINR(i.paidAmount)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900 text-white font-extrabold">
                    <td className="py-2.5 px-3" colSpan={3}>Totals ({invoices.length} invoices)</td>
                    <td className="py-2.5 px-2 text-right">{sumQty}</td>
                    <td className="py-2.5 px-2 text-right text-amber-300">{formatINR(sumScheme, 0)}</td>
                    <td className="py-2.5 px-2 text-right text-emerald-300">{formatINR(sumDisc, 0)}</td>
                    <td className="py-2.5 px-2 text-right">{formatINR(sumTaxable)}</td>
                    <td className="py-2.5 px-2 text-right">{formatINR(sumTax)}</td>
                    <td className="py-2.5 px-2 text-right">{formatINR(sumTotal)}</td>
                    <td className="py-2.5 px-3 text-right">{formatINR(sumPaid)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )
        })()}

        {/* STOCK SUMMARY */}
        {tab === 'stock' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">SKU / Item</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Cost Rate</th>
                  <th className="py-2.5 px-3 text-right">Cost Value</th>
                  <th className="py-2.5 px-3 text-right">Sale Rate</th>
                  <th className="py-2.5 px-4 text-right">Sale Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {it.name} <span className="text-[10px] text-slate-400">({it.sku})</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      {it.stock} {it.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right">{formatINR(it.purchasePrice, 0)}</td>
                    <td className="py-2.5 px-3 text-right font-medium">{formatINR(it.stock * it.purchasePrice, 0)}</td>
                    <td className="py-2.5 px-3 text-right">{formatINR(it.salePrice, 0)}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-indigo-700">{formatINR(it.stock * it.salePrice, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PARTY OUTSTANDING */}
        {tab === 'parties' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Party Name</th>
                  <th className="py-2.5 px-3 text-left">Type</th>
                  <th className="py-2.5 px-3 text-left">Phone</th>
                  <th className="py-2.5 px-3 text-right">Receivable (Dr)</th>
                  <th className="py-2.5 px-4 text-right">Payable (Cr)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parties.map((p) => {
                  const b = partyBalances[p.id] || 0
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.type}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.phone}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                        {b > 0 ? formatINR(b) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-rose-600">
                        {b < 0 ? formatINR(Math.abs(b)) : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* DAY BOOK */}
        {tab === 'daybook' && (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-600">Select Date:</label>
              <input
                type="date"
                value={dayBookDate}
                onChange={(e) => setDayBookDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase border-b border-slate-200">
                    <th className="py-2.5 px-4 text-left">Type</th>
                    <th className="py-2.5 px-3 text-left">Ref</th>
                    <th className="py-2.5 px-3 text-left">Party / Particular</th>
                    <th className="py-2.5 px-3 text-right">Bill Total</th>
                    <th className="py-2.5 px-3 text-right">Money In</th>
                    <th className="py-2.5 px-4 text-right">Money Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dayBookEntries.map((d, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-4 font-bold">{d.type}</td>
                      <td className="py-2.5 px-3 text-indigo-700">{d.ref}</td>
                      <td className="py-2.5 px-3">{d.party}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{formatINR(d.total)}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                        {d.moneyIn > 0 ? formatINR(d.moneyIn) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-rose-600 font-bold">
                        {d.moneyOut > 0 ? formatINR(d.moneyOut) : '-'}
                      </td>
                    </tr>
                  ))}
                  {dayBookEntries.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No transactions recorded on {formatDate(dayBookDate)}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
