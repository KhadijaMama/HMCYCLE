"use client";

import { useState } from "react";
import { useCommerce, useHydrated } from "@/commerce/store";
import { PageHeader, Tabs } from "@/admin/ui";
import { InternalLinksDatalist } from "@/admin/components/website/fields";
import { SectionsEditor } from "@/admin/components/website/SectionsEditor";
import { AnnouncementEditor, PopupEditor, SocialEditor } from "@/admin/components/website/SiteEditors";

type Tab = "sections" | "popup" | "announcement" | "social";

export default function WebsitePage() {
  const state = useCommerce();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<Tab>("sections");
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const content = state.content;

  return (
    <>
      <PageHeader
        title="Home Page Builder"
        subtitle="Choose which sections the home page shows, in what order, and edit the popup, top bar and social links."
      />
      <InternalLinksDatalist />
      <div className="mb-5">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "sections", label: "Home page sections", count: content.homeSections.length },
            { value: "popup", label: "Popup" },
            { value: "announcement", label: "Announcement bar" },
            { value: "social", label: "Social links" },
          ]}
        />
      </div>

      {!hydrated ? (
        <p className="py-10 text-center text-sm text-zinc-500">Loading…</p>
      ) : (
        <>
          {/* Each editor works on a draft; the key resets it when the saved content changes. */}
          {tab === "sections" && (
            <SectionsEditor
              key={JSON.stringify(content.homeSections)}
              initial={content.homeSections}
              selectedId={selectedSection}
              onSelect={setSelectedSection}
            />
          )}
          {tab === "popup" && <PopupEditor key={JSON.stringify(content.popup)} initial={content.popup} />}
          {tab === "announcement" && <AnnouncementEditor key={JSON.stringify(content.announcement)} initial={content.announcement} />}
          {tab === "social" && <SocialEditor key={JSON.stringify(content.social)} initial={content.social} />}
        </>
      )}
    </>
  );
}
