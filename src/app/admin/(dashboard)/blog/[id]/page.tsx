"use client";

import { useParams } from "next/navigation";
import { useCommerce, useHydrated } from "@/commerce/store";
import { BlogEditor } from "@/admin/components/content/BlogEditor";
import { ButtonLink, Card, EmptyState } from "@/admin/ui";

export default function EditBlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const state = useCommerce();
  const hydrated = useHydrated();
  const post = state.content.blogPosts.find((p) => p.id === id);

  if (!hydrated) return null;
  if (!post) {
    return (
      <Card>
        <EmptyState title="Post not found" text="It may have been deleted." action={<ButtonLink href="/admin/blog">Back to blog</ButtonLink>} />
      </Card>
    );
  }
  return <BlogEditor key={post.id} post={post} />;
}
