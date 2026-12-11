
// LOAD DATA
let transactions = [];
let savingsGoals = [];
let dailySavings = [];

const peso = amount => Number(amount).toLocaleString("en-PH", {
    style: "currency",
    currency: "PHP"
});

const monthFilter = document.getElementById("monthFilter");

// CURRENT MONTH
const now = new Date();

monthFilter.value =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

function isInSelectedMonth(date) {
    return date && String(date).slice(0, 7) === monthFilter.value;
}

// LOAD LOCAL STORAGE
function loadData() {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];
    savingsGoals = JSON.parse(localStorage.getItem("savingsGoals")) || [];
    dailySavings = JSON.parse(localStorage.getItem("dailySavings")) || [];
}

// UPDATE REPORTS
function updateReports() {
    loadData();

    const selected = transactions.filter(t => isInSelectedMonth(t.date));

    const income = selected
        .filter(t => String(t.type).toLowerCase() === "income")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const expenses = selected
        .filter(t => String(t.type).toLowerCase() === "expense")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const monthlySavings = dailySavings
        .filter(s => isInSelectedMonth(s.date))
        .reduce((sum, s) => sum + Number(s.amount || 0), 0);

    const balance = income - expenses - monthlySavings;

    document.getElementById("reportIncome").textContent = peso(income);
    document.getElementById("reportExpenses").textContent = peso(expenses);
    document.getElementById("reportBalance").textContent = peso(balance);
    document.getElementById("reportSavings").textContent = peso(monthlySavings);

    displayCategories(selected);
    displayGoals();
    displayTransactions(selected);

    document.getElementById("reportDate").textContent =
        "Report generated: " + new Date().toLocaleDateString("en-PH");
}

// EXPENSE CATEGORY BREAKDOWN
function displayCategories(selected) {
    const container = document.getElementById("categoryBreakdown");
    container.innerHTML = "";

    const categories = {};

    selected
        .filter(t => String(t.type).toLowerCase() === "expense")
        .forEach(t => {
            const category = t.category || "Others";

            categories[category] =
                (categories[category] || 0) + Number(t.amount || 0);
        });

    const total = Object.values(categories).reduce((a, b) => a + b, 0);

    if (total === 0) {
        container.innerHTML =
            '<p class="empty-message">No expenses this month.</p>';
        return;
    }

    Object.entries(categories)
        .sort((a, b) => b[1] - a[1])
        .forEach(([category, amount]) => {
            const percentage = amount / total * 100;

            const item = document.createElement("div");
            item.className = "category-item";

            const info = document.createElement("div");
            info.className = "category-info";

            const name = document.createElement("span");
            name.textContent = category;

            const value = document.createElement("span");
            value.textContent =
                `${peso(amount)} (${percentage.toFixed(1)}%)`;

            info.append(name, value);

            const bar = document.createElement("div");
            bar.className = "progress-bar";

            const fill = document.createElement("div");
            fill.className = "progress-fill";
            fill.style.width = percentage + "%";

            bar.appendChild(fill);
            item.append(info, bar);
            container.appendChild(item);
        });
}

// CALCULATE SAVINGS FOR EACH GOAL
function getGoalSaved(goal) {

    // First, calculate savings linked to this goal
    const linkedSavings = dailySavings.filter(s =>
        s.goalId !== null &&
        s.goalId !== undefined &&
        String(s.goalId) === String(goal.id)
    );

    if (linkedSavings.length > 0) {
        return linkedSavings.reduce(
            (sum, s) => sum + Number(s.amount || 0), 0
        );
    }

    // Fallback to the saved amount in the goal
    return Number(goal.saved || 0);
}

// SAVINGS GOALS PROGRESS
function displayGoals() {
    const container = document.getElementById("savingsBreakdown");
    container.innerHTML = "";

    if (savingsGoals.length === 0) {
        container.innerHTML =
            '<p class="empty-message">No savings goals yet.</p>';
        return;
    }

    savingsGoals.forEach(goal => {
        const saved = getGoalSaved(goal);
        const target = Number(goal.target) || 0;

        const percentage = target > 0
            ? Math.min(saved / target * 100, 100)
            : 0;

        const item = document.createElement("div");
        item.className = "goal-item";

        const info = document.createElement("div");
        info.className = "goal-info";

        const name = document.createElement("span");
        name.textContent = goal.name;

        const amount = document.createElement("span");
        amount.textContent = `${peso(saved)} / ${peso(target)}`;

        info.append(name, amount);

        const bar = document.createElement("div");
        bar.className = "progress-bar";

        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = percentage + "%";

        bar.appendChild(fill);

        const status = document.createElement("small");
        status.textContent = percentage >= 100
            ? "Goal completed!"
            : percentage.toFixed(1) + "% completed";

        item.append(info, bar, status);
        container.appendChild(item);
    });
}

// TRANSACTION HISTORY
function displayTransactions(selected) {
    const tbody = document.getElementById("reportTransactions");
    tbody.innerHTML = "";

    const monthlySavings = dailySavings.filter(s =>
        isInSelectedMonth(s.date)
    );

    if (selected.length === 0 && monthlySavings.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No transactions this month.
                </td>
            </tr>
        `;
        return;
    }

    [...selected].reverse().forEach(t => {
        const isIncome = String(t.type).toLowerCase() === "income";

        const row = document.createElement("tr");

        const values = [
            t.date || "",
            t.description || "",
            t.category || "",
            isIncome ? "Allowance / Income" : "Expense",
            (isIncome ? "+" : "-") + peso(t.amount)
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 4) {
                cell.className = isIncome ? "income" : "expense";
            }

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });

    monthlySavings.forEach(s => {
        const row = document.createElement("tr");

        const values = [
            s.date,
            "Savings contribution",
            "Savings",
            "Savings",
            "-" + peso(s.amount)
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 4) {
                cell.className = "expense";
            }

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}

// REFRESH REPORTS
monthFilter.addEventListener("change", updateReports);

window.addEventListener("pageshow", updateReports);
window.addEventListener("storage", updateReports);

updateReports();
