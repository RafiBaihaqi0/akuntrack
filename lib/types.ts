export type AccountStatus = 'belum_post' | 'belum_sold' | 'hold' | 'sold' | 'hb'
export type WalletType    = 'eldorado' | 'payoneer' | 'bank'
export type TransferType  =
  | 'sale_in'
  | 'eldorado_to_payoneer'
  | 'payoneer_to_bank'
  | 'bank_withdrawal'

export interface Account {
  id              : string
  game_name       : string
  account_content : string
  username        : string
  modal_idr       : number
  status          : AccountStatus
  sold_price_usd ?: number
  sold_kurs      ?: number
  sold_at        ?: string
  sold_price_idr ?: number
  fee_pct        ?: number
  fee_idr        ?: number
  gross_profit   ?: number
  nett_profit    ?: number
  notes          ?: string
  created_at      : string
  updated_at      : string
}

export interface Wallet {
  id          : string
  wallet_type : WalletType
  balance     : number
  currency    : string
  updated_at  : string
}

export interface WalletTransaction {
  id             : string
  transfer_type  : TransferType
  from_wallet   ?: WalletType
  to_wallet     ?: WalletType
  amount_usd    ?: number
  amount_idr    ?: number
  kurs          ?: number
  fee_usd       ?: number
  fee_idr       ?: number
  net_amount_usd?: number
  net_amount_idr?: number
  account_id    ?: string
  notes          : string
  transaction_at : string
}

export interface Settings {
  id           : string
  user_name    : string
  store_link   : string
  kurs         : number
  auto_kurs    : boolean
  fee_eldorado : number
}