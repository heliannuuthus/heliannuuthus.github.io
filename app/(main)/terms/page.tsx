import { Suspense } from "react";
import {
  getCategoryLabels,
  getTermCategories,
  getTermSummaries
} from "@/lib/terms";
import { buildCategoryMeta } from "@/lib/category-meta";
import TermsContent from "@/components/TermsContent";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terminology",
  description: "技术术语与核心概念索引，按领域与字母检索并与博客文章双向关联。"
};

export default function TermsPage() {
  const terms = getTermSummaries();
  const categoryMeta = buildCategoryMeta(
    getTermCategories(),
    getCategoryLabels()
  );

  return (
    <Suspense>
      <TermsContent terms={terms} categoryMeta={categoryMeta} />
    </Suspense>
  );
}
