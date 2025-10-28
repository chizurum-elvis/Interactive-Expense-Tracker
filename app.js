document.addEventListener('DOMContentLoaded', () => {
    const body = document.getElementById("body");
    const smartBudgetContainer = document.getElementById("smartBudgetContainer");
    const balance = document.getElementById("balance");
    const moneyPlus = document.getElementById("money-plus");
    const moneyMinus = document.getElementById("money-minus");
    const list = document.getElementById("list");
    const form = document.getElementById("form");
    const text = document.getElementById("text");
    const amount = document.getElementById("amount");
    const category = document.getElementById("category");
    const categoryFilter = document.getElementById("categoryFilter");
    const chartEl = document.getElementById("chart").getContext('2d');
    const exportBtn = document.getElementById("exportBtn");
    const themeToggle = document.getElementById("themeToggle");

    let chart;
    let darkMode = true;

    // ===== LOCAL STORAGE =====
    let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

    // ===== HELPER FUNCTION (CREATE ELEMENT) ====
    function createElement(tag, className="", text="") {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text) el.textContent = text;
        return el;
    }

    // ===== ADD TRANSACTION =====
    function addTransaction(e) {
        e.preventDefault();
        if (!text.value.trim() || !amount.value.trim() || !category.value.trim()) {
            alert("Please fill in all fields");
            return;
        }

        const transaction = {
            id: Date.now(),
            text: text.value,
            amount: +amount.value,
            category: category.value,
            date: new Date().toLocaleDateString(),
        };

        transactions.push(transaction);
        updateLocalStorage();
        updateUI();
        form.reset();
    }


    // ===== REMOVE TRANSACTION =====
    function removeTransaction(id) {
        transactions = transactions.filter(t => t.id !== id);
        updateLocalStorage();
        updateUI();
    }

    // ===== FILTER TRANSACTION =====
    function getFilteredTransactions() {
        const filterValue = categoryFilter.value
        if (filterValue === "all") return transactions
        return transactions.filter(t => t.category === filterValue);
    }

    // ===== RENDER TRANSACTIONS =====
    function renderTransaction() {
        list.textContent = ""
        const filtered = getFilteredTransactions();

        filtered.forEach(t => {
            const li  = createElement(
                "li",
                "flex justify-between bg-gray-800 p-2 rounded-md shadow-sm transistion transform hover:scale-[1.02] duration-300"
            );

            const leftDiv = createElement("div");
            leftDiv.appendChild(createElement("p", "font-semibold", t.text));
            leftDiv.appendChild(createElement("small", "text-gray-400", `${t.category} • ${t.date}`));

            const rightDiv = createElement("div", "flex items-center gap-3");
            const amountEl = createElement("span", `${t.amount < 0 ? "text-red-400" : "text-green-400"} font-semibold`, `${t.amount < 0 ? "-" : "+"} $${Math.abs(t.amount)}`);

            const deleteBtn = createElement("button", "text-red-500 hover:text-red-700 transition-all", "x");
            deleteBtn.addEventListener("click", () => removeTransaction(t.id));

            rightDiv.appendChild(amountEl);
            rightDiv.appendChild(deleteBtn);

            li.appendChild(leftDiv);
            li.appendChild(rightDiv); 
            li.style.opacity = 0;
            list.appendChild(li);
            requestAnimationFrame(() => {
                li.style.transition = "opacity 0.5 ease";
                li.style.opacity = 1
            });
        });
    }

    // ===== SUMMARY =====
    function updateSummary() {
        const amounts = transactions.map(t => t.amount)
        const total = amounts.reduce((a, b) => a + b, 0).toFixed(2);
        const income = amounts.filter(a => a > 0).reduce((a, b) => a + b, 0).toFixed(2);
        const expense = (
            amounts.filter(a => a < 0).reduce((a, b) => a + b, 0) * -1
        ).toFixed(2);

        animateNumber(balance, total);
        animateNumber(moneyPlus, income);
        animateNumber(moneyMinus, expense);
    }

    // ===== ANIMATE NUMBER =====
    function animateNumber(element, targetValue) {
        const start = +element.textContent.replace("$", "") || 0;
        const target = + targetValue;
        const duration = 600; 
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = start + (target - start) * progress;
            element.textContent = `$${current.toFixed(2)}`;
            if (progress < 1) requestAnimationFrame(update)
        }
        requestAnimationFrame(update);
    }

    // ===== CHART =====
    function updateChart() {
        const filtered = getFilteredTransactions();
        const categoryTotals = {};

        filtered.forEach(t => {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
        });

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);

        if (chart) chart.destroy();

        chart = new Chart(chartEl, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [
                    {
                        data: data,
                        backgroundColor: [
                            "#22c55e",
                            "#ef4444",
                            "#f59e0b",
                            "#fbbf24",
                            "#ff7f50",
                        ],
                    },
                ],
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: darkMode ? "#000000" : "#ffffff",
                            font: { size: 14}
                        },
                    },
                },
            },
        })
    }

    // ===== LOCAL STORAGE =====
    function updateLocalStorage() {
        localStorage.setItem("transactions", JSON.stringify(transactions));
    }

    // ===== EXPORT TO CSV =====
    function exportToCSV() {
        if (transactions.length === 0) return alert("No transactions to export!");

        const headers = ["Text", "Amount", "Category", "Date"];
        const rows = transactions.map(t => [t.text, t.amount, t.category, t.date]);
        const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = "SmartBudget_Transactions.csv";
        a.click();
        URL.revokeObjectURL(url);
    }

    // ===== THEME TOGGLE =====
    function toggleTheme() {
        darkMode = !darkMode;
        if (darkMode) {
            body.classList.remove("bg-white", "text-green-900");
            body.classList.add("bg-gray-900", "text-white");
            themeToggle.textContent = "☀️";
        } else {
            body.classList.remove("bg-gray-900", "text-white");
            body.classList.add("bg-white", "text-green-400");
            themeToggle.textContent = "🌙";
        }
    }

    // ===== UPDATE UI =====
    function updateUI() {
        renderTransaction();
        updateSummary();
        updateChart();
    }

    // ===== EVENT LISTENERS =====
    form.addEventListener("submit", addTransaction);
    categoryFilter.addEventListener("change", updateUI);
    exportBtn.addEventListener("click", exportToCSV);
    themeToggle.addEventListener("click", toggleTheme);

    // ===== INITIALIZE APP =====
    toggleTheme(); // Set initial theme
    updateUI();

})