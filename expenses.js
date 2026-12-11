export const CATEGORIES = Object.freeze([
  { name: "Food & dining", icon: "☕", color: "#dc9b67", tint: "#fbf0e7" },
  { name: "Transport", icon: "↗", color: "#6c9b9b", tint: "#eaf3f2" },
  { name: "Shopping", icon: "◇", color: "#a383b5", tint: "#f2edf6" },
  { name: "Bills & utilities", icon: "⌂", color: "#c17e76", tint: "#f8eeec" },
  { name: "Health", icon: "✚", color: "#709879", tint: "#edf4ee" },
  { name: "Entertainment", icon: "♫", color: "#7d8eb4", tint: "#eef0f7" },
  { name: "Other", icon: "✦", color: "#a3a28a", tint: "#f3f3ec" },
]);

export function isValidDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function createExpense(input, id) {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) throw new TypeError("Enter a description for this expense.");
  if (title.length > 80) throw new TypeError("Description must be 80 characters or fewer.");

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new TypeError("Enter an amount greater than zero.");
  if (amount > 999_999_999) throw new TypeError("Amount is too large.");
  if (!CATEGORIES.some(({ name }) => name === input.category)) throw new TypeError("Choose a valid category.");
  if (!isValidDateOnly(input.date)) throw new TypeError("Choose a valid date.");
  if (typeof id !== "string" || id.length === 0) throw new TypeError("An expense ID is required.");

  return { id, title, amount: Math.round((amount + Number.EPSILON) * 100) / 100, category: input.category, date: input.date };
}

export function addExpense(expenses, expense) {
  if (expenses.some((item) => item.id === expense.id)) throw new TypeError("Expense IDs must be unique.");
  return [expense, ...expenses];
}

export function deleteExpense(expenses, id) {
  return expenses.filter((expense) => expense.id !== id);
}

export function filterExpenses(expenses, category = "all") {
  const filtered = category === "all" ? [...expenses] : expenses.filter((expense) => expense.category === category);
  return filtered.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function summarizeExpenses(expenses, now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const monthKey = `${year}-${month}`;
  const categoryTotals = new Map();
  let total = 0;
  let monthTotal = 0;
  let monthCount = 0;

  for (const expense of expenses) {
    total += expense.amount;
    if (expense.date.startsWith(monthKey)) {
      monthTotal += expense.amount;
      monthCount += 1;
    }
    categoryTotals.set(expense.category, (categoryTotals.get(expense.category) ?? 0) + expense.amount);
  }

  const byCategory = [...categoryTotals.entries()]
    .map(([category, amount]) => ({ category, amount: Math.round((amount + Number.EPSILON) * 100) / 100 }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));

  return {
    total: Math.round((total + Number.EPSILON) * 100) / 100,
    monthTotal: Math.round((monthTotal + Number.EPSILON) * 100) / 100,
    count: expenses.length,
    monthCount,
    byCategory,
    topCategory: byCategory[0]?.category ?? null,
  };
}
