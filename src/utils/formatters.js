export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
]

export const STATE_CODES = {
  'Andhra Pradesh': '37',
  'Arunachal Pradesh': '12',
  Assam: '18',
  Bihar: '10',
  Chhattisgarh: '22',
  Delhi: '07',
  Goa: '30',
  Gujarat: '24',
  Haryana: '06',
  'Himachal Pradesh': '02',
  Jharkhand: '20',
  Karnataka: '29',
  Kerala: '32',
  'Madhya Pradesh': '23',
  Maharashtra: '27',
  Manipur: '14',
  Meghalaya: '17',
  Mizoram: '15',
  Nagaland: '13',
  Odisha: '21',
  Punjab: '03',
  Rajasthan: '08',
  Sikkim: '11',
  'Tamil Nadu': '33',
  Telangana: '36',
  Tripura: '16',
  'Uttar Pradesh': '09',
  Uttarakhand: '05',
  'West Bengal': '19',
}

export const GST_RATES = [0, 5, 12, 18, 28]

export const UNITS = ['Box', 'Tub', 'Crate', 'Carton', 'Pcs', 'Pack', 'Tray', 'Can']

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Credit']

export const ITEM_CATEGORIES = [
  'Family Packs',
  'Party Tubs',
  'Cones & Cups',
  'Bars & Sticks',
  'Novelties & Kulfi',
  'Bulk 5L Cans',
]

export const EXPENSE_CATEGORIES = [
  'Freezer Electricity',
  'Reefer Van Diesel',
  'Staff Salaries',
  'Dry Ice & Packaging',
  'Cold Room Rent',
  'Vehicle Maintenance',
  'Loading & Unloading',
  'Office & Telephone',
  'Marketing & Boards',
  'Other Expense',
]

export function formatINR(value, decimals = 2) {
  const num = Number(value || 0)
  const sign = num < 0 ? '-' : ''
  return (
    sign +
    '₹' +
    Math.abs(num).toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  )
}

export function formatINRCompact(value) {
  const num = Number(value || 0)
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`
  return formatINR(num, 0)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''))
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysAgoISO(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysFromNowISO(days) {
  return daysAgoISO(-days)
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function numberToIndianWords(amount) {
  const num = Math.round(Number(amount || 0))
  if (num === 0) return 'Rupees Zero Only'
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ]
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  const twoDigits = (n) => {
    if (n < 20) return a[n]
    return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '')
  }

  const threeDigits = (n) => {
    let str = ''
    if (n >= 100) {
      str += a[Math.floor(n / 100)] + ' Hundred'
      n %= 100
      if (n) str += ' '
    }
    if (n) str += twoDigits(n)
    return str
  }

  let n = Math.abs(num)
  const parts = []
  const crore = Math.floor(n / 10000000)
  n %= 10000000
  const lakh = Math.floor(n / 100000)
  n %= 100000
  const thousand = Math.floor(n / 1000)
  n %= 1000
  const rest = n

  if (crore) parts.push(`${twoDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`)
  if (rest) parts.push(threeDigits(rest))

  return `${num < 0 ? 'Minus ' : ''}Rupees ${parts.join(' ')} Only`
}

export function exportToCSV(filename, headers, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v)
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function buildWhatsAppLink(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '')
  const formatted = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`
}

export function isExpiringSoon(expiryDate, thresholdDays = 30) {
  if (!expiryDate) return false
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const exp = new Date(expiryDate + 'T00:00:00')
  const diff = (exp - now) / (1000 * 60 * 60 * 24)
  return diff <= thresholdDays
}

export function pluralizeUnit(unit = 'Unit', qty = 1) {
  const n = Number(qty || 0)
  if (n === 1) return unit
  if (unit === 'Pcs') return 'Pcs'
  if (unit === 'Box') return 'Boxes'
  if (/(s|x|ch|sh)$/i.test(unit)) return `${unit}es`
  return `${unit}s`
}

// Compress an uploaded image file to a JPEG data URL so it persists smoothly in localStorage
export function fileToCompressedDataUrl(file, maxWidth = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'))
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file'))
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width)
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export const PRESET_STOREFRONT_IMAGES = [
  { label: 'Hero Spread', url: '/images/hero-icecream.jpg' },
  { label: 'Family Packs', url: '/images/cat-family-packs.jpg' },
  { label: 'Cones & Bars', url: '/images/cat-cones-bars.jpg' },
  { label: 'Bulk 5L Catering', url: '/images/cat-bulk-catering.jpg' },
]
