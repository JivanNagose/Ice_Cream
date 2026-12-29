// Indian GST calculation engine matching Jivan billing semantics
// Supports:
// - Reusable % Trade Schemes (auto-matched by item / category / brand / party / min qty / date)
// - Scheme % applied FIRST (pre-GST), Discount % applied next (pre-GST)
// - Optional Bill-level Scheme % (proportionally allocated before GST)
// - Tax-Exclusive & Tax-Inclusive rates, CGST+SGST vs IGST, HSN summary, and round-off.

export function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100
}

/**
 * Find the best matching active scheme rule for an item line.
 * Returns { schemePct, schemeId, schemeName } or { schemePct: 0, schemeId: '', schemeName: '' }.
 */
export function resolveAutoScheme(item, qty = 1, schemes = [], partyId = '', billDate = '') {
  if (!item || !Array.isArray(schemes) || schemes.length === 0) {
    return { schemePct: 0, schemeId: '', schemeName: '' }
  }
  const nQty = Number(qty || 0)
  const checkDate = billDate || new Date().toISOString().slice(0, 10)

  let best = null
  let bestScore = -1

  for (const s of schemes) {
    if (!s || s.active === false) continue
    const pct = Number(s.schemePct || 0)
    if (pct <= 0) continue

    // Date window
    if (s.validFrom && checkDate < s.validFrom) continue
    if (s.validTo && checkDate > s.validTo) continue

    // Party match
    if (s.partyId && s.partyId !== 'All' && partyId && s.partyId !== partyId) continue
    if (s.partyId && s.partyId !== 'All' && !partyId) continue

    // Minimum qty
    if (nQty < Number(s.minQty || 0)) continue

    // Scope match & specificity score
    let specificity = 0
    if (s.scope === 'item') {
      if (s.targetValue !== item.id) continue
      specificity = 400
    } else if (s.scope === 'category') {
      if (s.targetValue !== item.category) continue
      specificity = 300
    } else if (s.scope === 'brand') {
      if ((s.targetValue || '').toLowerCase() !== (item.brand || '').toLowerCase()) continue
      specificity = 200
    } else {
      // 'all'
      specificity = 100
    }

    if (s.partyId && s.partyId !== 'All') specificity += 50

    // Prefer highest specificity, then highest % scheme on tie
    const score = specificity * 1000 + pct
    if (score > bestScore) {
      bestScore = score
      best = s
    }
  }

  // Fallback to item's own defaultSchemePct if set
  const itemDefaultPct = Number(item.defaultSchemePct || 0)
  if (!best && itemDefaultPct > 0) {
    return {
      schemePct: itemDefaultPct,
      schemeId: 'item_default',
      schemeName: 'Item Default Scheme',
    }
  }

  if (!best) return { schemePct: 0, schemeId: '', schemeName: '' }
  return {
    schemePct: Number(best.schemePct || 0),
    schemeId: best.id,
    schemeName: best.name,
  }
}

export function computeLineTax(line, isInterState = false, billSchemePct = 0) {
  const qty = Math.max(0, Number(line.qty || 0))
  const rate = Math.max(0, Number(line.rate || 0))
  const schemePct = Math.min(100, Math.max(0, Number(line.schemePct || 0)))
  const discountPct = Math.min(100, Math.max(0, Number(line.discountPct || 0)))
  const gstRate = Math.max(0, Number(line.gstRate || 0))
  const taxInclusive = Boolean(line.taxInclusive)

  const gross = qty * rate

  // 1) Line Scheme (%) — fallback to legacy fixed schemeAmount if schemePct is 0
  let schemeAmount = 0
  if (schemePct > 0) {
    schemeAmount = (gross * schemePct) / 100
  } else if (Number(line.schemeAmount || 0) > 0 && line.schemePct === undefined) {
    schemeAmount = Math.min(gross, Number(line.schemeAmount))
  }
  const afterLineScheme = Math.max(0, gross - schemeAmount)

  // 2) Optional Bill-Level Scheme (%) applied proportionally before GST
  const appliedBillSchemePct = Math.min(100, Math.max(0, Number(billSchemePct || 0)))
  const allocatedBillScheme =
    appliedBillSchemePct > 0 ? (afterLineScheme * appliedBillSchemePct) / 100 : 0
  const afterAllScheme = Math.max(0, afterLineScheme - allocatedBillScheme)

  // 3) Trade / Cash Discount (%) on remaining amount after scheme (pre-GST)
  const discountAmount = (afterAllScheme * discountPct) / 100
  const netBeforeTax = Math.max(0, afterAllScheme - discountAmount)

  let taxableValue = 0
  let taxAmount = 0
  let total = 0

  if (taxInclusive && gstRate > 0) {
    taxableValue = netBeforeTax / (1 + gstRate / 100)
    taxAmount = netBeforeTax - taxableValue
    total = netBeforeTax
  } else {
    taxableValue = netBeforeTax
    taxAmount = (taxableValue * gstRate) / 100
    total = taxableValue + taxAmount
  }

  const cgst = isInterState ? 0 : taxAmount / 2
  const sgst = isInterState ? 0 : taxAmount / 2
  const igst = isInterState ? taxAmount : 0

  return {
    qty,
    rate,
    grossAmount: round2(gross),
    schemePct: round2(schemePct),
    schemeAmount: round2(schemeAmount),
    allocatedBillScheme: round2(allocatedBillScheme),
    totalLineScheme: round2(schemeAmount + allocatedBillScheme),
    discountPct: round2(discountPct),
    discountAmount: round2(discountAmount),
    taxableValue: round2(taxableValue),
    gstRate,
    taxAmount: round2(taxAmount),
    cgst: round2(cgst),
    sgst: round2(sgst),
    igst: round2(igst),
    total: round2(total),
  }
}

