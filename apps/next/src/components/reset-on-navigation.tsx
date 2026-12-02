"use client";

import { useRouter } from "next/navigation";
import { Fragment } from "react";

// Cache Components ではページの状態が遷移をまたいで保持される(React Activity)。
// フォームはリンクで開き直すたびに初期状態に戻す。
export function ResetOnNavigation({ children }: { children: React.ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
