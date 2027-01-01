import type { BudgetSummary as BudgetSummaryData } from "@/lib/budget";
import { SIDE_LABELS } from "@/lib/budget-constants";

export function BudgetSummary({ summary }: { summary: BudgetSummaryData }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-6 border-b border-gold-100 pb-3">
        <div>
          <p className="text-xs text-ink-muted">סה&quot;כ הוצאות</p>
          <p className="text-xl font-bold text-gold-600">₪{summary.total.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">חצי (החלק של כל צד)</p>
          <p className="text-xl font-bold text-ink">₪{summary.half.toLocaleString()}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {summary.sides.map((s) => (
          <div key={s.side} className="rounded-xl border border-gold-100 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-ink">{SIDE_LABELS[s.side]}</span>
              <span className="text-sm text-ink-muted">שילם/ו ₪{s.paid.toLocaleString()}</span>
            </div>
            <p className={`mt-1 text-sm ${s.balance >= 0 ? "text-sage-700" : "text-blush-500"}`}>
              {s.balance >= 0
                ? `שילמו ₪${s.balance.toLocaleString()} יותר מהחצי`
                : `עוד צריכים לשלם ₪${Math.abs(s.balance).toLocaleString()} כדי להגיע לחצי`}
            </p>
            <div className="mt-2 flex flex-col gap-1">
              {summary.byPayer
                .filter((p) => p.side === s.side)
                .map((p) => (
                  <div key={p.payerId} className="flex items-center justify-between text-xs text-ink-muted">
                    <span>{p.payerName}</span>
                    <span>₪{p.paid.toLocaleString()}</span>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
