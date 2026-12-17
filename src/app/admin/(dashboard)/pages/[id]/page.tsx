"use client";

import { useParams } from "next/navigation";
import { useCommerce, useHydrated } from "@/commerce/store";
import { PageEditor } from "@/admin/components/content/PageEditor";
import { ButtonLink, Card, EmptyState } from "@/admin/ui";

export default function EditPagePage() {
  const { id } = useParams<{ id: string }>();
  const state = useCommerce();
  const hydrated = useHydrated();
  const page = state.content.pages.find((p) => p.id === id);

  if (!hydrated) return null;
  if (!page) {
    return (
      <Card>
        <EmptyState title="Page not found" text="It may have been deleted." action={<ButtonLink href="/admin/pages">Back to pages</ButtonLink>} />
      </Card>
    );
  }
  return <PageEditor key={page.id} page={page} />;
}
