"use client"
import { fetcher } from "@/utils/fetcher"
export interface ReaderPlan {
  id: string
  name: string
  plans: {
    id: string
    name: string
    prices: {
      id: string
      currency: string
      unitAmount: number
      interval: string
    }[]
  }[]
}
export interface ReaderInvoice {
  id: string
  status: string
  currency: string
  amountDue: number
}
export interface ReaderSubscription {
  id: string
  status: string
  cancelAtPeriodEnd: boolean
}
export interface ReaderPayment {
  id: string
  status: string
  amount: number
  currency: string
  referenceId: string
}
export interface ReaderCheckout {
  checkout?: { url?: string; clientSecret?: string; publishableKey?: string }
  payment?: { id: string }
}
export async function readerBillingSnapshot(offset = 0) {
  const [catalog, subscriptions, invoices, payments, entitlements] =
    await Promise.all([
      fetcher<ReaderPlan[]>({
        url: "/external/billing/catalog",
        baseURL: null,
        query: { application: "reader", limit: 50, offset: 0 },
      }),
      fetcher<ReaderSubscription[]>({
        url: "/external/billing/subscription",
        baseURL: null,
        query: { limit: 20, offset },
      }),
      fetcher<ReaderInvoice[]>({
        url: "/external/billing/invoice",
        baseURL: null,
        query: { limit: 20, offset },
      }),
      fetcher<ReaderPayment[]>({
        url: "/external/payment",
        baseURL: null,
        query: { limit: 20, offset, referenceType: "invoice" },
      }),
      fetcher<{ featureKey?: string; value: unknown }[]>({
        url: "/external/billing/entitlement",
        baseURL: null,
        query: { application: "reader" },
      }),
    ])
  return { catalog, subscriptions, invoices, payments, entitlements }
}
export async function readerSubscribe(priceId: string) {
  return fetcher({
    url: "/external/billing/subscription",
    baseURL: null,
    method: "POST",
    body: { priceId, quantity: 1 },
  })
}
export async function readerCancelSubscription(id: string, resume: boolean) {
  return fetcher({
    url: `/external/billing/subscription/${id}/${resume ? "resume" : "cancel"}`,
    baseURL: null,
    method: "POST",
    body: { atPeriodEnd: true },
  })
}
export async function readerPayInvoice(id: string, provider: string) {
  return fetcher<ReaderCheckout>({
    url: `/external/billing/invoice/${id}/payment`,
    baseURL: null,
    method: "POST",
    headers: { "Idempotency-Key": `reader-invoice:${id}:${provider}` },
    body: { provider, returnUrl: window.location.origin + "/billing" },
    unwrapData: false,
  })
}
export async function readerReconcileInvoice(id: string, paymentId: string) {
  return fetcher({
    url: `/external/billing/invoice/${id}/reconcile`,
    baseURL: null,
    method: "POST",
    body: { paymentId },
  })
}
