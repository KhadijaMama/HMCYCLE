import Link from "next/link";

type Props = {
  searchParams: Promise<{ order?: string; id?: string }>;
};

export default async function OrderSuccessPage({ searchParams }: Props) {
  const { order, id } = await searchParams;

  return (
    <div className="relative mx-auto min-h-[70vh] max-w-2xl px-5 pb-24 pt-8 sm:pt-12 text-center">
      <svg viewBox="0 0 400 120" className="mx-auto mb-10 h-24 w-full max-w-md">
        <path
          d="M20,80 C100,20 180,100 260,50 C320,20 360,60 380,40"
          fill="none"
          stroke="#c8ff00"
          strokeWidth="2"
          className="route-line"
        />
        <circle cx="380" cy="40" r="6" fill="#c8ff00" />
      </svg>
      <p className="text-xs uppercase tracking-[0.35em] text-accent">Confirmed</p>
      <h1 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">YOUR RIDE IS ON ITS WAY.</h1>
      <p className="mt-4 text-white/55">
        Thank you for shopping with HM CYCLE. Your order has been received. Keep your order number to track the delivery.
      </p>
      {order && (
        <p className="mt-6 rounded-2xl border border-white/10 bg-surface py-4 text-sm text-white/70">
          Order Number: <strong className="text-accent">{order}</strong>
        </p>
      )}
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {order && (
          <Link
            href={`/track-order?order=${encodeURIComponent(order)}`}
            className="rounded-full bg-accent px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-black"
          >
            Track Order
          </Link>
        )}
        {id && (
          <Link
            href={`/account/orders/${id}`}
            className="rounded-full border border-white/20 px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white"
          >
            View in My Account
          </Link>
        )}
        <Link
          href="/collections/all-bicycles"
          className="rounded-full border border-white/20 px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-white"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
