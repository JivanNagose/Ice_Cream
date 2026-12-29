import { useState } from 'react'
import { Banknote, Landmark, Smartphone, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { formatDate, formatINR } from '../../utils/formatters'

export default function CashBankView() {
  const { state, cashBankSummary } = useStore()
  const [modeFilter, setModeFilter] = useState('All')

  const filtered = cashBankSummary.txns.filter((t) =>
    modeFilter === 'All' ? true : t.mode === modeFilter
  )

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
          Cash, Bank &amp; UPI Accounts
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time liquidity computed from opening balances, invoices, purchases, payments &amp; expenses
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md">
          <div className="text-[11px] font-bold uppercase text-slate-400">Total Liquid Funds</div>
          <div className="text-2xl font-extrabold tabular-nums mt-2">
            {formatINR(cashBankSummary.total)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Cash + Bank + UPI combined</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-500">Cash in Hand</span>
            <Banknote className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatINR(cashBankSummary.cash)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Opening: {formatINR(state.settings.openingCashBalance, 0)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-500">Bank Account</span>
            <Landmark className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatINR(cashBankSummary.bank)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 truncate">
            {state.settings.bankName} · {state.settings.accountNumber.slice(-4)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase text-slate-500">UPI Wallet</span>
            <Smartphone className="w-5 h-5 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {formatINR(cashBankSummary.upi)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 truncate">{state.settings.upiId}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-sans text-sm font-bold text-slate-900">Account Passbook</h3>
          <div className="flex gap-1.5">
            {['All', 'Cash', 'Bank Transfer', 'UPI'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  modeFilter === m
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 px-4 text-left">Date</th>
                <th className="py-2.5 px-3 text-left">Particulars</th>
                <th className="py-2.5 px-3 text-left">Account</th>
                <th className="py-2.5 px-3 text-center">Type</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{formatDate(t.date)}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{t.title}</div>
                    <div className="text-[10px] text-slate-500">{t.category}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700 font-medium">{t.mode}</td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.direction === 'in'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {t.direction === 'in' ? (
                        <ArrowDownLeft className="w-3 h-3" />
                      ) : (
                        <ArrowUpRight className="w-3 h-3" />
                      )}
                      {t.direction === 'in' ? 'In' : 'Out'}
                    </span>
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-extrabold whitespace-nowrap ${
                      t.direction === 'in' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {t.direction === 'in' ? '+' : '-'}
                    {formatINR(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
