// lib/calc-joint.ts
// Kalkulasi fee tarik bareng
//
// Formula:
//   total_fee = (FEE_PCT% × total) + FLAT_FEE
//   fee_user  = (porsi_user / total) × total_fee   ← SEMUA proporsional
//   nett_user = porsi_user - fee_user

export const FEE_PCT  = 0.04   // 4%
export const FLAT_FEE = 2.00   // $2 flat dibagi proporsional

export interface JointWithdrawCalc {
  total: number

  // User A
  aGross : number   // porsi sebelum fee
  aFee   : number
  aNet   : number
  aNetIdr: number

  // User B
  bGross : number
  bFee   : number
  bNet   : number
  bNetIdr: number

  totalFee: number
}

export function calcJointWithdraw(
  aAmount : number,   // porsi dollar user A
  bAmount : number,   // porsi dollar user B
  kurs    : number
): JointWithdrawCalc {
  const total    = aAmount + bAmount
  const totalFee = total * FEE_PCT + FLAT_FEE

  const aFee  = total > 0 ? (aAmount / total) * totalFee : 0
  const bFee  = total > 0 ? (bAmount / total) * totalFee : 0

  const aNet  = aAmount - aFee
  const bNet  = bAmount - bFee

  return {
    total,
    aGross : aAmount,
    aFee   : Math.round(aFee   * 100) / 100,
    aNet   : Math.round(aNet   * 100) / 100,
    aNetIdr: Math.round(aNet   * kurs),
    bGross : bAmount,
    bFee   : Math.round(bFee   * 100) / 100,
    bNet   : Math.round(bNet   * 100) / 100,
    bNetIdr: Math.round(bNet   * kurs),
    totalFee: Math.round(totalFee * 100) / 100,
  }
}

// Tarik sendiri — fee normal: 4% + $2 flat (tidak dibagi)
export function calcSoloWithdraw(amount: number, kurs: number) {
  const fee    = amount * FEE_PCT + FLAT_FEE
  const net    = amount - fee
  return {
    gross  : amount,
    fee    : Math.round(fee  * 100) / 100,
    net    : Math.round(net  * 100) / 100,
    netIdr : Math.round(net  * kurs),
  }
}