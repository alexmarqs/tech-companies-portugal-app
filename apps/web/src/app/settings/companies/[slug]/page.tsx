import { CompanyEditor } from "@/components/settings/companies/CompanyEditor";
import type { NextParams } from "@/lib/types";
import type { Metadata } from "next/types";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Edit company | Tech Companies Portugal",
  robots: {
    index: false,
    follow: false,
  },
};

// Signed-out visitors never get here: `proxy.ts` sends `/settings/*` to the
// login page. Membership is checked by the API (403 for non-members).
export default async function CompanyEditorPage({
  params,
}: {
  params: NextParams<{ slug: string }>;
}) {
  const { slug } = await params;

  // The editor keeps its open tab in the URL (`?tab=`).
  return (
    <Suspense fallback="">
      <CompanyEditor slug={slug} />
    </Suspense>
  );
}
