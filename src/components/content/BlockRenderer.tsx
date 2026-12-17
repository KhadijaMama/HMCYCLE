import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from "lucide-react";
import { slugify } from "@/commerce/content";
import type { ContentBlock } from "@/commerce/types";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Safe inline formatting: **bold**, *italic*, [text](url)             */
/* ------------------------------------------------------------------ */

function SmartLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent";
  if (href.startsWith("/") || href.startsWith("#")) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  const safe = /^(https?:|mailto:|tel:)/i.test(href) ? href : "#";
  return (
    <a href={safe} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  );
}

const INLINE = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;

/** Turn simple markdown into React elements (never raw HTML). */
export function InlineText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) out.push(text.slice(last, index));
    if (match[2] !== undefined) out.push(<strong key={key++} className="font-semibold text-white">{match[2]}</strong>);
    else if (match[3] !== undefined) out.push(<em key={key++}>{match[3]}</em>);
    else if (match[4] !== undefined) out.push(<SmartLink key={key++} href={match[5]}>{match[4]}</SmartLink>);
    last = index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Strip inline markdown, e.g. for anchor ids and tables of contents. */
export function plainText(text: string) {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
}

export function headingId(text: string) {
  return slugify(plainText(text)) || "section";
}

/** H2 headings, for a table of contents. */
export function tableOfContents(blocks: ContentBlock[]) {
  return blocks
    .filter((b): b is Extract<ContentBlock, { type: "heading" }> => b.type === "heading" && b.level === 2 && Boolean(b.text.trim()))
    .map((b) => ({ id: headingId(b.text), text: plainText(b.text) }));
}

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

const CALLOUT = {
  info: { icon: Info, cls: "border-sky-400/30 bg-sky-400/10 text-sky-100" },
  success: { icon: CheckCircle2, cls: "border-accent/30 bg-accent/10 text-white" },
  warning: { icon: AlertTriangle, cls: "border-amber-400/30 bg-amber-400/10 text-amber-50" },
};

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const list = items.filter((f) => f.q.trim());
  if (!list.length) return null;
  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
      {list.map((f, i) => (
        <details key={i} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-medium text-white marker:hidden hover:bg-white/[0.03]">
            {f.q}
            <ChevronDown className="h-4 w-4 shrink-0 text-white/50 transition group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5 text-sm leading-relaxed text-white/65">
            <InlineText text={f.a} />
          </div>
        </details>
      ))}
    </div>
  );
}

function Block({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "heading": {
      if (!block.text.trim()) return null;
      const id = headingId(block.text);
      return block.level === 2 ? (
        <h2 id={id} className="scroll-mt-28 pt-4 text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
          <InlineText text={block.text} />
        </h2>
      ) : (
        <h3 id={id} className="scroll-mt-28 pt-2 text-lg font-semibold text-white">
          <InlineText text={block.text} />
        </h3>
      );
    }
    case "paragraph":
      if (!block.text.trim()) return null;
      return (
        <div className="space-y-4">
          {block.text.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="whitespace-pre-line text-[15px] leading-[1.8] text-white/70 sm:text-base">
              <InlineText text={para} />
            </p>
          ))}
        </div>
      );
    case "list": {
      const items = block.items.filter((i) => i.trim());
      if (!items.length) return null;
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={cn("space-y-2 pl-5 text-[15px] leading-relaxed text-white/70 sm:text-base", block.ordered ? "list-decimal" : "list-disc marker:text-accent")}>
          {items.map((item, i) => (
            <li key={i} className="pl-1">
              <InlineText text={item} />
            </li>
          ))}
        </Tag>
      );
    }
    case "image":
      if (!block.src) return null;
      return (
        <figure>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface">
            <ProductImage src={block.src} alt={block.alt} className="h-auto max-h-[560px]" />
          </div>
          {block.caption && <figcaption className="mt-2 text-center text-xs text-white/45">{block.caption}</figcaption>}
        </figure>
      );
    case "quote":
      if (!block.text.trim()) return null;
      return (
        <blockquote className="border-l-2 border-accent pl-5">
          <p className="text-lg italic leading-relaxed text-white/85">
            <InlineText text={block.text} />
          </p>
          {block.cite && <cite className="mt-2 block text-sm not-italic text-white/45">— {block.cite}</cite>}
        </blockquote>
      );
    case "callout": {
      if (!block.text.trim()) return null;
      const { icon: Icon, cls } = CALLOUT[block.tone];
      return (
        <div className={cn("flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed", cls)}>
          <Icon className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="whitespace-pre-line">
            <InlineText text={block.text} />
          </p>
        </div>
      );
    }
    case "button": {
      if (!block.label.trim()) return null;
      const cls = "inline-flex min-h-11 items-center rounded-full bg-accent px-7 text-xs font-bold uppercase tracking-[0.18em] text-black transition hover:bg-white";
      return (
        <div>
          {block.href.startsWith("/") ? (
            <Link href={block.href} className={cls}>{block.label}</Link>
          ) : (
            <a href={/^(https?:|mailto:|tel:)/i.test(block.href) ? block.href : "#"} target="_blank" rel="noreferrer" className={cls}>
              {block.label}
            </a>
          )}
        </div>
      );
    }
    case "faq":
      return <FaqList items={block.items} />;
    case "table": {
      const [head, ...rows] = block.rows;
      if (!head) return null;
      return (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-white/5">
              <tr>
                {head.map((cell, i) => (
                  <th key={i} className="px-4 py-3 font-semibold text-white">
                    <InlineText text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r} className="border-t border-white/10">
                  {row.map((cell, i) => (
                    <td key={i} className="px-4 py-3 text-white/70">
                      <InlineText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "divider":
      return <hr className="border-white/10" />;
  }
}

/** Page and blog content in the dark storefront style. */
export function BlockRenderer({ blocks, className }: { blocks: ContentBlock[]; className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {blocks.map((block) => (
        <Block key={block.id} block={block} />
      ))}
    </div>
  );
}
