import test from "node:test";
import assert from "node:assert/strict";
import { addExpense, createExpense, deleteExpense, filterExpenses, summarizeExpenses } from "./expenses.js";

const makeExpense = (id, title, amount, category, date) => createExpense({ title, amount, category, date }, id);

test("createExpense trims the title and stores a rounded positive amount", () => {
  assert.deepEqual(createExpense({ title: "  Coffee  ", amount: "125.456", category: "Food & dining", date: "2026-12-10" }, "e1"), {
    id: "e1", title: "Coffee", amount: 125.46, category: "Food & dining", date: "2026-12-10",
  });
});

test("createExpense rejects blank names, nonpositive amounts, categories, and invalid dates", () => {
  const base = { title: "Groceries", amount: "50", category: "Food & dining", date: "2026-12-10" };
  for (const input of [
    { ...base, title: "   " },
    { ...base, amount: "0" },
    { ...base, amount: "Infinity" },
    { ...base, category: "Imaginary" },
    { ...base, date: "2026-02-30" },
  ]) assert.throws(() => createExpense(input, "e1"), TypeError);
});

test("addExpense prepends a new expense and rejects duplicate IDs", () => {
  const first = makeExpense("e1", "Coffee", 80, "Food & dining", "2026-12-10");
  const second = makeExpense("e2", "Metro", 45, "Transport", "2026-12-11");
  assert.deepEqual(addExpense([first], second), [second, first]);
  assert.throws(() => addExpense([first], first), /unique/);
});

test("deleteExpense removes only the selected expense", () => {
  const expenses = [
    makeExpense("e1", "Coffee", 80, "Food & dining", "2026-12-10"),
    makeExpense("e2", "Metro", 45, "Transport", "2026-12-11"),
  ];
  assert.deepEqual(deleteExpense(expenses, "e1"), [expenses[1]]);
  assert.equal(deleteExpense(expenses, "missing").length, 2);
});

test("filterExpenses filters by category and orders newest dates first", () => {
  const expenses = [
    makeExpense("e1", "Lunch", 250, "Food & dining", "2026-12-02"),
    makeExpense("e2", "Bus", 35, "Transport", "2026-12-11"),
    makeExpense("e3", "Coffee", 90, "Food & dining", "2026-12-08"),
  ];
  assert.deepEqual(filterExpenses(expenses, "Food & dining").map(({ id }) => id), ["e3", "e1"]);
  assert.deepEqual(filterExpenses(expenses).map(({ id }) => id), ["e2", "e3", "e1"]);
});

test("summarizeExpenses computes all-time and current-month totals and top category", () => {
  const expenses = [
    makeExpense("e1", "Lunch", 250, "Food & dining", "2026-12-02"),
    makeExpense("e2", "Bus", 35, "Transport", "2026-12-11"),
    makeExpense("e3", "Coffee", 90, "Food & dining", "2026-11-28"),
  ];
  assert.deepEqual(summarizeExpenses(expenses, new Date(2026, 11, 11)), {
    total: 375,
    monthTotal: 285,
    count: 3,
    monthCount: 2,
    byCategory: [
      { category: "Food & dining", amount: 340 },
      { category: "Transport", amount: 35 },
    ],
    topCategory: "Food & dining",
  });
});

test("summarizeExpenses reports an empty summary without throwing", () => {
  assert.deepEqual(summarizeExpenses([], new Date(2026, 11, 11)), {
    total: 0, monthTotal: 0, count: 0, monthCount: 0, byCategory: [], topCategory: null,
  });
});
