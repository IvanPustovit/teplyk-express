export const paymentMethodUk: Record<string, string> = {
  cash: 'Готівка',
  card: 'Картка курʼєру',
  online: 'Онлайн оплата',
}

export const deliveryTypeUk: Record<string, string> = {
  asap: 'Якнайшвидше',
  scheduled: 'Запланована',
}

export const orderStatusUk: Record<string, string> = {
  pending: 'Очікує підтвердження',
  confirmed: 'Підтверджено',
  preparing: 'Готується',
  delivering: 'У дорозі',
  delivered: 'Доставлено',
  cancelled: 'Скасовано',
}

export function tPaymentMethod(v?: string) {
  if (!v) return '—'
  return paymentMethodUk[v] || v
}

export function tDeliveryType(v?: string) {
  if (!v) return '—'
  return deliveryTypeUk[v] || v
}

export function tOrderStatus(v?: string) {
  if (!v) return '—'
  return orderStatusUk[v] || v
}
