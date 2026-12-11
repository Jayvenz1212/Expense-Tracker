
// LOAD TRANSACTIONS
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

// FORMAT PESO
function formatMoney(amount) {
    return Number(amount).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}

// GET TODAY'S DATE
function getToday() {
    const today = new Date();

    return today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");
}

// SAVE TRANSACTIONS
function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

// ADD ALLOWANCE
document.getElementById("incomeForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const type = document.getElementById("allowanceType").value;
    const amount = Number(document.getElementById("incomeAmount").value);
    const date = document.getElementById("incomeDate").value;

    if (!Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter a valid allowance amount and date.");
        return;
    }

    const allowance = {
        id: Date.now(),
        description: type,
        category: "Allowance",
        amount: amount,
        date: date,
        type: "income"
    };

    transactions.push(allowance);

    saveTransactions();

    this.reset();
    document.getElementById("incomeDate").value = getToday();

    updateIncome();

    alert("Allowance added successfully!");
});

// DELETE ALLOWANCE
function deleteIncome(id) {
    if (!confirm("Are you sure you want to delete this allowance?")) {
        return;
    }

    transactions = transactions.filter(t =>
        !(t.id === id && String(t.type).toLowerCase() === "income")
    );

    saveTransactions();
    updateIncome();
}

// UPDATE SUMMARY
function updateIncome() {
    const incomeTransactions = transactions.filter(
        t => String(t.type).toLowerCase() === "income"
    );

    const totalIncome = incomeTransactions.reduce(
        (sum, t) => sum + Number(t.amount || 0), 0
    );

    const today = new Date();

    const monthlyIncome = incomeTransactions
        .filter(t => {
            const date = new Date(t.date + "T00:00:00");

            return date.getMonth() === today.getMonth() &&
                   date.getFullYear() === today.getFullYear();
        })
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    document.getElementById("totalIncome").textContent =
        formatMoney(totalIncome);

    document.getElementById("monthlyIncome").textContent =
        formatMoney(monthlyIncome);

    document.getElementById("incomeCount").textContent =
        incomeTransactions.length;

    displayIncome();
}

// DISPLAY ALLOWANCE HISTORY
function displayIncome() {
    const list = document.getElementById("incomeList");

    list.innerHTML = "";

    const incomeTransactions = transactions
        .filter(t => String(t.type).toLowerCase() === "income")
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (incomeTransactions.length === 0) {
        list.innerHTML = `
            <tr>
                <td colspan="4" class="empty-message">
                    No allowance records yet.
                </td>
            </tr>
        `;
        return;
    }

    incomeTransactions.forEach(income => {
        const row = document.createElement("tr");

        const sourceCell = document.createElement("td");
        sourceCell.textContent = income.description || "Allowance";

        const dateCell = document.createElement("td");
        dateCell.textContent = income.date;

        const amountCell = document.createElement("td");
        amountCell.textContent = "+" + formatMoney(income.amount);
        amountCell.className = "income";

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {
            deleteIncome(income.id);
        });

        actionCell.appendChild(deleteButton);

        row.append(
            sourceCell,
            dateCell,
            amountCell,
            actionCell
        );

        list.appendChild(row);
    });
}

// REFRESH WHEN PAGE OPENS
function refreshIncome() {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];

    document.getElementById("incomeDate").value = getToday();

    updateIncome();
}

window.addEventListener("pageshow", refreshIncome);
window.addEventListener("storage", refreshIncome);

refreshIncome();
