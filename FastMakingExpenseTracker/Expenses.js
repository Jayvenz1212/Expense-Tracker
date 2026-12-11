
let transactions = [];
let dailySavings = [];

function money(amount) {
    return Number(amount).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}

function loadData() {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];
    dailySavings = JSON.parse(localStorage.getItem("dailySavings")) || [];
}

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

function getBalance() {
    const income = transactions
        .filter(t => String(t.type).toLowerCase() === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
        .filter(t => String(t.type).toLowerCase() === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const savings = dailySavings.reduce(
        (sum, s) => sum + Number(s.amount), 0
    );

    return income - expenses - savings;
}

// SET TODAY'S DATE

function setToday() {
    const today = new Date();
    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    document.getElementById("date").value = localDate;
}

setToday();

// ADD EXPENSE

document.getElementById("expenseForm").addEventListener("submit", function(e) {
    e.preventDefault();

    loadData();

    const description = document.getElementById("description").value.trim();
    const category = document.getElementById("category").value;
    const amount = Number(document.getElementById("amount").value);
    const date = document.getElementById("date").value;

    if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter valid expense details.");
        return;
    }

    const balance = getBalance();

    if (amount > balance) {
        alert("Insufficient balance! Available: " + money(balance));
        return;
    }

    transactions.push({
        id: Date.now(),
        description: description,
        type: "Expense",
        category: category,
        amount: amount,
        date: date
    });

    saveData();
    updatePage();

    this.reset();
    setToday();
});

// DELETE EXPENSE

function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this expense?")) {
        return;
    }

    loadData();

    transactions = transactions.filter(t => String(t.id) !== String(id));

    saveData();
    updatePage();
}

// EDIT EXPENSE

function editExpense(id) {
    loadData();

    const item = transactions.find(
        t => String(t.id) === String(id) &&
             String(t.type).toLowerCase() === "expense"
    );

    if (!item) return;

    const name = prompt("Expense name:", item.description);

    if (name === null || !name.trim()) return;

    const value = prompt("New amount:", item.amount);

    if (value === null) return;

    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    const availableWithoutOld = getBalance() + Number(item.amount);

    if (amount > availableWithoutOld) {
        alert("Insufficient balance.");
        return;
    }

    item.description = name.trim();
    item.amount = amount;

    saveData();
    updatePage();
}

// DISPLAY EXPENSES

function displayExpenses() {
    const list = document.getElementById("expenseList");
    list.innerHTML = "";

    const expenses = transactions.filter(
        t => String(t.type).toLowerCase() === "expense"
    );

    if (!expenses.length) {
        list.innerHTML = `
            <tr>
                <td colspan="5">No expenses recorded yet.</td>
            </tr>
        `;
        return;
    }

    [...expenses].reverse().forEach(item => {
        const row = document.createElement("tr");

        [
            item.description,
            item.category || "Others",
            item.date,
            "-" + money(item.amount)
        ].forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 3) {
                cell.className = "expense-amount";
            }

            row.appendChild(cell);
        });

        const actions = document.createElement("td");

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.className = "edit-btn";
        edit.onclick = () => editExpense(item.id);

        const del = document.createElement("button");
        del.textContent = "Delete";
        del.className = "delete-btn";
        del.onclick = () => deleteTransaction(item.id);

        actions.append(edit, del);
        row.appendChild(actions);

        list.appendChild(row);
    });
}

// UPDATE PAGE

function updatePage() {
    loadData();

    const income = transactions
        .filter(t => String(t.type).toLowerCase() === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
        .filter(t => String(t.type).toLowerCase() === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenseCount = transactions.filter(
        t => String(t.type).toLowerCase() === "expense"
    ).length;

    document.getElementById("availableBalance").textContent =
        money(income - expenses - dailySavings.reduce(
            (sum, s) => sum + Number(s.amount), 0
        ));

    document.getElementById("totalExpenses").textContent =
        money(expenses);

    document.getElementById("expenseCount").textContent =
        expenseCount;

    displayExpenses();
}

// REFRESH WHEN RETURNING TO PAGE

window.addEventListener("pageshow", updatePage);
window.addEventListener("storage", updatePage);

updatePage();
