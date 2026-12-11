let transactions = [];
let savingsGoals = [];
let dailySavings = [];

function formatMoney(amount) {
    return Number(amount).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}

// REFRESH DASHBOARD
function refreshDashboard() {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];
    savingsGoals = JSON.parse(localStorage.getItem("savingsGoals")) || [];
    dailySavings = JSON.parse(localStorage.getItem("dailySavings")) || [];

    updateDashboard();
    displayDailySavings();
    displayDashboardSavings();
}

// UPDATE SUMMARY
function updateDashboard() {

    const incomeTransactions = transactions.filter(t =>
        String(t.type).toLowerCase() === "income"
    );

    // GET ALL ALLOWANCES
    const allowances = incomeTransactions.filter(t =>
        String(t.description).toLowerCase().includes("allowance")
    );

    // CONVERT EACH ALLOWANCE TO DAILY EQUIVALENT
    let dailyIncome = 0;

    allowances.forEach(t => {

        const amount = Number(t.amount) || 0;
        const description = String(t.description).toLowerCase();

        if (description.includes("daily allowance")) {
            dailyIncome += amount;
        }

        else if (description.includes("weekly allowance")) {
            dailyIncome += amount / 7;
        }

        else if (description.includes("monthly allowance")) {
            dailyIncome += amount / 30;
        }
    });

    // EQUIVALENT WEEKLY AND MONTHLY
    const weeklyIncome = dailyIncome * 7;
    const monthlyIncome = dailyIncome * 30;

    // TOTAL ACTUAL INCOME
    const totalIncome = incomeTransactions.reduce(
        (sum, t) => sum + Number(t.amount || 0), 0
    );

    // TOTAL EXPENSES
    const expenses = transactions
        .filter(t => String(t.type).toLowerCase() === "expense")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    // TOTAL SAVINGS
    const savings = dailySavings.reduce(
        (sum, s) => sum + Number(s.amount || 0), 0
    );

    // AVAILABLE BALANCE
    const balance = totalIncome - expenses - savings;

    // SAVINGS RATE
    const savingsRate = totalIncome > 0
        ? (savings / totalIncome) * 100
        : 0;

    // DISPLAY SUMMARY
    document.getElementById("totalBalance").textContent =
        formatMoney(balance);

    document.getElementById("dailyIncome").textContent =
        formatMoney(dailyIncome);

    document.getElementById("weeklyIncome").textContent =
        formatMoney(weeklyIncome);

    document.getElementById("monthlyIncome").textContent =
        formatMoney(monthlyIncome);

    document.getElementById("totalExpenses").textContent =
        formatMoney(expenses);

    document.getElementById("savingsRate").textContent =
        savingsRate.toFixed(1) + "%";

    displayTransactions();
}

// RECENT TRANSACTIONS
function displayTransactions() {

    const list = document.getElementById("transactionList");
    list.innerHTML = "";

    if (!transactions.length) {
        list.innerHTML = "<p>No transactions yet.</p>";
        return;
    }

    [...transactions].reverse().slice(0, 10).forEach(t => {

        const item = document.createElement("div");
        item.className = "transaction";

        const details = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = t.description;

        const info = document.createElement("small");
        info.textContent = t.category + " • " + t.date;

        details.append(name, document.createElement("br"), info);

        const amount = document.createElement("strong");

        const isIncome = String(t.type).toLowerCase() === "income";

        amount.textContent =
            (isIncome ? "+" : "-") + formatMoney(t.amount);

        amount.className = isIncome ? "income" : "expense";

        item.append(details, amount);
        list.appendChild(item);
    });
}

// DAILY SAVINGS
function displayDailySavings() {

    const list = document.getElementById("dashboardDailyList");
    list.innerHTML = "";

    const total = dailySavings.reduce(
        (sum, s) => sum + Number(s.amount || 0), 0
    );

    document.getElementById("dashboardDailyTotal").textContent =
        formatMoney(total);

    if (!dailySavings.length) {
        list.innerHTML = "<p>No savings recorded yet.</p>";
        return;
    }

    [...dailySavings].reverse().slice(0, 5).forEach(s => {

        const item = document.createElement("div");
        item.className = "daily-saving-item";

        const details = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = "Savings";

        const date = document.createElement("small");
        date.textContent = s.date;

        details.append(title, date);

        const amount = document.createElement("span");
        amount.className = "daily-saving-amount";
        amount.textContent = "+" + formatMoney(s.amount);

        item.append(details, amount);
        list.appendChild(item);
    });
}

// SAVINGS GOALS
function displayDashboardSavings() {

    const list = document.getElementById("dashboardSavingsList");
    list.innerHTML = "";

    savingsGoals.forEach(goal => {

        const linkedSavings = dailySavings.filter(s =>
            s.goalId !== null &&
            s.goalId !== undefined &&
            String(s.goalId) === String(goal.id)
        );

        if (linkedSavings.length > 0) {
            goal.saved = Number(goal.legacySaved || 0) +
                linkedSavings.reduce(
                    (sum, s) => sum + Number(s.amount || 0), 0
                );
        }
    });

    const totalSaved = savingsGoals.reduce(
        (sum, g) => sum + Number(g.saved || 0), 0
    );

    const remaining = savingsGoals.reduce(
        (sum, g) => sum + Math.max(
            Number(g.target) - Number(g.saved || 0), 0
        ),
        0
    );

    document.getElementById("dashboardTotalSaved").textContent =
        formatMoney(totalSaved);

    document.getElementById("dashboardRemaining").textContent =
        formatMoney(remaining);

    if (!savingsGoals.length) {
        list.innerHTML = "<p>No savings goals yet.</p>";
        return;
    }

    savingsGoals.forEach(goal => {

        const saved = Number(goal.saved || 0);
        const target = Number(goal.target) || 0;

        const percentage = target > 0
            ? Math.min(saved / target * 100, 100)
            : 0;

        const card = document.createElement("div");
        card.className = "dashboard-goal";

        const info = document.createElement("div");
        info.className = "dashboard-goal-info";

        const name = document.createElement("strong");
        name.textContent = goal.name;

        const amounts = document.createElement("span");
        amounts.textContent =
            formatMoney(saved) + " / " + formatMoney(target);

        info.append(name, amounts);

        const progress = document.createElement("div");
        progress.className = "dashboard-goal-progress";

        const fill = document.createElement("div");
        fill.style.width = percentage + "%";

        progress.appendChild(fill);

        const status = document.createElement("small");
        status.textContent = percentage.toFixed(1) + "% completed";

        card.append(info, progress, status);
        list.appendChild(card);
    });

    localStorage.setItem("savingsGoals", JSON.stringify(savingsGoals));
}

// AUTOMATIC REFRESH
window.addEventListener("pageshow", refreshDashboard);
window.addEventListener("storage", refreshDashboard);

refreshDashboard();