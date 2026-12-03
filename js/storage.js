(function () {
  "use strict";

  const STORAGE_KEY = "moneymate-data-v1";
  const LEGACY_KEY = "moneymate-transactions";
  const DEFAULT_CATEGORIES = {
    income: ["Uang saku", "Gaji", "Freelance", "Usaha", "Investasi", "Hadiah", "Lainnya"],
    expense: ["Makanan", "Transportasi", "Belanja", "Hiburan", "Pendidikan", "Kesehatan", "Pakaian", "Tempat tinggal", "Elektronik", "Perjalanan", "Sosial", "Lainnya"]
  };

  function emptyData() {
    return {
      version: 1,
      transactions: [],
      budgets: [],
      goals: [],
      categories: structuredClone(DEFAULT_CATEGORIES),
      preferences: { theme: "light", startingBalance: 0, demoMode: false, currency: "IDR", language: "id" }
    };
  }

  function isValidTransaction(item) {
    return item && typeof item.id === "string" && typeof item.description === "string" &&
      item.description.trim() !== "" && Number.isSafeInteger(item.amount) && item.amount > 0 &&
      ["income", "expense", "transfer"].includes(item.type) &&
      typeof item.category === "string" && item.category.trim() !== "" &&
      typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      !Number.isNaN(Date.parse(`${item.date}T12:00:00`)) &&
      new Date(`${item.date}T12:00:00`).toISOString().slice(0, 10) === item.date;
  }

  function validateBackup(data) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.version !== 1 ||
        !Array.isArray(data.transactions) || !Array.isArray(data.budgets) ||
        !Array.isArray(data.goals) || !data.categories || !data.preferences) {
      throw new Error("Struktur backup tidak dikenali.");
    }
    if (data.transactions.some((item) => !isValidTransaction(item))) {
      throw new Error("Backup berisi transaksi dengan data yang tidak valid.");
    }
    if (data.budgets.some((item) => !item || typeof item.id !== "string" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) || typeof item.category !== "string" || item.category === "" ||
        !Number.isSafeInteger(item.amount) || item.amount < 1)) {
      throw new Error("Backup berisi anggaran yang tidak valid.");
    }
    if (data.goals.some((item) => !item || typeof item.id !== "string" ||
        typeof item.name !== "string" || item.name.trim() === "" ||
        !Number.isSafeInteger(item.target) || item.target < 1 ||
        !Number.isSafeInteger(item.saved) || item.saved < 0 || item.saved > item.target)) {
      throw new Error("Backup berisi target tabungan yang tidak valid.");
    }
    if (!Array.isArray(data.categories.income) || !Array.isArray(data.categories.expense) ||
        [...data.categories.income, ...data.categories.expense].some((item) =>
          typeof item !== "string" || item.trim() === "" || item.length > 50) ||
        data.categories.income.length > 40 || data.categories.expense.length > 40 ||
        !["light", "dark"].includes(data.preferences.theme) ||
        (data.preferences.currency !== undefined && !["IDR", "USD", "EUR", "SGD", "MYR"].includes(data.preferences.currency)) ||
        (data.preferences.language !== undefined && !["id", "en"].includes(data.preferences.language)) ||
        !Number.isSafeInteger(data.preferences.startingBalance) || data.preferences.startingBalance < 0 ||
        typeof data.preferences.demoMode !== "boolean" ||
        data.goals.some((item) => item.targetDate &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(item.targetDate) ||
           Number.isNaN(Date.parse(`${item.targetDate}T12:00:00`))))) {
      throw new Error("Backup berisi pengaturan atau kategori yang tidak valid.");
    }
    return data;
  }

  function load() {
    let raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) return { data: validateBackup(JSON.parse(raw)), error: "" };

      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy !== null) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed) && parsed.every((item) =>
          item && typeof item.id === "string" && typeof item.description === "string" &&
          Number.isSafeInteger(item.amount) && item.amount > 0 &&
          ["income", "expense", "transfer"].includes(item.type) && typeof item.date === "string" &&
          !Number.isNaN(Date.parse(item.date)))) {
          const data = emptyData();
          data.transactions = parsed.map((item) => {
            const isDemo = item.id.startsWith("sample-");
            return {
              ...item,
              description: isDemo ? `CONTOH · ${item.description}` : item.description,
              date: item.date.slice(0, 10),
              category: "Lainnya",
              isDemo,
              createdAt: item.date,
              updatedAt: item.date
            };
          });
          data.preferences.demoMode = parsed.some((item) => item.id.startsWith("sample-"));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          localStorage.removeItem(LEGACY_KEY);
          return { data, error: "" };
        }
        return { data: emptyData(), error: "Data versi lama tidak valid. Buat backup jika diperlukan sebelum reset." };
      }
      return { data: emptyData(), error: "" };
    } catch (error) {
      console.error("Penyimpanan MoneyMate tidak dapat dibaca:", error);
      return { data: emptyData(), error: "Penyimpanan tidak dapat dibaca atau ditulis. Data lama tidak diubah." };
    }
  }

  function save(data) {
    validateBackup(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  window.MoneyMateStorage = {
    DEFAULT_CATEGORIES,
    emptyData,
    load,
    save,
    validateBackup,
    key: STORAGE_KEY
  };
}());
