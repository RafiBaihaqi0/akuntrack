// Format angka ke IDR
export function fmtIDR(n: number): string {
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(2)}jt`
  if (n >= 1_000)     return `Rp ${Math.round(n / 1_000)}K`
  return `Rp ${Math.round(n)}`
}

// Kalkulasi profit saat akun sold
export function calcSaleProfit(
  modalIdr  : number,
  priceUsd  : number,
  kurs      : number,
  feePct    : number = 15
) {
  const priceIdr   = priceUsd * kurs
  const feeIdr     = priceIdr * (feePct / 100)
  const grossProfit = priceIdr - modalIdr
  const nettProfit  = grossProfit - feeIdr
  return { priceIdr, feeIdr, grossProfit, nettProfit }
}

// Kalkulasi fee Eldorado → Payoneer
// Fee = 4% dari jumlah + $2 flat
export function calcWithdrawalFee(amountUsd: number, kurs: number) {
  const feeUsd   = parseFloat(((amountUsd * 0.04) + 2).toFixed(2))
  const netUsd   = parseFloat((amountUsd - feeUsd).toFixed(2))
  const feeIdr   = Math.round(feeUsd * kurs)
  const netIdr   = Math.round(netUsd * kurs)
  return { feeUsd, netUsd, feeIdr, netIdr }
}