export const INCOME_CATEGORIES = [
  "Product Sales",
  "Consulting",
  "Subscriptions",
  "Grants & Funding",
  "Other"
];

export const EXPENSE_CATEGORIES = [
  "Payroll",
  "Rent & Utilities",
  "Inventory",
  "Marketing",
  "Software & Tools",
  "Taxes & Fees",
  "Travel & Logistics",
  "Other"
];

export const PAYMENT_METHODS = ["Bank Transfer", "UPI", "Card", "Cash"];

export function formatCurrency(amount, currency = "INR") {
  const num = Number(amount) || 0;
  const locale = currency === "USD" ? "en-US" : "en-IN";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(num);
}

export function formatCompactCurrency(amount, currency = "INR") {
  const num = Number(amount) || 0;
  const symbol = currency === "USD" ? "$" : "₹";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (currency === "INR") {
    if (abs >= 10000000) return `${sign}${symbol}${(abs / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `${sign}${symbol}${(abs / 100000).toFixed(2)}L`;
    if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
    return `${sign}${symbol}${abs.toFixed(0)}`;
  }

  if (abs >= 1000000) return `${sign}${symbol}${(abs / 1000000).toFixed(2)}M`;
  if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || "";
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export function formatDateShort(dateInput) {
  if (!dateInput) return "";
  return new Date(dateInput).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}
