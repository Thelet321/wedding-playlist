"use client";

import { buildSongsOpenMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { toWhatsAppPhone } from "@/lib/phone";

interface Member {
  id: string;
  name: string;
  phone: string | null;
  comingStatus: "PENDING" | "COMING" | "NOT_COMING";
  token: string;
}

export function MemberLinksList({ members }: { members: Member[] }) {
  function linkFor(token: string) {
    return typeof window !== "undefined" ? `${window.location.origin}/g/${token}` : `/g/${token}`;
  }

  function send(member: Member) {
    const whatsAppPhone = member.phone ? toWhatsAppPhone(member.phone) : null;
    if (!whatsAppPhone) return;
    const message = buildSongsOpenMessage(member.name, linkFor(member.token));
    window.open(buildWhatsAppUrl(whatsAppPhone, message), "_blank");
  }

  return (
    <ul className="space-y-1 text-sm">
      {members.map((member) => (
        <li key={member.id} className="flex items-center gap-2">
          <span className="text-ink">{member.name}</span>
          {member.comingStatus === "COMING" ? (
            member.phone ? (
              <button type="button" onClick={() => send(member)} className="text-green-700 underline">
                שליחה בוואטסאפ 💬
              </button>
            ) : (
              <span className="text-ink-muted">{linkFor(member.token)}</span>
            )
          ) : (
            <span className="text-ink-muted">{member.comingStatus === "PENDING" ? "לא ענה/תה" : "לא מגיע/ה"}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
