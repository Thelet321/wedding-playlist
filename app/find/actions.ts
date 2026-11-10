"use server";

import { redirect } from "next/navigation";
import { findPersonLink } from "@/lib/people";

export interface FindLinkState {
  error?: string;
}

export async function findMyLinkAction(_prevState: FindLinkState, formData: FormData): Promise<FindLinkState> {
  const name = String(formData.get("name") ?? "");
  const phone = String(formData.get("phone") ?? "");

  const token = await findPersonLink(name, phone);
  if (!token) {
    return { error: "לא הצלחנו למצוא אתכם — ודאו שהשם והטלפון מדויקים, או פנו לראש המשפחה שלכם." };
  }
  redirect(`/g/${token}`);
}
