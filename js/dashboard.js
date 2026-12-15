// Tableau de bord : chiffres clés, transactions récentes et résumé des élèves.

const RECENT_COUNT = 5;

function renderDashboard() {
  const transactions = loadList(TRANSACTIONS_KEY);
  const students = loadStudents();

  renderTotals(transactions, students);
  renderRecentTransactions(transactions);
  renderStudentSummary(students);
}

function renderTotals(transactions, students) {
  const totals = calculateTotals(transactions, students, getCurrentMonth());

  document.getElementById("balance").textContent = formatAmount(totals.balance);
  document.getElementById("total-income").textContent = formatAmount(totals.income);
  document.getElementById("total-expense").textContent = formatAmount(totals.expense);
  document.getElementById("total-received").textContent = formatAmount(totals.received);
  document.getElementById("total-pending").textContent = formatAmount(totals.pending);
  document.getElementById("transaction-count").textContent = transactions.length;
}

function renderRecentTransactions(transactions) {
  const recent = sortByNewest(transactions).slice(0, RECENT_COUNT);

  const items = recent.map(function (transaction) {
    const details = createElement("div", transaction.description);
    details.append(
      createElement("p", formatDate(transaction.date) + ", " + transaction.category, "details")
    );

    const item = document.createElement("li");
    item.append(details, createTransactionAmount(transaction));
    return item;
  });

  document.getElementById("recent-transactions").replaceChildren(...items);
  document.getElementById("recent-empty").hidden = items.length > 0;
}

// Une ligne par statut, avec le nombre d'élèves concernés ce mois-ci.
function renderStudentSummary(students) {
  const currentMonth = getCurrentMonth();
  document.getElementById("summary-month").textContent = "Pour " + formatMonth(currentMonth);

  const items = [STATUS_PENDING, STATUS_PARTIAL, STATUS_PAID].map(function (status) {
    const count = students.filter(function (student) {
      return getMonthStatus(student, currentMonth) === status;
    }).length;

    const item = document.createElement("li");
    item.append(
      createStatusBadge(status),
      createElement("span", count + (count > 1 ? " élèves" : " élève"))
    );
    return item;
  });

  const summary = document.getElementById("student-summary");
  summary.replaceChildren(...items);
  summary.hidden = students.length === 0;
  document.getElementById("summary-empty").hidden = students.length > 0;
}
