
// =====================================
// JAYTRACKS - SAVINGS.JS
// =====================================

// LOAD DATA
let dailySavings = JSON.parse(localStorage.getItem("dailySavings")) || [];
let savingsGoals = JSON.parse(localStorage.getItem("savingsGoals")) || [];


// =====================================
// FORMAT PESO
// =====================================

function formatMoney(amount) {
    return Number(amount).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}


// =====================================
// GET TODAY'S DATE
// =====================================

function getToday() {
    const today = new Date();

    return today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");
}


// =====================================
// SAVE DATA
// =====================================

function saveSavingsData() {
    localStorage.setItem("dailySavings", JSON.stringify(dailySavings));
    localStorage.setItem("savingsGoals", JSON.stringify(savingsGoals));
}


// =====================================
// GET SAVINGS LINKED TO A GOAL
// =====================================

function getGoalSaved(goal) {

    const linkedSavings = dailySavings.filter(saving =>
        String(saving.goalId) === String(goal.id)
    );

    const linkedTotal = linkedSavings.reduce(
        (total, saving) => total + Number(saving.amount || 0),
        0
    );

    // Preserve older goal totals that have no linked records
    if (linkedSavings.length === 0) {
        return Number(goal.legacySaved || goal.saved || 0);
    }

    return Number(goal.legacySaved || 0) + linkedTotal;
}


// =====================================
// UPDATE GOAL TOTALS
// =====================================

function syncGoals() {

    savingsGoals.forEach(goal => {

        // Preserve any older saved amount
        const linkedSavings = dailySavings.some(saving =>
            String(saving.goalId) === String(goal.id)
        );

        if (!linkedSavings && !goal.legacySaved && Number(goal.saved) > 0) {
            goal.legacySaved = Number(goal.saved);
        }

        goal.saved = getGoalSaved(goal);
    });
}


// =====================================
// FIND FIRST UNFINISHED GOAL
// =====================================

function getActiveGoal() {

    syncGoals();

    return savingsGoals.find(goal =>
        Number(goal.saved) < Number(goal.target)
    ) || null;
}


// =====================================
// MIGRATE OLD UNASSIGNED SAVINGS
// =====================================

function migrateOldSavings() {

    const migrationDone =
        localStorage.getItem("savingsGoalMigrationV1");

    if (migrationDone === "done") return;

    const activeGoal = getActiveGoal();

    // Wait until a goal exists
    if (!activeGoal) return;

    // Assign old unassigned savings to the current goal
    dailySavings.forEach(saving => {

        if (saving.goalId === null || saving.goalId === undefined) {
            saving.goalId = activeGoal.id;
        }

    });

    syncGoals();

    localStorage.setItem("savingsGoalMigrationV1", "done");

    saveSavingsData();
}


// =====================================
// RECORD DAILY SAVINGS
// =====================================

document.getElementById("dailySavingsForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const amount = Number(document.getElementById("dailyAmount").value);
    const date = document.getElementById("savingDate").value;

    if (!Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter a valid amount and date.");
        return;
    }

    // Find the current unfinished goal
    const activeGoal = getActiveGoal();

    // Save the record
    const newSaving = {
        id: Date.now(),
        amount: amount,
        date: date,
        goalId: activeGoal ? activeGoal.id : null
    };

    dailySavings.push(newSaving);

    syncGoals();
    saveSavingsData();

    // Reset form
    this.reset();

    document.getElementById("dailyAmount").value = 100;
    document.getElementById("savingDate").value = getToday();

    updateSavings();

    if (activeGoal) {
        alert(
            formatMoney(amount) +
            " successfully added to " +
            activeGoal.name + "!"
        );
    } else {
        alert("Savings recorded! Create a new goal to track future savings.");
    }

});


// =====================================
// CREATE SAVINGS GOAL
// =====================================

document.getElementById("savingsForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("goalName").value.trim();
    const target = Number(document.getElementById("goalTarget").value);

    if (!name || !Number.isFinite(target) || target <= 0) {
        alert("Please enter a valid goal name and target amount.");
        return;
    }

    const newGoal = {
        id: Date.now(),
        name: name,
        target: target,
        saved: 0
    };

    savingsGoals.push(newGoal);

    saveSavingsData();

    this.reset();

    updateSavings();

    alert("Your new savings goal has been created!");

});


// =====================================
// DELETE DAILY SAVINGS
// =====================================

function deleteDailySaving(id) {

    if (!confirm("Are you sure you want to delete this savings record?")) {
        return;
    }

    dailySavings = dailySavings.filter(saving =>
        String(saving.id) !== String(id)
    );

    syncGoals();
    saveSavingsData();

    updateSavings();

}


// =====================================
// DELETE SAVINGS GOAL
// =====================================

