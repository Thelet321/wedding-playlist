import type { BudgetSummary as BudgetSummaryData } from "@/lib/budget";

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
      <div className="mt-3 flex flex-col gap-2">
        {summary.byPayer.map((p) => (
          <div key={p.payerId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-ink">{p.payerName}</span>
            <span className="text-ink-muted">שילם/ה ₪{p.paid.toLocaleString()}</span>
            <span className={p.balance >= 0 ? "text-sage-700" : "text-blush-500"}>
              {p.balance >= 0
                ? `שילם/ה ₪${p.balance.toLocaleString()} יותר מהחצי שלו/ה`
                : `עוד צריך/ה לשלם ₪${Math.abs(p.balance).toLocaleString()} כדי להגיע לחצי`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
