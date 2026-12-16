// VEYRA — finance dashboard. Built with vanilla JavaScript only.
const STORAGE_KEY = "veyra_transactions_v1";
const THEME_KEY = "veyra_theme_v1";
const $ = id => document.getElementById(id);

const form = $("entryForm");
const entriesBody = $("entriesBody");
const titleInput = $("title");
const amountInput = $("amount");
const typeInput = $("type");
const categoryInput = $("category");
const dateInput = $("date");

let entries = loadEntries();
let editingId = null;
let toastTimer;

const palette = ["#9c8cff", "#63dfbd", "#ff9a82", "#e9c27a", "#79b8f2", "#d98ce8", "#8ed1d4", "#ff8db0", "#a7b3ca"];

function loadEntries() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data.filter(item => item && item.id && item.title && Number(item.amount) > 0) : [];
  } catch { return []; }
}
function saveEntries() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }
  catch { showToast("Storage is full. Please remove some entries."); }
}
function makeId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
function money(value, compact = false) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency", currency: "PKR",
    notation: compact && Math.abs(value) >= 100000 ? "compact" : "standard",
    maximumFractionDigits: compact ? 0 : 2
  }).format(value);
}
function safe(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  })[char]);
}
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}
function totals() {
  return entries.reduce((result, item) => {
    result[item.type] += Number(item.amount);
    return result;
  }, { income: 0, expense: 0 });
}
function renderSummary() {
  const total = totals();
  $("totalIncome").textContent = money(total.income);
  $("totalExpense").textContent = money(total.expense);
  $("currentBalance").textContent = money(total.income - total.expense);
}
function visibleEntries() {
  const category = $("categoryFilter").value;
  const type = $("typeFilter").value;
  const query = $("searchInput").value.trim().toLowerCase();
  return entries.filter(item => {
    const matchesCategory = category === "all" || item.category === category;
    const matchesType = type === "all" || item.type === type;
    const matchesQuery = `${item.title} ${item.category} ${item.type} ${item.date}`.toLowerCase().includes(query);
    return matchesCategory && matchesType && matchesQuery;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
function renderEntries() {
  const list = visibleEntries();
  $("entryCount").textContent = list.length;
  $("showingCount").textContent = list.length;
  $("emptyState").classList.toggle("hidden", list.length !== 0);
  entriesBody.innerHTML = list.map((item, index) => `
    <tr style="animation-delay:${Math.min(index * 25, 180)}ms">
      <td><div class="transaction-name">${safe(item.title)}</div><div class="transaction-sub">${item.type === "income" ? "Money received" : "Money spent"}</div></td>
      <td><span class="category-chip">${safe(item.category)}</span></td>
      <td>${safe(formatDate(item.date))}</td>
      <td><span class="type-label ${item.type}">${item.type === "income" ? "↗ INCOME" : "↘ EXPENSE"}</span></td>
      <td class="amount-cell ${item.type} right">${item.type === "income" ? "+" : "−"}${money(Number(item.amount))}</td>
      <td class="row-actions"><button data-action="edit" data-id="${safe(item.id)}" aria-label="Edit ${safe(item.title)}" title="Edit">✎</button><button class="delete" data-action="delete" data-id="${safe(item.id)}" aria-label="Delete ${safe(item.title)}" title="Delete">×</button></td>
    </tr>`).join("");
}
function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en", { day:"2-digit", month:"short", year:"numeric" }).format(date);
}
function renderChart() {
  const groups = {};
  entries.filter(item => item.type === "expense").forEach(item => {
    groups[item.category] = (groups[item.category] || 0) + Number(item.amount);
  });
  const data = Object.entries(groups).sort((a,b) => b[1] - a[1]);
  const total = data.reduce((sum, item) => sum + item[1], 0);
  $("donutTotal").textContent = money(total, true);
  const donut = $("donut");
  if (!data.length || total === 0) {
    donut.style.background = "conic-gradient(var(--surface2) 0deg 360deg)";
    $("chartLegend").innerHTML = '<div class="legend-item">No expense data yet</div>';
    $("insightText").textContent = "Your spending insights will appear here once you add expenses.";
    return;
  }
  let current = 0;
  const segments = data.map(([category, amount], index) => {
    const start = current;
    current += amount / total * 360;
    return `${palette[index % palette.length]} ${start}deg ${current}deg`;
  });
  donut.style.background = `conic-gradient(${segments.join(",")})`;
  $("chartLegend").innerHTML = data.slice(0, 5).map(([category, amount], index) => `
    <div class="legend-item"><i class="legend-dot" style="background:${palette[index % palette.length]}"></i><span>${safe(category)}</span><strong class="legend-amount">${Math.round(amount / total * 100)}%</strong></div>`).join("");
  const [topCategory, topAmount] = data[0];
  $("insightText").textContent = `${topCategory} is your biggest spending category at ${money(topAmount)} (${Math.round(topAmount / total * 100)}% of expenses).`;
}
function render() { renderSummary(); renderEntries(); renderChart(); }

function resetForm() {
  form.reset();
  dateInput.value = new Date().toISOString().slice(0,10);
  editingId = null;
  $("formHeading").textContent = "Add a transaction";
  $("submitButton").innerHTML = "<span>＋</span> Add transaction";
  $("cancelEdit").classList.add("hidden");
  $("formMessage").textContent = "";
}
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const amount = Number(amountInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    $("formMessage").textContent = "Enter an amount greater than zero.";
    return;
  }
  const entry = {
    id: editingId || makeId(),
    title: titleInput.value.trim(),
    amount,
    type: typeInput.value,
    category: categoryInput.value,
    date: dateInput.value
  };
  if (!entry.title) return;
  if (editingId) {
    entries = entries.map(item => item.id === editingId ? entry : item);
    showToast("Transaction updated successfully.");
  } else {
    entries.push(entry);
    showToast("Transaction added successfully.");
  }
  saveEntries();
  render();
  resetForm();
});
entriesBody.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const item = entries.find(entry => entry.id === button.dataset.id);
  if (!item) return;
  if (button.dataset.action === "delete") {
    if (!confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    entries = entries.filter(entry => entry.id !== item.id);
    if (editingId === item.id) resetForm();
    saveEntries(); render(); showToast("Transaction deleted.");
  }
  if (button.dataset.action === "edit") {
    editingId = item.id;
    titleInput.value = item.title;
    amountInput.value = item.amount;
    typeInput.value = item.type;
    categoryInput.value = item.category;
    dateInput.value = item.date;
    $("formHeading").textContent = "Edit transaction";
    $("submitButton").innerHTML = "<span>✓</span> Save changes";
    $("cancelEdit").classList.remove("hidden");
    $("formMessage").textContent = "Make your changes and save when ready.";
    document.querySelector(".add-panel").scrollIntoView({ behavior:"smooth", block:"center" });
  }
});
$("cancelEdit").addEventListener("click", resetForm);
[$("categoryFilter"), $("typeFilter")].forEach(control => control.addEventListener("change", renderEntries));
$("searchInput").addEventListener("input", renderEntries);

function applyTheme(theme) {
  document.body.classList.toggle("light", theme === "light");
  $("themeIcon").textContent = theme === "light" ? "☀" : "☾";
}
$("themeToggle").addEventListener("click", () => {
  const next = document.body.classList.contains("light") ? "dark" : "light";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});
$("exportButton").addEventListener("click", () => {
  if (!entries.length) { showToast("Add a transaction before exporting."); return; }
  const rows = [["Title","Amount (PKR)","Type","Category","Date"], ...entries.map(item => [item.title,item.amount,item.type,item.category,item.date])];
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "veyra-transactions.csv"; link.click();
  URL.revokeObjectURL(url);
  showToast("Your CSV export is ready.");
});
$("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => {
  document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
  link.classList.add("active");
  $("sidebar").classList.remove("open");
}));
$("todayLabel").textContent = new Intl.DateTimeFormat("en", {weekday:"long", day:"numeric", month:"long", year:"numeric"}).format(new Date());
dateInput.value = new Date().toISOString().slice(0,10);
applyTheme(localStorage.getItem(THEME_KEY) || "dark");
render();
