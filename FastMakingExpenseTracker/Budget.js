
// BUDGET SETTINGS
let savedSettings = JSON.parse(
    localStorage.getItem("budgetSettings")
) || {};

let budgetSettings = {
    period: savedSettings.period || "monthly",

    budgetAmount: Number(
        savedSettings.budgetAmount ?? savedSettings.monthlyBudget ?? 0
    ),

    monthlyBudget: Number(savedSettings.monthlyBudget || 0),

    categories: {
        Food: 0,
        Transportation: 0,
        Bills: 0,
        School: 0,
        Others: 0,
        ...(savedSettings.categories || {})
    }
};

// LOAD TRANSACTIONS
function getTransactions() {
    return JSON.parse(localStorage.getItem("transactions")) || [];
}

// FORMAT PESO
function formatMoney(amount) {
    return Number(amount).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}

// GET LOCAL DATE
function getLocalDate(date) {
    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");
}

// GET TRANSACTION DATE
function getTransactionDate(date) {
    if (!date) return "";

    if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
        return date.substring(0, 10);
    }

    const parsed = new Date(date);

    if (isNaN(parsed)) return "";

    return getLocalDate(parsed);
}

// GET SELECTED PERIOD RANGE
function getPeriodRange() {
    const today = new Date();
    const todayString = getLocalDate(today);

    if (budgetSettings.period === "daily") {
        return {
            start: todayString,
            end: todayString
        };
    }

    if (budgetSettings.period === "weekly") {
        const monday = new Date(today);
        const day = today.getDay();

        const difference = day === 0 ? -6 : 1 - day;

        monday.setDate(today.getDate() + difference);

        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        return {
            start: getLocalDate(monday),
            end: getLocalDate(sunday)
        };
    }

    const firstDay = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    const lastDay = new Date(
        today.getFullYear(),
        today.getMonth() + 1,
        0
    );

    return {
        start: getLocalDate(firstDay),
        end: getLocalDate(lastDay)
    };
}

// SAVE SETTINGS
function saveBudgetSettings() {
    localStorage.setItem(
        "budgetSettings",
        JSON.stringify(budgetSettings)
    );
}

// SAVE BUDGET
document.getElementById("budgetForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const period = document.getElementById("budgetPeriod").value;

    const amount = Number(
        document.getElementById("monthlyAmount").value
    );

    if (!Number.isFinite(amount) || amount < 0) {
        alert("Please enter a valid budget.");
        return;
    }

    budgetSettings.period = period;
    budgetSettings.budgetAmount = amount;

    if (period === "monthly") {
        budgetSettings.monthlyBudget = amount;
    }

    saveBudgetSettings();
    updateBudget();

    alert("Budget saved successfully!");
});

// SAVE CATEGORY BUDGETS
document.getElementById("categoryForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const categoryInputs = {
        Food: "foodBudget",
        Transportation: "transportBudget",
        Bills: "billsBudget",
        School: "schoolBudget",
        Others: "othersBudget"
    };

    for (const category in categoryInputs) {

        const amount = Number(
            document.getElementById(categoryInputs[category]).value
        );

        if (!Number.isFinite(amount) || amount < 0) {
            alert("Please enter valid category budgets.");
            return;
        }

        budgetSettings.categories[category] = amount;
    }

    saveBudgetSettings();
    updateBudget();

    alert("Category budgets saved successfully!");
});

// LOAD SAVED INPUTS
function loadBudgetSettings() {

    document.getElementById("budgetPeriod").value =
        budgetSettings.period;

    document.getElementById("monthlyAmount").value =
        budgetSettings.budgetAmount || "";

    document.getElementById("foodBudget").value =
        budgetSettings.categories.Food || "";

    document.getElementById("transportBudget").value =
        budgetSettings.categories.Transportation || "";

    document.getElementById("billsBudget").value =
        budgetSettings.categories.Bills || "";

    document.getElementById("schoolBudget").value =
        budgetSettings.categories.School || "";

    document.getElementById("othersBudget").value =
        budgetSettings.categories.Others || "";
}

// GET EXPENSES FOR SELECTED PERIOD
function getPeriodExpenses() {

    const transactions = getTransactions();
    const range = getPeriodRange();

    return transactions.filter(transaction => {

        const date = getTransactionDate(transaction.date);

        return transaction.type?.toLowerCase() === "expense" &&
            date >= range.start &&
            date <= range.end;
    });
}

