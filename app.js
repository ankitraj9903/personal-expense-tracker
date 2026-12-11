import { CATEGORIES, addExpense, createExpense, deleteExpense, filterExpenses, isValidDateOnly, summarizeExpenses } from "./expenses.js";

const STORAGE_KEY = "daybook.expenses.v1";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const $ = (selector) => document.querySelector(selector);
const list = $("#expense-list");
const emptyState = $("#empty-state");
const categoryFilter = $("#category-filter");
const dialog = $("#expense-dialog");
const form = $("#expense-form");
const toast = $("#toast");
let expenses = loadExpenses();
let toastTimer;

function loadExpenses() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((item) => item && typeof item.id === "string" && typeof item.title === "string" &&
      Number.isFinite(item.amount) && item.amount > 0 && CATEGORIES.some(({ name }) => item.category === name) &&
      typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date));
  } catch {
    return [];
  }
}

function saveExpenses() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    showToast("Could not save to this browser");
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function localDateValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function categoryFor(name) {
  return CATEGORIES.find((category) => category.name === name) ?? CATEGORIES.at(-1);
}

function render() {
  const summary = summarizeExpenses(expenses);
  $("#total-spent").textContent = currency.format(summary.total);
  $("#month-spent").textContent = currency.format(summary.monthTotal);
  $("#expense-count").textContent = `${summary.count} ${summary.count === 1 ? "expense" : "expenses"}`;
  $("#nav-count").textContent = summary.count > 99 ? "99+" : String(summary.count);
  $("#month-name").textContent = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date());
  $("#top-category").textContent = summary.topCategory ?? "—";
  $("#top-category-note").textContent = summary.topCategory ? `${currency.format(summary.byCategory[0].amount)} spent` : "Add an expense to get started";

  $("#category-breakdown").innerHTML = summary.byCategory.map(({ category, amount }) => {
    const details = categoryFor(category);
    const share = summary.total > 0 ? Math.max((amount / summary.total) * 100, 2) : 0;
    return `<div class="category-row">
      <div class="category-row-top"><span class="category-name"><i class="category-dot" style="background:${details.color}"></i>${escapeHTML(category)}</span><span class="category-total">${currency.format(amount)}</span></div>
      <div class="category-track"><div class="category-fill" style="width:${share}%;background:${details.color}"></div></div>
    </div>`;
  }).join("");
  $("#category-empty").classList.toggle("hidden", summary.byCategory.length > 0);

  const selected = categoryFilter.value;
  const filtered = filterExpenses(expenses, selected);
  list.innerHTML = filtered.map((expense) => {
    const category = categoryFor(expense.category);
    const displayDate = dateFormatter.format(new Date(`${expense.date}T00:00:00`));
    return `<div class="expense-row">
      <div class="expense-icon" style="background:${category.tint};color:${category.color}" aria-hidden="true">${category.icon}</div>
      <div class="expense-copy"><span class="expense-title">${escapeHTML(expense.title)}</span><span class="expense-meta">${escapeHTML(expense.category)} <span aria-hidden="true">·</span> ${displayDate}</span></div>
      <span class="expense-amount">−${currency.format(expense.amount)}</span>
      <button class="delete-button" type="button" data-delete="${escapeHTML(expense.id)}" aria-label="Delete ${escapeHTML(expense.title)}" title="Delete expense">×</button>
    </div>`;
  }).join("");

  emptyState.classList.toggle("visible", filtered.length === 0);
  list.hidden = filtered.length === 0;
  $("#list-footer").textContent = filtered.length > 5 ? `Showing ${filtered.length} expenses` : "";
  if (selected !== "all" && !CATEGORIES.some(({ name }) => name === selected)) categoryFilter.value = "all";
}

function populateCategories() {
  const options = CATEGORIES.map(({ name }) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join("");
  $("#expense-category").innerHTML = options;
  categoryFilter.insertAdjacentHTML("beforeend", options);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function openForm() {
  form.reset();
  $("#expense-date").value = localDateValue();
  document.querySelectorAll(".field-error").forEach((element) => { element.textContent = ""; });
  $("#form-error").textContent = "";
  dialog.showModal();
  $("#expense-title").focus();
}

function validateForm() {
  const fields = {
    title: $("#expense-title").value,
    amount: $("#expense-amount").value,
    date: $("#expense-date").value,
    category: $("#expense-category").value,
  };
  const messages = {};
  if (!fields.title.trim()) messages.title = "Add a short description.";
  if (fields.title.trim().length > 80) messages.title = "Description must be 80 characters or fewer.";
  if (!Number.isFinite(Number(fields.amount)) || Number(fields.amount) <= 0) messages.amount = "Enter an amount greater than zero.";
  if (Number(fields.amount) > 999_999_999) messages.amount = "Amount is too large.";
  if (!isValidDateOnly(fields.date)) messages.date = "Choose a valid date.";
  if (!CATEGORIES.some(({ name }) => name === fields.category)) messages.category = "Choose a category.";
  for (const field of ["title", "amount", "date", "category"]) $(`#${field}-error`).textContent = messages[field] ?? "";
  return Object.keys(messages).length === 0;
}

$("#open-expense-form").addEventListener("click", openForm);
$("#empty-add-expense").addEventListener("click", openForm);
document.querySelectorAll(".close-dialog").forEach((button) => button.addEventListener("click", () => dialog.close()));
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
categoryFilter.addEventListener("change", render);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  $("#form-error").textContent = "";
  if (!validateForm()) return;
  const fields = {
    title: $("#expense-title").value,
    amount: $("#expense-amount").value,
    date: $("#expense-date").value,
    category: $("#expense-category").value,
  };
  try {
    const expense = createExpense(fields, crypto.randomUUID());
    expenses = addExpense(expenses, expense);
    saveExpenses();
    categoryFilter.value = "all";
    render();
    dialog.close();
    showToast("Expense added");
  } catch (error) {
    $("#form-error").textContent = error.message;
  }
});
list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  const expense = expenses.find((item) => item.id === button.dataset.delete);
  expenses = deleteExpense(expenses, button.dataset.delete);
  saveExpenses();
  render();
  if (expense) showToast("Expense deleted");
});

populateCategories();
const currentDate = new Date();
$("#today-label").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(currentDate);
$("#welcome-date").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(currentDate).toUpperCase();
render();
