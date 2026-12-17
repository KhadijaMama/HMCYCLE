import Link from "next/link";

/** Friendly "not found" block for missing categories, brands, etc. */
export function NotFoundState({
  title,
  text,
  links = [],
}: {
  title: string;
  text?: string;
  links?: { label: string; href: string }[];
}) {
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <h1 className="text-3xl font-semibold text-white">{title}</h1>
      {text && <p className="mt-3 text-white/55">{text}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link href="/products" className="flex h-10 items-center rounded-full bg-accent px-5 text-xs font-bold uppercase tracking-wider text-black">
          Browse all products
        </Link>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="flex h-10 items-center rounded-full border border-white/15 px-4 text-sm text-white/80 hover:border-white/40">
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
