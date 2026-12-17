"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCommerce } from "@/commerce/store";
import { PageHeader, Tabs } from "@/admin/ui";
import { ContentSeoTab } from "./ContentSeoTab";
import { EntitySeoTab } from "./EntitySeoTab";
import { HealthTab } from "./HealthTab";
import { RouteSeoTab } from "./RouteSeoTab";
import { SiteDefaultsTab } from "./SiteDefaultsTab";

const TABS = [
  { value: "health", label: "SEO health" },
  { value: "site", label: "Site defaults" },
  { value: "pages", label: "Page SEO" },
  { value: "products", label: "Products" },
  { value: "categories", label: "Categories" },
  { value: "brands", label: "Brands" },
  { value: "content", label: "Pages & blog" },
] as const;

type TabKey = (typeof TABS)[number]["value"];

export function SeoAdmin() {
  const state = useCommerce();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get("tab");
  const tab: TabKey = TABS.some((t) => t.value === requested) ? (requested as TabKey) : "health";

  const setTab = (next: TabKey) => router.replace(`${pathname}?tab=${next}`, { scroll: false });

  return (
    <>
      <PageHeader
        title="SEO & AEO"
        subtitle="Control how your shop appears on Google. AEO: answer engines like Google AI Overviews and ChatGPT read your FAQs and clear answers."
      />
      <div className="mb-5">
        <Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ value: t.value, label: t.label }))} />
      </div>
      {tab === "health" && <HealthTab state={state} />}
      {tab === "site" && <SiteDefaultsTab key={JSON.stringify(state.content.seo)} seo={state.content.seo} />}
      {tab === "pages" && <RouteSeoTab seo={state.content.seo} />}
      {tab === "products" && <EntitySeoTab state={state} kind="product" />}
      {tab === "categories" && <EntitySeoTab state={state} kind="category" />}
      {tab === "brands" && <EntitySeoTab state={state} kind="brand" />}
      {tab === "content" && <ContentSeoTab state={state} />}
    </>
  );
}
