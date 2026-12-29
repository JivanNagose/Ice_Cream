import { useMemo } from 'react'
import {
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  AlertTriangle,
  Clock,
  ShoppingCart,
  Plus,
  ReceiptIndianRupee,
  Wallet,
  Printer,
  CheckCircle2,
  Snowflake,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useStore } from '../../context/StoreContext'
import {
  formatDate,
  formatINR,
  formatINRCompact,
  isExpiringSoon,
  daysAgoISO,
  pluralizeUnit,
} from '../../utils/formatters'

export default function DashboardView({
  onNavigate,
  onNewSale,
  onNewPurchase,
  onNewPayment,
  onPrintDoc,
}) {
  const { state, partyBalances, cashBankSummary, pendingOrdersCount } = useStore()
  const { items, invoices, purchases, expenses, orders } = state

  const metrics = useMemo(() => {
    const totalSales = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0)
    const totalSaleQty = invoices.reduce(
      (s, i) => s + Number(i.totalQty ?? (i.lines || []).reduce((ls, l) => ls + Number(l.qty || 0), 0)),
      0
    )
    const totalScheme = invoices.reduce((s, i) => s + Number(i.totalScheme || 0), 0)
    const totalDiscount = invoices.reduce((s, i) => s + Number(i.totalDiscount || 0), 0)
    const totalPurchases = purchases.reduce((s, p) => s + Number(p.grandTotal || 0), 0)
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)

    let toReceive = 0
    let toPay = 0
    Object.values(partyBalances).forEach((bal) => {
      if (bal > 0) toReceive += bal
      else if (bal < 0) toPay += Math.abs(bal)
    })

    const stockValue = items.reduce(
      (s, i) => s + Number(i.stock || 0) * Number(i.purchasePrice || 0),
      0
    )

    // Estimated COGS from sold lines
    let cogs = 0
    invoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        const itm = items.find((i) => i.id === l.itemId)
        cogs += Number(l.qty || 0) * Number(itm?.purchasePrice ?? l.rate * 0.82)
      })
    })
    const taxableSales = invoices.reduce((s, i) => s + Number(i.taxableTotal || 0), 0)
    const estNetProfit = taxableSales - cogs - totalExpenses

    const lowStock = items.filter((i) => Number(i.stock || 0) <= Number(i.minStock || 5))
    const expiringSoon = items.filter((i) => i.expiryDate && isExpiringSoon(i.expiryDate, 35))

    return {
      totalSales,
      totalSaleQty,
      totalScheme,
      totalDiscount,
      totalPurchases,
      totalExpenses,
      toReceive,
      toPay,
      stockValue,
      estNetProfit,
      lowStock,
      expiringSoon,
    }
  }, [invoices, purchases, expenses, items, partyBalances])

  // Last 14 days trend data
  const chartData = useMemo(() => {
    const days = []
    for (let i = 13; i >= 0; i--) {
      const iso = daysAgoISO(i)
      const label = new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      })
      const sale = invoices
        .filter((inv) => inv.date === iso)
        .reduce((s, inv) => s + Number(inv.grandTotal || 0), 0)
      const purchase = purchases
        .filter((pur) => pur.date === iso)
        .reduce((s, pur) => s + Number(pur.grandTotal || 0), 0)
      days.push({ label, Sale: Math.round(sale), Purchase: Math.round(purchase) })
    }
    return days
  }, [invoices, purchases])

  // Top selling items (including Qty, Scheme & Discount!)
  const topItems = useMemo(() => {
    const map = {}
    invoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        if (!map[l.name]) {
          map[l.name] = { name: l.name, qty: 0, scheme: 0, discount: 0, revenue: 0, unit: l.unit }
        }
        map[l.name].qty += Number(l.qty || 0)
        map[l.name].scheme += Number(l.schemeAmount || 0) + Number(l.allocatedBillScheme || 0)
        map[l.name].discount += Number(l.discountAmount || 0)
        map[l.name].revenue += Number(l.total || 0)
      })
    })
    return Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [invoices])

  const recentTxns = useMemo(() => {
    return [
      ...invoices.map((i) => ({
        id: i.id,
        date: i.date,
        kind: 'Sale',
        number: i.number,
        party: i.partyName,
        qty: i.totalQty ?? (i.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0),
        scheme: Number(i.totalScheme || 0),
        discount: Number(i.totalDiscount || 0),
        amount: i.grandTotal,
        status: i.status,
        raw: i,
      })),
      ...purchases.map((p) => ({
        id: p.id,
        date: p.date,
        kind: 'Purchase',
        number: p.number,
        party: p.partyName,
        qty: p.totalQty ?? (p.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0),
        scheme: Number(p.totalScheme || 0),
        discount: Number(p.totalDiscount || 0),
        amount: p.grandTotal,
        status: p.status,
        raw: p,
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7)
  }, [invoices, purchases])

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Business Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live overview of {state.settings.businessName} · GST, cold room stock &amp; party balances
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNewSale}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-sm hover:bg-rose-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Sale
          </button>
          <button
            type="button"
            onClick={onNewPurchase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Purchase
          </button>
          <button
            type="button"
            onClick={() => onNewPayment('in')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Payment In
          </button>
          <button
            type="button"
            onClick={() => onNewPayment('out')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" /> Payment Out
          </button>
        </div>
      </div>

      {/* Pending Storefront Order Banner */}
      {pendingOrdersCount > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold">
                {pendingOrdersCount} Pending Sale Order{pendingOrdersCount > 1 ? 's' : ''} / Estimate
                {pendingOrdersCount > 1 ? 's' : ''} awaiting billing
              </div>
              <div className="text-xs text-indigo-100">
                Includes live orders placed from your public ice cream storefront — convert to GST invoice in 1 click.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sales', 'orders')}
            className="px-4 py-2 rounded-xl bg-white text-indigo-700 text-xs font-extrabold hover:bg-amber-300 hover:text-slate-950 transition-colors"
          >
            Review Orders →
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          {
            label: 'Total Sales',
            value: formatINRCompact(metrics.totalSales),
            sub: `${metrics.totalSaleQty} qty · Sch ${formatINRCompact(metrics.totalScheme)} · Disc ${formatINRCompact(metrics.totalDiscount)}`,
            icon: ReceiptIndianRupee,
            tone: 'bg-indigo-50 text-indigo-600',
            onClick: () => onNavigate('sales', 'invoices'),
          },
          {
            label: "You'll Receive",
            value: formatINRCompact(metrics.toReceive),
            sub: 'From customers',
            icon: ArrowDownLeft,
            tone: 'bg-emerald-50 text-emerald-600',
            onClick: () => onNavigate('parties'),
          },
          {
            label: "You'll Pay",
            value: formatINRCompact(metrics.toPay),
            sub: 'To dairy suppliers',
            icon: ArrowUpRight,
            tone: 'bg-rose-50 text-rose-600',
            onClick: () => onNavigate('parties'),
          },
          {
            label: 'Stock Value',
            value: formatINRCompact(metrics.stockValue),
            sub: `${items.length} cold room SKUs`,
            icon: Package,
            tone: 'bg-sky-50 text-sky-600',
            onClick: () => onNavigate('items'),
          },
          {
            label: 'Cash + Bank + UPI',
            value: formatINRCompact(cashBankSummary.total),
            sub: `Cash ${formatINRCompact(cashBankSummary.cash)}`,
            icon: Wallet,
            tone: 'bg-amber-50 text-amber-600',
            onClick: () => onNavigate('cashbank'),
          },
          {
            label: 'Est. Net Profit',
            value: formatINRCompact(metrics.estNetProfit),
            sub: `After ${formatINRCompact(metrics.totalExpenses)} exp`,
            icon: TrendingUp,
            tone:
              metrics.estNetProfit >= 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700',
            onClick: () => onNavigate('reports', 'pnl'),
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  {kpi.label}
                </span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${kpi.tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-extrabold text-slate-900 tabular-nums">{kpi.value}</div>
              <div className="text-[11px] text-slate-500 mt-1">{kpi.sub}</div>
            </button>
          )
        })}
      </div>

      {/* Main Charts & Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sales vs Purchase Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-sans text-base font-bold text-slate-900">
                Sales vs Purchases (Last 14 Days)
              </h2>
              <p className="text-xs text-slate-500">Daily GST invoice &amp; purchase bill totals (₹)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" /> Sale
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Purchase
              </span>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                />
                <Tooltip
                  formatter={(v) => formatINR(v, 0)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="Sale" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Purchase" fill="#fb7185" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alerts: Low Stock & Expiring Batches */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" /> Low Stock Alerts
              </h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {metrics.lowStock.length}
              </span>
            </div>
            {metrics.lowStock.length === 0 ? (
              <div className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> All cold room SKUs are well stocked.
              </div>
            ) : (
              <div className="space-y-2">
                {metrics.lowStock.slice(0, 4).map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{i.name}</div>
                      <div className="text-[10px] text-slate-500">{i.freezerLoc}</div>
                    </div>
                    <span className="font-extrabold text-amber-800 whitespace-nowrap tabular-nums">
                      {i.stock} / min {i.minStock}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-sans text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-rose-500" /> Near-Expiry Batches
              </h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                {metrics.expiringSoon.length}
              </span>
            </div>
            {metrics.expiringSoon.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-sky-500" /> No batches expiring within 35 days.
              </div>
            ) : (
              <div className="space-y-2">
                {metrics.expiringSoon.slice(0, 3).map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/60"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{i.name}</div>
                      <div className="text-[10px] text-slate-500">Batch: {i.batchNo}</div>
                    </div>
                    <span className="font-bold text-rose-700 whitespace-nowrap">
                      {formatDate(i.expiryDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions & Top Selling SKUs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-sans text-sm font-bold text-slate-900">Recent Invoices &amp; Bills</h3>
            <button
              type="button"
              onClick={() => onNavigate('sales', 'invoices')}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              View All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <th className="py-2.5 px-3 text-left">Bill / Date</th>
                  <th className="py-2.5 px-2 text-left">Party</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right text-amber-800">Scheme</th>
                  <th className="py-2.5 px-2 text-right text-emerald-700">Disc</th>
                  <th className="py-2.5 px-2 text-right">Sales</th>
                  <th className="py-2.5 px-2 text-center">Status</th>
                  <th className="py-2.5 px-2.5 text-right">Print</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {recentTxns.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{t.number}</div>
                      <div className="text-[10px] text-slate-500">{formatDate(t.date)} · {t.kind}</div>
                    </td>
                    <td className="py-2.5 px-2 text-slate-700 font-medium max-w-[120px] truncate">
                      {t.party}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-slate-700">
                      {t.qty}
                    </td>
                    <td className="py-2.5 px-2 text-right text-amber-800 font-semibold whitespace-nowrap">
                      {t.scheme > 0 ? formatINR(t.scheme, 0) : '-'}
                    </td>
                    <td className="py-2.5 px-2 text-right text-emerald-700 font-semibold whitespace-nowrap">
                      {t.discount > 0 ? formatINR(t.discount, 0) : '-'}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatINR(t.amount, 0)}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : t.status === 'Partial'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onPrintDoc(
                            t.raw,
                            t.kind === 'Sale' ? 'TAX INVOICE' : 'PURCHASE BILL'
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                        title="Print bill"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <h3 className="font-sans text-sm font-bold text-slate-900 mb-3">Top Moving Ice Cream SKUs</h3>
          {topItems.length === 0 ? (
            <p className="text-xs text-slate-500">Create invoices to see top-selling flavours.</p>
          ) : (
            <div className="space-y-3">
              {topItems.map((item, idx) => {
                const maxRev = topItems[0]?.revenue || 1
                const pct = Math.max(8, Math.round((item.revenue / maxRev) * 100))
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 truncate">
                        {idx + 1}. {item.name}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums shrink-0">
                        {formatINRCompact(item.revenue)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-rose-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-600 font-semibold tabular-nums shrink-0">
                        {item.qty} {pluralizeUnit(item.unit, item.qty)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] tabular-nums text-slate-500">
                      <span className="text-amber-800 font-semibold">
                        Sch: {formatINR(item.scheme, 0)}
                      </span>
                      <span className="text-emerald-700 font-semibold">
                        Disc: {formatINR(item.discount, 0)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Storefront Orders Queue</span>
            <span className="font-bold text-slate-800">
              {orders.filter((o) => o.source === 'Storefront').length} total received
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
