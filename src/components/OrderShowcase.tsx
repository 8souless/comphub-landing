/**
 * /order: the three Kokonut UI components (src/components/kokonutui) with CompHub content, as one React island.
 * The CompHub store is not open: every product, price and order below is a placeholder to replace, and paying never
 * charges anything. onPay rejects, so the checkout shows its own error state ("nothing was charged") instead of a
 * fake success. The order status is driven (status="on-the-way"), so it shows a fixed example, not a ticking demo.
 * All three panels tell one order (CH-0001: one Operator hoodie, 22% VAT, free shipping), in one currency format,
 * timed from now. The root is display: contents, so the panels sit in the page's own grid (.order-layout).
 */
import type { ReactNode } from 'react';
import AICheckout, { type CheckoutDetails } from '@/components/kokonutui/ai-checkout';
import AIOrderStatus, { type DeliveryOrder } from '@/components/kokonutui/ai-order-status';
import ReceiptPrinter, { type ReceiptItem } from '@/components/kokonutui/receipt-printer';

export const STORE_CLOSED_MESSAGE = 'The CompHub store is not open yet. Nothing was charged.';

/** Placeholder order: one Operator hoodie (prices in euro cents for the checkout). */
export const CHECKOUT: CheckoutDetails = {
  merchant: 'CompHub',
  item: {
    title: 'Operator hoodie',
    subtitle: 'Black, CH chest print',
    unitPrice: 5900,
    quantity: 1,
    maxQuantity: 4,
    icon: (
      <img
        src="/media/v3/chibi-point-800.webp"
        alt=""
        width={443}
        height={800}
        className="h-10 w-auto"
      />
    ),
  },
  taxRate: 0.22,
  currency: 'EUR',
  cardLast4: '4242',
  delivery: 'Ships when the store opens',
};

export const ORDER_ID = 'CH-0001';
export const ETA_MINUTES = 18;

/** The same order as the checkout: price in euros, as the receipt prints it. */
export const RECEIPT_ITEMS: ReceiptItem[] = [
  {
    name: CHECKOUT.item.title,
    quantity: CHECKOUT.item.quantity,
    price: CHECKOUT.item.unitPrice / 100,
  },
];

const clock = (d: Date): string =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);

/** Pure: the receipt's date line for a moment, "28 Nov 2026 · 18:22". */
export function receiptDate(d: Date): string {
  const day = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
  return `${day} · ${clock(d)}`;
}

/** Pure: the delivery for an order placed at `now`, arriving ETA_MINUTES later. */
export function orderAt(now: Date): DeliveryOrder {
  return {
    merchant: 'CompHub',
    orderId: ORDER_ID,
    courier: 'Marco',
    vehicle: 'Bike',
    minutes: ETA_MINUTES,
    progress: 0.55,
    arriveAt: clock(new Date(now.getTime() + ETA_MINUTES * 60_000)),
  };
}

/** The store is closed: reject every payment with a clear reason; the checkout shows it under the order. */
export async function payWhileClosed(): Promise<string> {
  throw new Error(STORE_CLOSED_MESSAGE);
}

function Panel({
  index,
  label,
  className,
  children,
}: {
  index: string;
  label: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 ${className}`}>
      <p className="font-mono text-[12px] text-zinc-400 tracking-[0.02em]">
        <span className="text-zinc-100 tabular-nums">{index}</span> / {label}
      </p>
      {children}
    </section>
  );
}

export default function OrderShowcase() {
  const now = new Date();
  return (
    <div className="dark contents">
      <Panel
        index="01"
        label="Checkout"
        className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:self-center lg:justify-self-end"
      >
        <AICheckout
          prompt="Order the Operator hoodie in black"
          message="One Operator hoodie in black, sent when the store opens. Want me to place it?"
          confirmation="Done. You will get a message when it ships."
          checkout={CHECKOUT}
          onPay={payWhileClosed}
        />
      </Panel>
      <Panel index="02" label="Order status" className="lg:col-span-7 lg:row-start-2">
        <AIOrderStatus
          prompt="Where is my order?"
          message="It is on the way with Marco. I will keep this updated."
          order={orderAt(now)}
          status="on-the-way"
        />
      </Panel>
      <Panel index="03" label="Receipt" className="lg:col-span-5 lg:row-start-2 lg:justify-self-end">
        <ReceiptPrinter
          merchant="CompHub"
          order={ORDER_ID}
          date={receiptDate(now)}
          items={RECEIPT_ITEMS}
          tax={CHECKOUT.taxRate}
          currency="€"
          autoPrint
        />
      </Panel>
    </div>
  );
}
