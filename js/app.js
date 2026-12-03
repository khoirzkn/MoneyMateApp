(function () {
  "use strict";

  const Store = window.MoneyMateStorage;
  const loaded = Store.load();
  let data = loaded.data;
  data.preferences.currency = data.preferences.currency || "IDR";
  data.preferences.language = data.preferences.language || "id";
  let currentPage = "dashboard";
  let analysisChart;
  let categoryChart;
  let noticeTimer;
  let submitting = false;

  let money;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const today = localDate(new Date());
  const thisMonth = today.slice(0, 7);
  const transferCategory = "Antar akun";
  const interfaceText = {
    id: {
      home: "Beranda", charts: "Grafik", reports: "Laporan", profile: "Profil",
      add: "Tambah transaksi", more: "Fitur lainnya", allTransactions: "Semua transaksi",
      budgets: "Anggaran", goals: "Target tabungan", expenses: "Pengeluaran",
      income: "Pemasukan", balance: "Saldo", transactions: "Transaksi",
      viewAll: "Lihat semua", newTransaction: "Transaksi baru",
      expenseType: "Pengeluaran", incomeType: "Pemasukan", transfer: "Transfer",
      amount: "Jumlah transaksi", description: "Deskripsi", date: "Tanggal",
      save: "Simpan transaksi", record: "＋ Catat transaksi"
    },
    en: {
      home: "Home", charts: "Charts", reports: "Reports", profile: "Profile",
      add: "Add transaction", more: "More features", allTransactions: "All transactions",
      budgets: "Budgets", goals: "Savings goals", expenses: "Expenses",
      income: "Income", balance: "Balance", transactions: "Transactions",
      viewAll: "View all", newTransaction: "New transaction",
      expenseType: "Expense", incomeType: "Income", transfer: "Transfer",
      amount: "Amount", description: "Description", date: "Date",
      save: "Save transaction", record: "＋ Record transaction"
    }
  };

  function locale() {
    return data.preferences.language === "en" ? "en-US" : "id-ID";
  }

  function refreshFormatters() {
    money = new Intl.NumberFormat(locale(), {
      style: "currency",
      currency: data.preferences.currency || "IDR",
      maximumFractionDigits: 0
    });
  }

  function localDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function monthName(month) {
    if (!/^\d{4}-\d{2}$/.test(month || "")) return "Periode tidak diketahui";
    const [year, monthNumber] = month.split("-").map(Number);
    return new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" })
      .format(new Date(year, monthNumber - 1, 1));
  }

  function showNotice(message, isError = false) {
    const notice = $("#notice");
    notice.textContent = message;
    notice.classList.toggle("error", isError);
    notice.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 5500);
  }

  function saved(nextData, successMessage) {
    try {
      Store.save(nextData);
      data = nextData;
      render();
      if (successMessage) showNotice(successMessage);
      return true;
    } catch (error) {
      console.error("Perubahan MoneyMate tidak dapat disimpan:", error);
      showNotice("Perubahan belum disimpan. Periksa ruang penyimpanan browser.", true);
      return false;
    }
  }

  function cloneData() {
    return JSON.parse(JSON.stringify(data));
  }

  function optionsForType(type) {
    if (type === "transfer") {
      const usedTransfers = data.transactions
        .filter((transaction) => transaction.type === "transfer")
        .map((transaction) => transaction.category);
      return [...new Set([transferCategory, ...usedTransfers])];
    }
    const configured = data.categories[type] || [];
    const used = data.transactions
      .filter((transaction) => transaction.type === type)
      .map((transaction) => transaction.category);
    return [...new Set([...configured, ...used])].sort((a, b) => a.localeCompare(b, "id"));
  }

  function setOptions(select, values, firstOption) {
    select.replaceChildren();
    if (firstOption) {
      const option = document.createElement("option");
      option.value = firstOption.value;
      option.textContent = firstOption.label;
      select.append(option);
    }
    for (const value of values) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
  }

  function updateDescriptionPlaceholder() {
    const type = $("#transaction-type").value || "expense";
    const category = $("#transaction-category").value.trim().toLocaleLowerCase("id");
    const examples = {
      expense: {
        makanan: ["Makan siang di kantin", "Lunch at the cafeteria"],
        "makanan dan minuman": ["Makan siang di kantin", "Lunch at the cafeteria"],
        food: ["Makan siang di kantin", "Lunch at the cafeteria"],
        transportasi: ["Ongkos transportasi ke kantor", "Commute to work"],
        transportation: ["Ongkos transportasi ke kantor", "Commute to work"],
        belanja: ["Belanja kebutuhan mingguan", "Weekly grocery shopping"],
        "belanja pribadi": ["Beli kebutuhan pribadi", "Personal shopping"],
        shopping: ["Belanja kebutuhan mingguan", "Weekly grocery shopping"],
        hiburan: ["Tiket nonton film", "Movie tickets"],
        entertainment: ["Tiket nonton film", "Movie tickets"],
        pendidikan: ["Beli buku pelajaran", "Textbook purchase"],
        "kebutuhan kuliah": ["Beli perlengkapan kuliah", "College supplies"],
        education: ["Beli buku pelajaran", "Textbook purchase"],
        kesehatan: ["Obat dan vitamin", "Medicine and vitamins"],
        health: ["Obat dan vitamin", "Medicine and vitamins"],
        pakaian: ["Beli pakaian", "Clothing purchase"],
        clothing: ["Beli pakaian", "Clothing purchase"],
        "tempat tinggal": ["Bayar listrik bulanan", "Monthly electricity bill"],
        housing: ["Bayar listrik bulanan", "Monthly electricity bill"],
        elektronik: ["Beli aksesori ponsel", "Phone accessory purchase"],
        "internet dan pulsa": ["Isi pulsa bulanan", "Monthly mobile top-up"],
        electronics: ["Beli aksesori ponsel", "Phone accessory purchase"],
        perjalanan: ["Tiket perjalanan akhir pekan", "Weekend travel ticket"],
        travel: ["Tiket perjalanan akhir pekan", "Weekend travel ticket"],
        sosial: ["Patungan hadiah teman", "Contribute to a friend's gift"],
        social: ["Patungan hadiah teman", "Contribute to a friend's gift"],
        lainnya: ["Keperluan pribadi", "Personal expense"],
        others: ["Keperluan pribadi", "Personal expense"]
      },
      income: {
        "uang saku": ["Uang saku bulanan", "Monthly allowance"],
        allowance: ["Uang saku bulanan", "Monthly allowance"],
        gaji: ["Gaji bulanan", "Monthly salary"],
        "gaji atau part-time": ["Gaji dari kerja paruh waktu", "Part-time job salary"],
        salary: ["Gaji bulanan", "Monthly salary"],
        freelance: ["Pembayaran proyek desain", "Design project payment"],
        usaha: ["Hasil penjualan hari ini", "Today's sales income"],
        business: ["Hasil penjualan hari ini", "Today's sales income"],
        investasi: ["Dividen investasi", "Investment dividend"],
        investment: ["Dividen investasi", "Investment dividend"],
        beasiswa: ["Dana beasiswa semester ini", "This semester's scholarship"],
        hadiah: ["Hadiah ulang tahun", "Birthday gift"],
        gift: ["Hadiah ulang tahun", "Birthday gift"],
        lainnya: ["Pemasukan lainnya", "Other income"],
        others: ["Pemasukan lainnya", "Other income"]
      },
      transfer: {
        "antar akun": ["Pindah saldo ke tabungan", "Move money to savings"],
        "other accounts": ["Pindah saldo ke tabungan", "Move money to savings"]
      }
    };
    const fallback = type === "income"
      ? ["Uang saku atau gaji", "Allowance or salary"]
      : type === "transfer"
        ? ["Pindah saldo antar akun", "Move money between accounts"]
        : ["Keperluan pribadi", "Personal expense"];
    const example = (examples[type] || {})[category] || fallback;
    const prefix = data.preferences.language === "en" ? "Example: " : "Contoh: ";
    $("#transaction-description").placeholder = `${prefix}${example[data.preferences.language === "en" ? 1 : 0]}`;
  }

  function populateCategories() {
    const transactionType = $("#transaction-type").value || "expense";
    const transactionCategory = $("#transaction-category");
    const previousTransactionCategory = transactionCategory.value;
    const categories = optionsForType(transactionType);
    setOptions(transactionCategory, categories);
    if (categories.includes(previousTransactionCategory)) {
      transactionCategory.value = previousTransactionCategory;
    }
    renderCategoryOptions(categories);
    updateDescriptionPlaceholder();
    $$(".type-choice").forEach((button) => {
      const active = button.dataset.transactionType === transactionType;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $("#transfer-note").hidden = transactionType !== "transfer";

    const expenseCategories = optionsForType("expense");
    setOptions($("#budget-category"), expenseCategories, { value: "__total__", label: "Anggaran total bulanan" });
    const filterCategory = $("#filter-category");
    const previousFilter = filterCategory.value;
    setOptions(filterCategory, [...new Set(data.transactions.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "id")), { value: "", label: "Semua kategori" });
    filterCategory.value = previousFilter;
  }

  function categoryIcon(category) {
    const value = category.toLocaleLowerCase("id");
    let paths = '<path d="M12 3v18M5 8h14M5 16h14"/><circle cx="12" cy="12" r="9"/>';
    if (/libur|vacation|travel|perjalanan/.test(value)) {
      paths = '<path d="m3 13 7-2 4-7c.5-.9 1.8-1 2.4-.2l.7 1-2.8 6.4 5.2-1.5 2-2 1.5.5-1.2 3.2-7.5 3.3-2.5 4-1.2.3.8-5.3-5.3-.9z"/>';
    } else if (/belanja|shopping|grocery/.test(value)) {
      paths = '<path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 9H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/>';
    } else if (/makan|food|minum/.test(value)) {
      paths = '<path d="M6 3v7m-3-7v4a3 3 0 0 0 6 0V3m-3 7v11m9-18v18m0-18c3 2 4 5 4 8h-4"/>';
    } else if (/transport|kendaraan|commute/.test(value)) {
      paths = '<path d="M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11M5 12h14M7 17v3m10-3v3M8 8h.01M16 8h.01"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>';
    } else if (/hiburan|entertainment|film|game/.test(value)) {
      paths = '<path d="M4 5h16v14H4zM4 9h16M8 5v4m4-4v4m4-4v4m-8 5h.01M12 14h.01M16 14h.01"/>';
    } else if (/kuliah|education|pendidikan|beasiswa|buku/.test(value)) {
      paths = '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8"/>';
    } else if (/kesehatan|health|obat/.test(value)) {
      paths = '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>';
    } else if (/pakaian|clothing|baju/.test(value)) {
      paths = '<path d="m8 4 4 2 4-2 5 3-2 4-3-1v10H8V10l-3 1-2-4zM8 4c0 2 1.7 4 4 4s4-2 4-4"/>';
    } else if (/rumah|tinggal|housing|listrik/.test(value)) {
      paths = '<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>';
    } else if (/internet|pulsa|electronics|elektronik|ponsel/.test(value)) {
      paths = '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4m-3 13h2"/>';
    } else if (/sosial|social|teman|donasi/.test(value)) {
      paths = '<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20m7-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7-7.5a4 4 0 0 1 0 7.8m2 3.7a4 4 0 0 1 3 3.9V20"/>';
    } else if (/gaji|salary|uang saku|allowance|freelance|usaha|business|bisnis|kerja/.test(value)) {
      paths = '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18m-11 0v2h4v-2"/>';
    } else if (/investasi|investment|dividen/.test(value)) {
      paths = '<path d="M4 19V5m0 14h17M7 15l4-4 3 2 6-7m-4 0h4v4"/>';
    } else if (/hadiah|gift/.test(value)) {
      paths = '<path d="M3 10h18v11H3zM2 7h20v4H2zm10 0v14m0-14H8a2 2 0 1 1 2-2c0 1.2 2 2 2 2zm0 0h4a2 2 0 1 0-2-2c0 1.2-2 2-2 2z"/>';
    } else if (/transfer|akun|tabungan/.test(value)) {
      paths = '<path d="M4 8h15l-3-3m4 11H5l3 3"/>';
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  }

  function renderCategoryOptions(categories) {
    const target = $("#category-options");
    target.replaceChildren();
    const selected = $("#transaction-category").value;
    for (const category of categories) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-option";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", String(category === selected));
      const icon = document.createElement("span");
      icon.className = "category-option-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = categoryIcon(category);
      const label = document.createElement("span");
      label.className = "category-option-label";
      label.textContent = category;
      button.append(icon, label);
      target.append(button);
    }
  }

  function transactionTypeLabel(type) {
    const text = interfaceText[data.preferences.language] || interfaceText.id;
    return type === "income" ? text.income : type === "expense" ? text.expenses : text.transfer;
  }

  function transactionsInMonth(month) {
    return data.transactions.filter((item) => item.date.slice(0, 7) === month);
  }

  function sumType(transactions, type) {
    return transactions.filter((item) => item.type === type).reduce((total, item) => total + item.amount, 0);
  }

  function setText(selector, value) {
    $(selector).textContent = value;
  }

  function renderSummary() {
    const month = $("#dashboard-month").value || thisMonth;
    const monthTransactions = transactionsInMonth(month);
    const income = sumType(monthTransactions, "income");
    const expenses = sumType(monthTransactions, "expense");
    const totalIncome = sumType(data.transactions, "income");
    const totalExpenses = sumType(data.transactions, "expense");
    setText("#total-balance", money.format(data.preferences.startingBalance + totalIncome - totalExpenses));
    setText("#total-income", money.format(income));
    setText("#total-expenses", money.format(expenses));
    setText("#income-period-caption", monthName(month));
    setText("#expense-period-caption", monthName(month));
    setText("#starting-balance-caption", `Saldo awal ${money.format(data.preferences.startingBalance)} + pemasukan − pengeluaran`);
  }

  function makeTransactionRow(transaction) {
    const item = document.createElement("article");
    item.className = "transaction-item";
    const typeLabel = transactionTypeLabel(transaction.type);
    const sign = transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : "↔";
    const icon = document.createElement("span");
    icon.className = `transaction-icon ${transaction.type}`;
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = categoryIcon(transaction.category);
    const info = document.createElement("div");
    info.className = "transaction-info";
    const description = document.createElement("p");
    description.className = "transaction-name";
    description.textContent = transaction.description;
    const date = document.createElement("p");
    date.className = "transaction-date";
    const time = transactionTime(transaction.createdAt, transaction.date);
    date.textContent = [transaction.category, typeLabel, time].filter(Boolean).join(" · ");
    const amount = document.createElement("span");
    amount.className = `transaction-amount ${transaction.type}`;
    amount.textContent = `${sign} ${money.format(transaction.amount)}`;
    info.append(description, date);
    item.append(icon, info, amount);
    return item;
  }

  function transactionTime(value, transactionDate) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime()) || localDate(date) !== transactionDate) return "";
    return new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit" }).format(date);
  }

  function formatDate(value) {
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return "Tanggal tidak diketahui";
    return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function sortedTransactions(list = data.transactions) {
    return [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  function renderRecent() {
    const target = $("#recent-transactions");
    target.replaceChildren();
    const month = $("#dashboard-month").value || thisMonth;
    const recent = sortedTransactions(transactionsInMonth(month));
    $("#recent-empty").hidden = recent.length > 0;
    let currentDate = "";
    for (const transaction of recent) {
      if (transaction.date !== currentDate) {
        currentDate = transaction.date;
        const heading = document.createElement("h3");
        heading.className = "transaction-day-heading";
        heading.textContent = formatDate(currentDate);
        target.append(heading);
      }
      target.append(makeTransactionRow(transaction));
    }
  }

  function renderProgress(container, label, spent, budget) {
    const percentage = budget > 0 ? spent / budget * 100 : 0;
    const visualPercentage = Math.min(100, Math.max(0, percentage));
    const status = percentage >= 100 ? "over" : percentage >= 80 ? "warning" : "";
    const row = document.createElement("div");
    row.className = "progress-row";
    const heading = document.createElement("div");
    heading.className = "progress-label";
    const category = document.createElement("strong");
    category.textContent = label;
    const amount = document.createElement("span");
    amount.textContent = `${money.format(spent)} / ${money.format(budget)} · ${Math.round(percentage)}%`;
    heading.append(category, amount);
    const track = document.createElement("div");
    track.className = "progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(Math.min(100, Math.round(percentage))));
    track.setAttribute("aria-label", `Anggaran ${label}`);
    const fill = document.createElement("div");
    fill.className = `progress-fill ${status}`;
    fill.style.width = `${visualPercentage}%`;
    track.append(fill);
    const note = document.createElement("p");
    note.className = "progress-note";
    note.textContent = percentage >= 100
      ? `Melebihi rencana sebesar ${money.format(spent - budget)}.`
      : percentage >= 80
        ? `Mendekati batas; sisa rencana ${money.format(budget - spent)}.`
        : `Sisa rencana ${money.format(budget - spent)}.`;
    row.append(heading, track, note);
    container.append(row);
  }

  function budgetSpending(month, category) {
    const expenses = transactionsInMonth(month).filter((item) => item.type === "expense");
    return category === "__total__"
      ? expenses.reduce((sum, item) => sum + item.amount, 0)
      : expenses.filter((item) => item.category === category).reduce((sum, item) => sum + item.amount, 0);
  }

  function insightsFor(month) {
    const insights = [];
    const monthly = transactionsInMonth(month);
    const income = sumType(monthly, "income");
    const expenses = sumType(monthly, "expense");
    const previous = previousMonth(month);
    const priorExpenses = transactionsInMonth(previous).filter((item) => item.type === "expense");

    if (monthly.length > 0 && income > expenses) {
      insights.push({ text: `Pada ${monthName(month)}, pemasukan tercatat ${money.format(income)} dan pengeluaran ${money.format(expenses)}; arus kas bersih ${money.format(income - expenses)}.`, kind: "positive" });
    }
    for (const budget of data.budgets.filter((item) => item.month === month)) {
      const spent = budgetSpending(month, budget.category);
      if (spent >= budget.amount) {
        insights.push({ text: `${budget.category === "__total__" ? "Anggaran total" : budget.category} mencapai ${Math.round(spent / budget.amount * 100)}% dari rencana (${money.format(spent)} dari ${money.format(budget.amount)}).`, kind: "warning" });
      }
    }
    const categories = new Set(priorExpenses.map((item) => item.category));
    for (const category of categories) {
      const prior = priorExpenses.filter((item) => item.category === category).reduce((sum, item) => sum + item.amount, 0);
      const current = monthly.filter((item) => item.type === "expense" && item.category === category).reduce((sum, item) => sum + item.amount, 0);
      if (prior > 0 && current > prior) {
        insights.push({ text: `Pengeluaran ${category} naik dari ${money.format(prior)} pada ${monthName(previous)} menjadi ${money.format(current)} pada ${monthName(month)}.`, kind: "warning" });
      }
    }
    for (const goal of data.goals.filter((item) => item.saved >= item.target)) {
      insights.push({ text: `Target "${goal.name}" telah mencapai ${money.format(goal.saved)} dari ${money.format(goal.target)}.`, kind: "positive" });
    }
    return insights.slice(0, 5);
  }

  function previousMonth(month) {
    const [year, monthNumber] = month.split("-").map(Number);
    return localDate(new Date(year, monthNumber - 2, 1)).slice(0, 7);
  }

  function renderInsights(targetSelector, month) {
    const target = $(targetSelector);
    target.replaceChildren();
    const insights = insightsFor(month);
    if (!insights.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Belum cukup catatan untuk membuat insight. Tambahkan transaksi atau anggaran untuk melihat ringkasan berbasis data.";
      target.append(empty);
      return;
    }
    const list = document.createElement("div");
    list.className = "insight-list";
    for (const insight of insights) {
      const item = document.createElement("div");
      item.className = `insight-item ${insight.kind}`;
      item.textContent = insight.text;
      list.append(item);
    }
    target.append(list);
  }

  function destroyChart(chart) {
    if (chart) chart.destroy();
  }

  function chartOrFallback(canvasId, fallbackId, chartRef, labels, datasets, type = "bar", emptyMessage = "Belum ada data yang cukup untuk grafik ini.") {
    const canvas = $(`#${canvasId}`);
    const fallback = $(`#${fallbackId}`);
    destroyChart(chartRef);
    canvas.hidden = true;
    fallback.hidden = false;
    const hasData = datasets.some((dataset) => dataset.data.some((value) => Number(value) > 0));
    if (!labels.length || !hasData || typeof window.Chart !== "function") {
      fallback.textContent = typeof window.Chart !== "function"
        ? `${emptyMessage} Grafik memerlukan koneksi internet untuk memuat Chart.js dari CDN. Transaksi dan fitur lainnya tetap dapat digunakan.`
        : emptyMessage;
      return null;
    }
    canvas.hidden = false;
    fallback.hidden = true;
    const isDark = document.body.classList.contains("theme-dark");
    const textColor = isDark ? "#c6d0dc" : "#738094";
    return new window.Chart(canvas, {
      type,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor, boxWidth: 10, font: { size: 10 } } } },
        scales: type === "doughnut" ? {} : {
          x: { ticks: { color: textColor, font: { size: 9 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor, font: { size: 9 }, callback: (value) => shortMoney(value) }, grid: { color: isDark ? "#344154" : "#edf0f4" } }
        }
      }
    });
  }

  function shortMoney(value) {
    if (value >= 1000000) return `Rp${(value / 1000000).toFixed(1)} jt`;
    if (value >= 1000) return `Rp${Math.round(value / 1000)} rb`;
    return `Rp${value}`;
  }

  function renderAnalytics() {
    const month = $("#analysis-month").value || thisMonth;
    const [year, monthNumber] = month.split("-").map(Number);
    const labels = [];
    const incomes = [];
    const expenses = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(year, monthNumber - 1 - offset, 1);
      const key = localDate(date).slice(0, 7);
      const items = transactionsInMonth(key);
      labels.push(new Intl.DateTimeFormat(locale(), { month: "short", year: "2-digit" }).format(date));
      incomes.push(sumType(items, "income"));
      expenses.push(sumType(items, "expense"));
    }
    analysisChart = chartOrFallback("analysis-chart", "analysis-fallback", analysisChart, labels, [
      { label: "Pemasukan", data: incomes, borderColor: "#315cbb", backgroundColor: "#315cbb20", tension: .3, fill: true },
      { label: "Pengeluaran", data: expenses, borderColor: "#e56f75", backgroundColor: "#e56f7520", tension: .3, fill: true }
    ], "line", "Belum ada transaksi pada periode ini.");

    const grouped = new Map();
    for (const transaction of transactionsInMonth(month).filter((item) => item.type === "expense")) {
      grouped.set(transaction.category, (grouped.get(transaction.category) || 0) + transaction.amount);
    }
    const categoryLabels = [...grouped.keys()];
    categoryChart = chartOrFallback("category-chart", "category-fallback", categoryChart, categoryLabels, [{
      label: "Pengeluaran",
      data: [...grouped.values()],
      backgroundColor: ["#315cbb", "#38a982", "#4d8dff", "#1b2a49", "#e56f75", "#5e9fb5", "#7b8b9e", "#8a72c2"]
    }], "doughnut", "Belum ada pengeluaran pada bulan ini.");

    renderComparison();
    renderAnalyticsBudget(month);
    renderInsights("#analysis-insights", month);
    renderLargestCategories(month);
  }

  function renderComparison() {
    const monthA = $("#compare-a").value || thisMonth;
    const monthB = $("#compare-b").value || previousMonth(thisMonth);
    const target = $("#comparison-results");
    target.replaceChildren();
    for (const month of [monthA, monthB]) {
      const items = transactionsInMonth(month);
      const income = sumType(items, "income");
      const expenses = sumType(items, "expense");
      const card = document.createElement("div");
      card.className = "comparison-card";
      const title = document.createElement("h3");
      title.textContent = monthName(month);
      card.append(title);
      for (const [label, amount] of [["Pemasukan", income], ["Pengeluaran", expenses], ["Arus kas bersih", income - expenses]]) {
        const line = document.createElement("p");
        const name = document.createElement("span");
        name.textContent = label;
        const value = document.createElement("strong");
        value.textContent = money.format(amount);
        line.append(name, value);
        card.append(line);
      }
      target.append(card);
    }
  }

  function renderAnalyticsBudget(month) {
    const target = $("#analytics-budget");
    target.replaceChildren();
    const budgets = data.budgets.filter((budget) => budget.month === month);
    if (!budgets.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Belum ada anggaran pada periode ini.";
      target.append(empty);
      return;
    }
    for (const budget of budgets) renderProgress(target, budget.category === "__total__" ? "Anggaran total" : budget.category, budgetSpending(month, budget.category), budget.amount);
  }

  function renderLargestCategories(month) {
    const target = $("#largest-categories");
    target.replaceChildren();
    const grouped = new Map();
    for (const transaction of transactionsInMonth(month).filter((item) => item.type === "expense")) {
      grouped.set(transaction.category, (grouped.get(transaction.category) || 0) + transaction.amount);
    }
    const largest = [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!largest.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Belum ada pengeluaran yang dicatat pada periode ini.";
      target.append(empty);
      return;
    }
    for (const [category, amount] of largest) {
      const row = document.createElement("div");
      row.className = "category-summary-row";
      const name = document.createElement("span");
      name.textContent = category;
      const value = document.createElement("strong");
      value.textContent = money.format(amount);
      row.append(name, value);
      target.append(row);
    }
  }

  function renderTransactionTable() {
    const search = $("#transaction-search").value.trim().toLocaleLowerCase("id");
    const type = $("#filter-type").value;
    const category = $("#filter-category").value;
    const from = $("#filter-from").value;
    const to = $("#filter-to").value;
    const filtered = sortedTransactions().filter((item) =>
      (!search || `${item.description} ${item.category}`.toLocaleLowerCase("id").includes(search)) &&
      (!type || item.type === type) &&
      (!category || item.category === category) &&
      (!from || item.date >= from) &&
      (!to || item.date <= to)
    );
    const tbody = $("#transaction-rows");
    tbody.replaceChildren();
    $("#transaction-result-count").textContent = `${filtered.length} dari ${data.transactions.length} transaksi`;
    $("#transactions-empty").hidden = filtered.length > 0;
    for (const item of filtered) {
      const row = document.createElement("tr");
      const values = [
        formatDate(item.date),
        item.description,
        item.category
      ];
      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      const typeCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `type-badge ${item.type}`;
      badge.textContent = item.type === "income" ? "↑ Pemasukan" : item.type === "expense" ? "↓ Pengeluaran" : "↔ Transfer";
      typeCell.append(badge);
      row.append(typeCell);
      const amount = document.createElement("td");
      amount.textContent = money.format(item.amount);
      row.append(amount);
      const actions = document.createElement("td");
      const actionWrap = document.createElement("div");
      actionWrap.className = "row-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.dataset.action = "edit";
      edit.dataset.id = item.id;
      edit.textContent = "Ubah";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-action";
      remove.dataset.action = "delete";
      remove.dataset.id = item.id;
      remove.textContent = "Hapus";
      actionWrap.append(edit, remove);
      actions.append(actionWrap);
      row.append(actions);
      tbody.append(row);
    }
  }

  function renderBudgets() {
    const month = $("#budget-month").value || thisMonth;
    const target = $("#budget-list");
    target.replaceChildren();
    const budgets = data.budgets.filter((item) => item.month === month);
    $("#budget-empty").hidden = budgets.length > 0;
    for (const budget of budgets) {
      const wrapper = document.createElement("div");
      const heading = document.createElement("div");
      heading.className = "section-heading";
      const label = document.createElement("h3");
      label.textContent = budget.category === "__total__" ? "Anggaran total bulanan" : budget.category;
      const actions = document.createElement("div");
      actions.className = "row-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.dataset.action = "edit-budget";
      edit.dataset.id = budget.id;
      edit.textContent = "Ubah";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-action";
      remove.dataset.action = "delete-budget";
      remove.dataset.id = budget.id;
      remove.textContent = "Hapus";
      actions.append(edit, remove);
      heading.append(label, actions);
      wrapper.append(heading);
      renderProgress(wrapper, budget.category === "__total__" ? "Total semua pengeluaran" : "Pemakaian kategori", budgetSpending(month, budget.category), budget.amount);
      target.append(wrapper);
    }
  }

  function renderGoals() {
    const target = $("#goal-list");
    target.replaceChildren();
    $("#goals-empty").hidden = data.goals.length > 0;
    for (const goal of data.goals) {
      const card = document.createElement("article");
      card.className = "goal-card";
      const title = document.createElement("h3");
      title.textContent = goal.name;
      const dueDate = document.createElement("p");
      dueDate.className = "goal-date";
      dueDate.textContent = goal.targetDate ? `Target: ${formatDate(goal.targetDate)}` : "Tanpa tanggal target";
      const values = document.createElement("div");
      values.className = "goal-values";
      const saved = document.createElement("strong");
      saved.textContent = `${money.format(goal.saved)} terkumpul`;
      const targetAmount = document.createElement("span");
      targetAmount.textContent = `dari ${money.format(goal.target)}`;
      values.append(saved, targetAmount);
      const track = document.createElement("div");
      track.className = "progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", String(Math.floor(goal.saved / goal.target * 100)));
      track.setAttribute("aria-label", `Progres ${goal.name}`);
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = `${Math.min(100, goal.saved / goal.target * 100)}%`;
      track.append(fill);
      const remaining = document.createElement("p");
      remaining.className = "progress-note";
      remaining.textContent = goal.saved >= goal.target ? "Target tercapai! Selamat! 🎉" : `Kurang ${money.format(goal.target - goal.saved)} · ${Math.floor(goal.saved / goal.target * 100)}%`;
      const actions = document.createElement("div");
      actions.className = "goal-actions";
      const adjust = document.createElement("button");
      adjust.type = "button";
      adjust.className = "secondary-button";
      adjust.dataset.action = "adjust-goal";
      adjust.dataset.id = goal.id;
      adjust.textContent = "Sesuaikan tabungan";
      actions.append(adjust);
      if (goal.saved < goal.target) {
        const contribute = document.createElement("button");
        contribute.type = "button";
        contribute.className = "secondary-button";
        contribute.dataset.action = "contribute";
        contribute.dataset.id = goal.id;
        contribute.textContent = "＋ Tambah tabungan";
        actions.append(contribute);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger-button";
      remove.dataset.action = "delete-goal";
      remove.dataset.id = goal.id;
      remove.textContent = "Hapus target";
      actions.append(remove);
      card.append(title, dueDate, values, track, remaining, actions);
      target.append(card);
    }
  }

  function reportTransactions() {
    const from = $("#report-from").value;
    const to = $("#report-to").value;
    return sortedTransactions().filter((item) => (!from || item.date >= from) && (!to || item.date <= to));
  }

  function renderReport() {
    const items = reportTransactions();
    const income = sumType(items, "income");
    const expenses = sumType(items, "expense");
    setText("#report-income", money.format(income));
    setText("#report-expenses", money.format(expenses));
    setText("#report-net", money.format(income - expenses));
    setText("#report-count", `${items.length} transaksi tercakup`);
    const grouped = new Map();
    for (const transaction of items) {
      const key = `${transactionTypeLabel(transaction.type)} · ${transaction.category}`;
      grouped.set(key, (grouped.get(key) || 0) + transaction.amount);
    }
    const summary = $("#report-categories");
    summary.replaceChildren();
    for (const [category, amount] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0], "id"))) {
      const row = document.createElement("div");
      row.className = "category-summary-row";
      const label = document.createElement("span");
      label.textContent = category;
      const value = document.createElement("strong");
      value.textContent = money.format(amount);
      row.append(label, value);
      summary.append(row);
    }
    const body = $("#report-rows");
    body.replaceChildren();
    $("#report-empty").hidden = items.length > 0;
    for (const item of items) {
      const row = document.createElement("tr");
      for (const value of [formatDate(item.date), item.description, item.category, transactionTypeLabel(item.type), money.format(item.amount)]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      body.append(row);
    }
  }

  function renderSettings() {
    $("#theme-select").value = data.preferences.theme;
    $("#currency-select").value = data.preferences.currency || "IDR";
    $("#language-select").value = data.preferences.language || "id";
    $("#starting-balance").value = data.preferences.startingBalance;
    $("#starting-balance-currency").textContent = currencySymbol();
    $("#amount-currency").textContent = currencySymbol();
    $("#income-categories").value = data.categories.income.join(", ");
    $("#expense-categories").value = data.categories.expense.join(", ");
    $("#demo-banner").hidden = !data.preferences.demoMode;
    $("#demo-toggle").textContent = data.preferences.demoMode ? "Hapus data demonstrasi" : "Muat contoh demonstrasi";
  }

  function currencySymbol() {
    const parts = new Intl.NumberFormat(locale(), {
      style: "currency",
      currency: data.preferences.currency || "IDR",
      maximumFractionDigits: 0
    }).formatToParts(0);
    return parts.find((part) => part.type === "currency")?.value || data.preferences.currency || "IDR";
  }

  function applyLanguage() {
    const text = interfaceText[data.preferences.language] || interfaceText.id;
    const setLastText = (element, value) => {
      if (element && element.lastChild) element.lastChild.textContent = value;
    };
    const setFirstText = (element, value) => {
      if (element && element.firstChild) element.firstChild.textContent = value;
    };

    setLastText($(".sidebar-add-button"), text.add);
    setLastText($('.main-nav [data-page="dashboard"]'), text.home);
    setLastText($('.main-nav [data-page="analytics"]'), text.charts);
    setLastText($('.main-nav [data-page="reports"]'), text.reports);
    setLastText($('.main-nav [data-page="settings"]'), text.profile);
    $("#sidebar-more summary").textContent = text.more;
    const toolLabels = [text.allTransactions, text.budgets, text.goals];
    $$(".sidebar-tools .nav-link").forEach((button, index) => setLastText(button, toolLabels[index]));
    setLastText($('.mobile-nav-link[data-page="dashboard"]'), text.home);
    setLastText($('.mobile-nav-link[data-page="analytics"]'), text.charts);
    setLastText($('.mobile-nav-link[data-page="reports"]'), text.reports);
    setLastText($('.mobile-nav-link[data-page="settings"]'), text.profile);
    $(".mobile-add-button").setAttribute("aria-label", text.add);
    $(".home-summary .summary-card:nth-child(1) .card-heading").textContent = text.expenses;
    $(".home-summary .summary-card:nth-child(2) .card-heading").textContent = text.income;
    $(".home-summary .summary-card:nth-child(3) .card-heading").textContent = text.balance;
    $(".home-history-panel .section-heading h2").textContent = text.transactions;
    setFirstText($('.home-history-panel [data-page="transactions"]'), `${text.viewAll} `);
    $("#transaction-form-title").textContent = $("#transaction-id").value ? (data.preferences.language === "en" ? "Edit transaction" : "Ubah transaksi") : text.newTransaction;
    $$(".type-choice").forEach((button) => {
      const type = button.dataset.transactionType;
      setLastText(button, type === "income" ? text.incomeType : type === "expense" ? text.expenseType : text.transfer);
    });
    $("#amount-label").textContent = text.amount;
    $("#transaction-description").parentElement.firstChild.textContent = `${text.description}`;
    $("#transaction-date").parentElement.firstChild.textContent = `${text.date}`;
    updateDescriptionPlaceholder();
    $("#transaction-submit").textContent = $("#transaction-id").value
      ? (data.preferences.language === "en" ? "Save changes" : "Simpan perubahan")
      : text.save;
    setFirstText($('.home-empty-state [data-open-add]'), text.record);
    const pageTitles = {
      dashboard: text.home,
      transactions: text.add,
      budgets: text.budgets,
      goals: text.goals,
      analytics: text.charts,
      reports: text.reports,
      settings: text.profile
    };
    $("#page-title").textContent = pageTitles[currentPage] || text.home;
  }

  function render() {
    refreshFormatters();
    document.body.classList.toggle("theme-dark", data.preferences.theme === "dark");
    populateCategories();
    renderSummary();
    renderRecent();
    renderTransactionTable();
    renderBudgets();
    renderGoals();
    renderReport();
    renderSettings();
    applyLanguage();
    if (currentPage === "analytics") renderAnalytics();
  }

  function navigate(page) {
    currentPage = page;
    $("#sidebar-more").open = false;
    $$(".page-view").forEach((section) => { section.hidden = section.id !== `page-${page}`; });
    $$(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.page === page));
    const pageTitles = {
      dashboard: "Beranda",
      transactions: "Tambah transaksi",
      budgets: "Anggaran",
      goals: "Target Tabungan",
      analytics: "Grafik",
      reports: "Laporan",
      settings: "Profil"
    };
    $("#page-title").textContent = pageTitles[page] || "Beranda";
    $$(".mobile-nav-link").forEach((button) => {
      const activePage = button.dataset.page;
      const active = activePage === page ||
        (activePage === "analytics" && page === "analytics") ||
        (activePage === "settings" && page === "settings");
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (page === "analytics") renderAnalytics();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetTransactionForm() {
    $("#transaction-form").reset();
    $("#transaction-id").value = "";
    $("#transaction-type").value = "expense";
    $("#transaction-date").value = today;
    $("#transaction-form-title").textContent = "Transaksi baru";
    $("#transaction-submit").textContent = "Simpan transaksi";
    $("#transaction-cancel").hidden = true;
    populateCategories();
  }

  function handleTransactionSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const id = $("#transaction-id").value;
    const description = $("#transaction-description").value.trim();
    const amount = Number($("#transaction-amount").value);
    const type = $("#transaction-type").value;
    const category = $("#transaction-category").value;
    const date = $("#transaction-date").value;
    if (!description || !Number.isSafeInteger(amount) || amount <= 0 || !category ||
        !["income", "expense", "transfer"].includes(type) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(`${date}T12:00:00`))) {
      showNotice("Periksa kembali deskripsi, jumlah, kategori, jenis, dan tanggal.", true);
      return;
    }
    submitting = true;
    const next = cloneData();
    const now = new Date().toISOString();
    const transaction = { id: id || crypto.randomUUID(), type, amount, category, date, description, createdAt: id ? (next.transactions.find((item) => item.id === id) || {}).createdAt || now : now, updatedAt: now };
    if (id) next.transactions = next.transactions.map((item) => item.id === id ? transaction : item);
    else next.transactions.push(transaction);
    const didSave = saved(next, id ? "Transaksi berhasil diperbarui." : "Transaksi berhasil ditambahkan.");
    if (didSave) {
      resetTransactionForm();
      navigate("dashboard");
    }
    submitting = false;
  }

  function editTransaction(id) {
    const transaction = data.transactions.find((item) => item.id === id);
    if (!transaction) return;
    navigate("transactions");
    $("#transaction-id").value = transaction.id;
    $("#transaction-type").value = transaction.type;
    populateCategories();
    $("#transaction-category").value = transaction.category;
    $("#transaction-amount").value = transaction.amount;
    $("#transaction-date").value = transaction.date;
    $("#transaction-description").value = transaction.description;
    $("#transaction-form-title").textContent = "Ubah transaksi";
    $("#transaction-submit").textContent = "Simpan perubahan";
    $("#transaction-cancel").hidden = false;
    $("#transaction-form").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function deleteTransaction(id) {
    const transaction = data.transactions.find((item) => item.id === id);
    if (!transaction || !window.confirm(`Hapus transaksi "${transaction.description}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    const next = cloneData();
    next.transactions = next.transactions.filter((item) => item.id !== id);
    saved(next, "Transaksi telah dihapus.");
  }

  function submitBudget(event) {
    event.preventDefault();
    const month = $("#budget-month").value;
    const category = $("#budget-category").value;
    const amount = Number($("#budget-amount").value);
    if (!/^\d{4}-\d{2}$/.test(month) || !category || !Number.isSafeInteger(amount) || amount <= 0) {
      showNotice("Pilih bulan dan kategori serta masukkan anggaran lebih dari nol.", true);
      return;
    }
    const next = cloneData();
    const id = `${month}:${category}`;
    const index = next.budgets.findIndex((item) => item.id === id);
    const budget = { id, month, category, amount };
    if (index >= 0) next.budgets[index] = budget;
    else next.budgets.push(budget);
    if (saved(next, "Anggaran berhasil disimpan.")) $("#budget-form").reset();
  }

  function budgetAction(action, id) {
    const budget = data.budgets.find((item) => item.id === id);
    if (!budget) return;
    if (action === "delete-budget") {
      if (!window.confirm(`Hapus anggaran "${budget.category}" untuk ${monthName(budget.month)}?`)) return;
      const next = cloneData();
      next.budgets = next.budgets.filter((item) => item.id !== id);
      saved(next, "Anggaran telah dihapus.");
      return;
    }
    $("#budget-month").value = budget.month;
    $("#budget-category").value = budget.category;
    $("#budget-amount").value = budget.amount;
    $("#budget-amount").focus();
  }

  function submitGoal(event) {
    event.preventDefault();
    const name = $("#goal-name").value.trim();
    const target = Number($("#goal-target").value);
    const savedAmount = Number($("#goal-saved").value || 0);
    const targetDate = $("#goal-date").value;
    if (!name || !Number.isSafeInteger(target) || target <= 0 ||
        !Number.isSafeInteger(savedAmount) || savedAmount < 0 || savedAmount > target) {
      showNotice("Nama dan target harus valid; tabungan awal tidak boleh melebihi target.", true);
      return;
    }
    const next = cloneData();
    next.goals.push({ id: crypto.randomUUID(), name, target, saved: savedAmount, targetDate, createdAt: new Date().toISOString() });
    if (saved(next, savedAmount >= target ? "Target dibuat dan sudah tercapai!" : "Target tabungan berhasil dibuat.")) $("#goal-form").reset();
  }

  function goalAction(action, id) {
    const goal = data.goals.find((item) => item.id === id);
    if (!goal) return;
    if (action === "delete-goal") {
      if (!window.confirm(`Hapus target "${goal.name}" dan catatan kontribusinya?`)) return;
      const next = cloneData();
      next.goals = next.goals.filter((item) => item.id !== id);
      saved(next, "Target tabungan telah dihapus.");
      return;
    }
    if (action === "adjust-goal") {
      const answer = window.prompt(`Jumlah tabungan saat ini ${money.format(goal.saved)}. Masukkan jumlah baru (Rp):`, String(goal.saved));
      if (answer === null) return;
      const adjustedAmount = Number(answer);
      if (!Number.isSafeInteger(adjustedAmount) || adjustedAmount < 0 || adjustedAmount > goal.target) {
        showNotice(`Masukkan jumlah bulat antara Rp0 dan ${money.format(goal.target)}.`, true);
        return;
      }
      const next = cloneData();
      const updated = next.goals.find((item) => item.id === id);
      updated.saved = adjustedAmount;
      saved(next, updated.saved === updated.target ? `Selamat! Target "${updated.name}" tercapai.` : "Jumlah tabungan berhasil disesuaikan.");
      return;
    }
    const remaining = goal.target - goal.saved;
    const answer = window.prompt(`Sisa target ${money.format(remaining)}. Masukkan kontribusi (Rp):`, "");
    if (answer === null) return;
    const contribution = Number(answer);
    if (!Number.isSafeInteger(contribution) || contribution <= 0 || contribution > remaining) {
      showNotice(`Masukkan jumlah bulat lebih dari nol dan tidak lebih dari ${money.format(remaining)}.`, true);
      return;
    }
    const next = cloneData();
    const updated = next.goals.find((item) => item.id === id);
    updated.saved += contribution;
    saved(next, updated.saved === updated.target ? `Selamat! Target "${updated.name}" tercapai.` : "Kontribusi berhasil dicatat.");
  }

  function renderCsv() {
    const rows = [["Tanggal", "Deskripsi", "Kategori", "Jenis", "Jumlah (Rp)"]];
    for (const item of reportTransactions()) {
      rows.push([item.date, item.description, item.category, transactionTypeLabel(item.type), String(item.amount)]);
    }
    const safeCell = (value) => {
      let text = String(value);
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = `\uFEFF${rows.map((row) => row.map(safeCell).join(",")).join("\r\n")}`;
    const from = $("#report-from").value || "semua";
    const to = $("#report-to").value || "data";
    downloadFile(csv, `moneymate-laporan-${from}-${to}.csv`, "text/csv;charset=utf-8");
  }

  function downloadFile(contents, filename, mime) {
    const url = URL.createObjectURL(new Blob([contents], { type: mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBackup() {
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, `moneymate-backup-${today}.json`, "application/json");
    showNotice("Backup JSON berhasil dibuat dan akan tersimpan di folder unduhan.");
  }

  function importBackup(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showNotice("Ukuran file backup melebihi batas 5 MB.", true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const backup = Store.validateBackup(JSON.parse(String(reader.result)));
        if (!window.confirm("Pemulihan akan MENGGANTI seluruh transaksi, anggaran, target, kategori, dan preferensi saat ini. Pastikan backup data saat ini sudah diunduh. Lanjutkan?")) return;
        const restored = JSON.parse(JSON.stringify(backup));
        if (saved(restored, "Backup berhasil dipulihkan.")) {
          $("#backup-import").value = "";
        }
      } catch (error) {
        console.error("Pemulihan backup gagal:", error);
        showNotice(`File backup tidak dapat digunakan: ${error.message}`, true);
      }
    };
    reader.onerror = () => showNotice("File backup tidak dapat dibaca oleh browser.", true);
    reader.readAsText(file);
  }

  function saveCategories() {
    const parse = (value) => [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
    const income = parse($("#income-categories").value);
    const expense = parse($("#expense-categories").value);
    if (!income.length || !expense.length || income.length > 40 || expense.length > 40 ||
        [...income, ...expense].some((item) => item.length > 50)) {
      showNotice("Setiap jenis transaksi harus memiliki 1–40 kategori; nama maksimal 50 karakter.", true);
      return;
    }
    const next = cloneData();
    next.categories = { income, expense };
    saved(next, "Kategori berhasil diperbarui.");
  }

  function toggleDemo() {
    const next = cloneData();
    if (next.preferences.demoMode) {
      next.transactions = next.transactions.filter((item) => !item.isDemo);
      next.preferences.demoMode = false;
      saved(next, "Catatan demonstrasi telah dihapus; transaksi pribadimu tetap tersimpan.");
      return;
    }
    if (next.transactions.some((item) => item.isDemo)) {
      next.preferences.demoMode = true;
      saved(next, "Mode demonstrasi diaktifkan kembali.");
      return;
    }
    const samples = [
      { type: "income", amount: 1500000, category: "Uang saku", description: "CONTOH · Uang saku bulanan", day: 2 },
      { type: "expense", amount: 185000, category: "Makanan dan minuman", description: "CONTOH · Belanja makan", day: 5 },
      { type: "expense", amount: 60000, category: "Transportasi", description: "CONTOH · Transportasi kampus", day: 9 },
      { type: "expense", amount: 125000, category: "Kebutuhan kuliah", description: "CONTOH · Buku dan alat tulis", day: 13 }
    ];
    for (const sample of samples) {
      const date = `${thisMonth}-${String(sample.day).padStart(2, "0")}`;
      next.transactions.push({
        id: crypto.randomUUID(), type: sample.type, amount: sample.amount, category: sample.category,
        description: sample.description, date, isDemo: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      });
    }
    next.preferences.demoMode = true;
    saved(next, "Data sintetis demonstrasi ditambahkan dan diberi label CONTOH.");
  }

  function clearDemo() {
    if (!window.confirm("Hapus semua transaksi demonstrasi dan pertahankan transaksi lainnya?")) return;
    const next = cloneData();
    next.transactions = next.transactions.filter((item) => !item.isDemo);
    next.preferences.demoMode = false;
    saved(next, "Data demonstrasi dihapus.");
  }

  function resetData() {
    if (!window.confirm("Reset akan menghapus transaksi, anggaran, target, kategori, dan preferensi MoneyMate dari browser ini. Tindakan ini tidak dapat dibatalkan. Unduh backup terlebih dahulu jika ingin menyimpan data. Lanjutkan?")) return;
    saved(Store.emptyData(), "Ruang kerja telah direset. Kamu bisa mulai dengan data kosong.");
  }

  function initDates() {
    $("#dashboard-month").value = thisMonth;
    $("#budget-month").value = thisMonth;
    $("#analysis-month").value = thisMonth;
    $("#compare-a").value = thisMonth;
    $("#compare-b").value = previousMonth(thisMonth);
    const firstDay = `${thisMonth}-01`;
    const lastDay = localDate(new Date(Number(thisMonth.slice(0, 4)), Number(thisMonth.slice(5, 7)), 0));
    $("#report-from").value = firstDay;
    $("#report-to").value = lastDay;
    $("#transaction-date").value = today;
  }

  function addEventListeners() {
    document.addEventListener("click", (event) => {
      const pageButton = event.target.closest("[data-page]");
      if (pageButton) {
        navigate(pageButton.dataset.page);
        return;
      }
      const addButton = event.target.closest("[data-open-add]");
      if (addButton) {
        resetTransactionForm();
        navigate("transactions");
        $("#transaction-amount").focus({ preventScroll: true });
        return;
      }
      const scrollButton = event.target.closest("[data-scroll]");
      if (scrollButton) $(scrollButton.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "center" });
    });

    $("#transaction-form").addEventListener("submit", handleTransactionSubmit);
    $("#transaction-cancel").addEventListener("click", resetTransactionForm);
    $("#transaction-type").addEventListener("change", populateCategories);
    $$(".type-choice").forEach((button) => {
      button.addEventListener("click", () => {
        $("#transaction-type").value = button.dataset.transactionType;
        populateCategories();
      });
    });
    $("#category-options").addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      $("#transaction-category").value = button.dataset.category;
      updateDescriptionPlaceholder();
      $$("#category-options .category-option").forEach((option) => {
        option.setAttribute("aria-pressed", String(option === button));
      });
    });
    ["transaction-search", "filter-type", "filter-category", "filter-from", "filter-to"].forEach((id) => {
      $(`#${id}`).addEventListener(id === "transaction-search" ? "input" : "change", renderTransactionTable);
    });
    $("#transaction-rows").addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      if (button.dataset.action === "edit") editTransaction(button.dataset.id);
      if (button.dataset.action === "delete") deleteTransaction(button.dataset.id);
    });

    $("#budget-form").addEventListener("submit", submitBudget);
    $("#budget-list").addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (button) budgetAction(button.dataset.action, button.dataset.id);
    });
    $("#budget-month").addEventListener("change", renderBudgets);
    $("#budget-clear").addEventListener("click", () => {
      const month = $("#budget-month").value;
      if (!window.confirm(`Hapus seluruh anggaran bulan ${monthName(month)}?`)) return;
      const next = cloneData();
      next.budgets = next.budgets.filter((item) => item.month !== month);
      saved(next, "Anggaran bulan tersebut telah dihapus.");
    });

    $("#goal-form").addEventListener("submit", submitGoal);
    $("#goal-list").addEventListener("click", (event) => {
      const button = event.target.closest("[data-action]");
      if (button) goalAction(button.dataset.action, button.dataset.id);
    });
    $("#dashboard-month").addEventListener("change", render);
    $("#analysis-month").addEventListener("change", renderAnalytics);
    $("#compare-a").addEventListener("change", renderComparison);
    $("#compare-b").addEventListener("change", renderComparison);

    $("#report-refresh").addEventListener("click", renderReport);
    $("#report-from").addEventListener("change", renderReport);
    $("#report-to").addEventListener("change", renderReport);
    $("#csv-export").addEventListener("click", renderCsv);
    $("#backup-export").addEventListener("click", exportBackup);
    $("#backup-import").addEventListener("change", (event) => importBackup(event.target.files[0]));

    $("#theme-select").addEventListener("change", (event) => {
      const next = cloneData();
      next.preferences.theme = event.target.value;
      saved(next, "Tema tampilan berhasil disimpan.");
    });
    $("#currency-select").addEventListener("change", (event) => {
      const next = cloneData();
      next.preferences.currency = event.target.value;
      saved(next, "Mata uang berhasil diperbarui.");
    });
    $("#language-select").addEventListener("change", (event) => {
      const next = cloneData();
      next.preferences.language = event.target.value;
      saved(next, event.target.value === "en" ? "Language preference saved." : "Bahasa berhasil diperbarui.");
    });
    $("#theme-toggle").addEventListener("click", () => {
      const next = cloneData();
      next.preferences.theme = next.preferences.theme === "dark" ? "light" : "dark";
      saved(next, "Tema tampilan berhasil disimpan.");
    });
    $("#starting-balance-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number($("#starting-balance").value);
      if (!Number.isSafeInteger(amount) || amount < 0) {
        showNotice("Saldo awal harus berupa angka bulat nol atau lebih.", true);
        return;
      }
      const next = cloneData();
      next.preferences.startingBalance = amount;
      saved(next, "Saldo awal berhasil disimpan.");
    });
    $("#save-categories").addEventListener("click", saveCategories);
    $("#demo-toggle").addEventListener("click", toggleDemo);
    $("#clear-demo").addEventListener("click", clearDemo);
    $("#reset-data").addEventListener("click", resetData);
  }

  initDates();
  addEventListeners();
  render();
  if (loaded.error) showNotice(loaded.error, true);
}());