// UPDATE BUDGET
function updateBudget() {

    const expenses = getPeriodExpenses();

    const totalSpent = expenses.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0
    );

    const budget = Number(budgetSettings.budgetAmount);
    const remaining = budget - totalSpent;

    const periodNames = {
        daily: "Daily",
        weekly: "Weekly",
        monthly: "Monthly"
    };

    document.getElementById("budgetLabel").textContent =
        "Planned Budget (" + periodNames[budgetSettings.period] + ")";

    document.getElementById("monthlyBudget").textContent =
        formatMoney(budget);

    document.getElementById("totalSpent").textContent =
        formatMoney(totalSpent);

    document.getElementById("remainingBudget").textContent =
        formatMoney(remaining);

    document.getElementById("remainingBudget").style.color =
        remaining < 0 ? "#F43F5E" : "#10D6A0";

    displayCategorySpending(expenses);
}

// BUDGET GRAPH
let categoryChart = null;

function updateBudgetChart(expenses) {

    const categories = [
        "Food",
        "Transportation",
        "Bills",
        "School",
        "Others"
    ];

    const spendingData = categories.map(category => {

        return expenses
            .filter(expense => expense.category === category)
            .reduce((sum, expense) => {
                return sum + Number(expense.amount || 0);
            }, 0);

    });

    const budgetData = categories.map(category => {
        return Number(budgetSettings.categories[category] || 0);
    });

    const canvas = document.getElementById("budgetChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (categoryChart) {

        categoryChart.data.labels = categories;
        categoryChart.data.datasets[0].data = budgetData;
        categoryChart.data.datasets[1].data = spendingData;

        categoryChart.update();

        return;
    }

    categoryChart = new Chart(canvas, {

        type: "bar",

        data: {
            labels: categories,

            datasets: [
                {
                    label: "Planned Budget",
                    data: budgetData,
                    backgroundColor: "#10B981",
                    borderRadius: 5
                },
                {
                    label: "Actual Spending",
                    data: spendingData,
                    backgroundColor: "#F43F5E",
                    borderRadius: 5
                }
            ]
        },

        options: {
            indexAxis: "y",

            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: {
                        color: "#F5F5F5"
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ": " +
                                formatMoney(context.raw);
                        }
                    }
                }
            },

            scales: {
                x: {
                    beginAtZero: true,

                    ticks: {
                        color: "#A1A1B5",

                        callback: function(value) {
                            return "₱" + Number(value).toLocaleString("en-PH");
                        }
                    },

                    grid: {
                        color: "#25253B"
                    }
                },

                y: {
                    ticks: {
                        color: "#F5F5F5"
                    },

                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// DISPLAY CATEGORY SPENDING
function displayCategorySpending(expenses) {

    updateBudgetChart(expenses);

    const overview = document.getElementById("categoryOverview");

    overview.innerHTML = "";

    const categories = [
        "Food",
        "Transportation",
        "Bills",
        "School",
        "Others"
    ];

    categories.forEach(category => {

        const spent = expenses
            .filter(expense => expense.category === category)
            .reduce((sum, expense) => {
                return sum + Number(expense.amount || 0);
            }, 0);

        const limit = Number(
            budgetSettings.categories[category] || 0
        );

        const remaining = limit - spent;

        const percentage = limit > 0
            ? (spent / limit) * 100
            : 0;

        const isOver = limit > 0 && spent > limit;

        const item = document.createElement("div");
        item.className = "spending-item";

        const info = document.createElement("div");
        info.className = "spending-info";

        const categoryName = document.createElement("strong");
        categoryName.textContent = category;

        const amount = document.createElement("span");

        amount.textContent = limit > 0
            ? formatMoney(spent) + " / " + formatMoney(limit)
            : formatMoney(spent) + " spent";

        info.appendChild(categoryName);
        info.appendChild(amount);

        const progress = document.createElement("div");
        progress.className = "progress";

        const fill = document.createElement("div");
        fill.className = "progress-fill";

        if (isOver) {
            fill.classList.add("over");
        }

        fill.style.width = Math.min(percentage, 100) + "%";

        progress.appendChild(fill);

        const status = document.createElement("small");

        if (limit === 0) {
            status.textContent = "No category budget set";
        } else if (isOver) {
            status.textContent =
                "Over budget by " + formatMoney(Math.abs(remaining));

            status.classList.add("over-budget");
        } else {
            status.textContent =
                formatMoney(remaining) + " remaining";
        }

        item.appendChild(info);
        item.appendChild(progress);
        item.appendChild(status);

        overview.appendChild(item);
    });
}

// INITIALIZE
function initializeBudget() {
    loadBudgetSettings();
    updateBudget();
}

window.addEventListener("pageshow", initializeBudget);
window.addEventListener("storage", initializeBudget);

initializeBudget();