export function computeDocumentTotals(lines = [], options = {}) {
  const {
    isInterState = false,
    applyRoundOff = true,
    extraDiscount = 0,
    billSchemePct = 0,
    schemeTotal = 0, // legacy fallback ₹ if passed
  } = options

  const pctBillScheme = Math.min(100, Math.max(0, Number(billSchemePct || 0)))

  // First pass: calculate line qty, gross & line scheme
  let totalQty = 0
  let subtotal = 0
  let totalPctDiscount = 0
  let lineSchemeTotal = 0
  let billSchemeAmount = 0
  let taxableTotal = 0
  let cgstTotal = 0
  let sgstTotal = 0
  let igstTotal = 0
  let taxTotal = 0
  let lineGrandTotal = 0
  const hsnMap = {}

  // If a legacy fixed schemeTotal (₹) is passed without billSchemePct, convert to effective %
  let effectiveBillSchemePct = pctBillScheme
  if (effectiveBillSchemePct <= 0 && Number(schemeTotal || 0) > 0) {
    const baseSum = lines.reduce((sum, l) => {
      const g = Math.max(0, Number(l.qty || 0)) * Math.max(0, Number(l.rate || 0))
      const sp = Math.min(100, Math.max(0, Number(l.schemePct || 0)))
      const sa = sp > 0 ? (g * sp) / 100 : Math.min(g, Number(l.schemeAmount || 0))
      return sum + Math.max(0, g - sa)
    }, 0)
    if (baseSum > 0) {
      effectiveBillSchemePct = Math.min(100, (Number(schemeTotal) / baseSum) * 100)
    }
  }

  const computedLines = lines.map((line) => {
    const c = computeLineTax(line, isInterState, effectiveBillSchemePct)
    totalQty += c.qty
    subtotal += c.grossAmount
    totalPctDiscount += c.discountAmount
    lineSchemeTotal += c.schemeAmount
    billSchemeAmount += c.allocatedBillScheme
    taxableTotal += c.taxableValue
    cgstTotal += c.cgst
    sgstTotal += c.sgst
    igstTotal += c.igst
    taxTotal += c.taxAmount
    lineGrandTotal += c.total

    const hsnKey = `${line.hsn || '21050000'}_${c.gstRate}`
    if (!hsnMap[hsnKey]) {
      hsnMap[hsnKey] = {
        hsn: line.hsn || '21050000',
        gstRate: c.gstRate,
        taxableValue: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        taxAmount: 0,
      }
    }
    hsnMap[hsnKey].taxableValue = round2(hsnMap[hsnKey].taxableValue + c.taxableValue)
    hsnMap[hsnKey].cgst = round2(hsnMap[hsnKey].cgst + c.cgst)
    hsnMap[hsnKey].sgst = round2(hsnMap[hsnKey].sgst + c.sgst)
    hsnMap[hsnKey].igst = round2(hsnMap[hsnKey].igst + c.igst)
    hsnMap[hsnKey].taxAmount = round2(hsnMap[hsnKey].taxAmount + c.taxAmount)

    return { ...line, ...c }
  })

  const extraDisc = Math.max(0, Number(extraDiscount || 0))
  const rawTotal = Math.max(0, lineGrandTotal - extraDisc)
  const grandTotal = applyRoundOff ? Math.round(rawTotal) : round2(rawTotal)
  const roundOff = round2(grandTotal - rawTotal)

  return {
    lines: computedLines,
    totalQty: round2(totalQty),
    subtotal: round2(subtotal),
    totalPctDiscount: round2(totalPctDiscount),
    lineSchemeTotal: round2(lineSchemeTotal),
    billSchemePct: round2(pctBillScheme),
    billSchemeAmount: round2(billSchemeAmount),
    totalScheme: round2(lineSchemeTotal + billSchemeAmount),
    totalDiscount: round2(totalPctDiscount + extraDisc),
    extraDiscount: round2(extraDisc),
    taxableTotal: round2(taxableTotal),
    cgstTotal: round2(cgstTotal),
    sgstTotal: round2(sgstTotal),
    igstTotal: round2(igstTotal),
    taxTotal: round2(taxTotal),
    rawTotal: round2(rawTotal),
    roundOff,
    grandTotal,
    isInterState,
    hsnSummary: Object.values(hsnMap),
  }
}

export function getPaymentStatus(grandTotal, paidAmount) {
  const total = round2(grandTotal)
  const paid = round2(paidAmount)
  if (total <= 0) return 'Paid'
  if (paid >= total - 0.01) return 'Paid'
  if (paid > 0) return 'Partial'
  return 'Unpaid'
}