function deleteGoal(id) {

    if (!confirm(
        "Delete this goal? Its savings records will remain in your history as general savings."
    )) {
        return;
    }

    // Keep savings records but unlink them from the deleted goal
    dailySavings.forEach(saving => {

        if (String(saving.goalId) === String(id)) {
            saving.goalId = null;
        }

    });

    savingsGoals = savingsGoals.filter(goal =>
        String(goal.id) !== String(id)
    );

    syncGoals();
    saveSavingsData();

    updateSavings();

}


// =====================================
// DISPLAY DAILY SAVINGS HISTORY
// =====================================

function displayDailySavings() {

    const list = document.getElementById("dailySavingsList");

    list.innerHTML = "";

    if (dailySavings.length === 0) {

        list.innerHTML = `
            <tr>
                <td colspan="3" class="empty-message">
                    No savings recorded yet.
                </td>
            </tr>
        `;

        return;
    }

    const sortedSavings = [...dailySavings].sort((a, b) =>
        new Date(b.date) - new Date(a.date)
    );

    sortedSavings.forEach(saving => {

        const row = document.createElement("tr");

        const dateCell = document.createElement("td");
        dateCell.textContent = saving.date;

        const amountCell = document.createElement("td");
        amountCell.textContent = formatMoney(saving.amount);
        amountCell.className = "income";

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {
            deleteDailySaving(saving.id);
        });

        actionCell.appendChild(deleteButton);

        row.appendChild(dateCell);
        row.appendChild(amountCell);
        row.appendChild(actionCell);

        list.appendChild(row);

    });

}


// =====================================
// DISPLAY SAVINGS GOALS
// =====================================

function displaySavingsGoals() {

    const list = document.getElementById("savingsList");

    list.innerHTML = "";

    if (savingsGoals.length === 0) {

        list.innerHTML = `
            <p class="empty-message">No savings goals yet.</p>
        `;

        return;
    }

    savingsGoals.forEach(goal => {

        const saved = getGoalSaved(goal);
        const target = Number(goal.target) || 0;

        const percentage = target > 0
            ? Math.min((saved / target) * 100, 100)
            : 0;

        const completed = target > 0 && saved >= target;

        const card = document.createElement("div");
        card.className = "goal-card";

        // Goal name and target
        const header = document.createElement("div");
        header.className = "goal-header";

        const details = document.createElement("div");

        const name = document.createElement("h4");
        name.textContent = goal.name;

        const targetText = document.createElement("small");
        targetText.textContent = "Target: " + formatMoney(saved) + " / " + formatMoney(target);

        details.appendChild(name);
        details.appendChild(targetText);

        const amount = document.createElement("span");
        amount.className = "goal-amount";
        amount.textContent = formatMoney(saved);

        header.appendChild(details);
        header.appendChild(amount);

        // Progress bar
        const progress = document.createElement("div");
        progress.className = "goal-progress";

        const fill = document.createElement("div");
        fill.className = "goal-progress-fill";
        fill.style.width = percentage + "%";

        progress.appendChild(fill);

        // Status
        const status = document.createElement("p");
        status.className = "goal-status";

        if (completed) {
            status.textContent = "Goal Completed!";
            status.classList.add("completed");
        } else {
            status.textContent = percentage.toFixed(1) + "% completed";
        }

        // Delete button
        const actions = document.createElement("div");
        actions.className = "goal-actions";

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete Goal";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {
            deleteGoal(goal.id);
        });

        actions.appendChild(deleteButton);

        card.appendChild(header);
        card.appendChild(progress);
        card.appendChild(status);
        card.appendChild(actions);

        list.appendChild(card);

    });

}


// =====================================
// UPDATE SAVINGS SUMMARY
// =====================================

function updateSavings() {

    syncGoals();

    const totalSaved = dailySavings.reduce(
        (total, saving) => total + Number(saving.amount || 0),
        0
    );

    const totalTarget = savingsGoals.reduce(
        (total, goal) => total + Number(goal.target || 0),
        0
    );

    document.getElementById("totalSaved").textContent =
        formatMoney(totalSaved);

    document.getElementById("totalTarget").textContent =
        formatMoney(totalTarget);

    document.getElementById("goalCount").textContent =
        savingsGoals.length;

    displayDailySavings();
    displaySavingsGoals();

}


// =====================================
// INITIALIZE PAGE
// =====================================

function initializeSavings() {

    dailySavings = JSON.parse(localStorage.getItem("dailySavings")) || [];
    savingsGoals = JSON.parse(localStorage.getItem("savingsGoals")) || [];

    migrateOldSavings();

    syncGoals();
    saveSavingsData();

    document.getElementById("dailyAmount").value = 100;
    document.getElementById("savingDate").value = getToday();

    updateSavings();

}


// =====================================
// PAGE EVENTS
// =====================================

window.addEventListener("pageshow", initializeSavings);

window.addEventListener("storage", function() {
    initializeSavings();
});

initializeSavings();
