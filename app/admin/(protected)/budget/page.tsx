import { listExpenses, listPayers, summarizeBudget } from "@/lib/budget";
import { AddExpenseForm } from "./AddExpenseForm";
import { BudgetSummary } from "./BudgetSummary";
import { ExpensesTable } from "./ExpensesTable";
import { PayerManager } from "./PayerManager";

export const instant = false;

export default async function BudgetPage() {
  const [payers, expenses] = await Promise.all([listPayers(), listExpenses()]);
  const summary = summarizeBudget(expenses, payers);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">תקציב</h1>
        <p className="text-ink-muted">כמה כל אחד שילם ועל מה — מתחלק חצי-חצי בין שני הצדדים.</p>
      </div>

      <BudgetSummary summary={summary} />

      <AddExpenseForm payers={payers} />

      <ExpensesTable
        expenses={expenses.map((e) => ({
          id: e.id,
          description: e.description,
          amount: e.amount,
          payerId: e.payerId,
          payerName: e.payer.name,
          notes: e.notes,
          receipts: e.receipts.map((r) => ({ id: r.id, data: r.data })),
          createdAt: e.createdAt.toISOString(),
        }))}
        payers={payers}
      />

      <PayerManager payers={payers} />
    </div>
  );
}
