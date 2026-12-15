// Page Paiements, fenêtre d'ajout d'un paiement et fenêtre d'historique.

const paymentDialog = document.getElementById("payment-dialog");
const paymentMonth = document.getElementById("payment-month");
const paymentForm = document.getElementById("payment-form");
const paymentAmount = document.getElementById("payment-amount");
const paymentDate = document.getElementById("payment-date");
const paymentNote = document.getElementById("payment-note");
const monthFilter = document.getElementById("month-filter");
const historyDialog = document.getElementById("history-dialog");

// Nombre de mois que l'on peut payer à l'avance.
const ADVANCE_MONTHS = 3;

// Identifiant de l'élève dont on enregistre le paiement.
let payingStudentId = null;

function initPayments() {
  monthFilter.addEventListener("change", renderPayments);
  paymentForm.addEventListener("submit", savePayment);
  document.getElementById("payment-cancel").addEventListener("click", function () {
    paymentDialog.close();
  });
  document.getElementById("history-close").addEventListener("click", function () {
    historyDialog.close();
  });
}

// ---------- Ajout d'un paiement ----------

// Remplit la liste des mois et choisit un mois qui reste à payer.
function fillPaymentMonths(student, wantedMonth) {
  const startMonth = getMonth(student.startDate);
  const currentMonth = getCurrentMonth();
  const lastMonth = addMonths(startMonth > currentMonth ? startMonth : currentMonth, ADVANCE_MONTHS);
  const months = getStudentMonths(student, lastMonth);

  const options = months.map(function (month) {
    const remaining = getRemainingForMonth(student, month);
    const state = remaining > 0 ? "reste " + formatAmount(remaining) : "payé";
    return createMonthOption(month, formatMonth(month) + " (" + state + ")");
  });
  paymentMonth.replaceChildren(...options);

  const unpaidMonths = months.filter(function (month) {
    return getRemainingForMonth(student, month) > 0;
  });
  if (unpaidMonths.includes(wantedMonth) || unpaidMonths.length === 0) {
    paymentMonth.value = months.includes(wantedMonth) ? wantedMonth : months[months.length - 1];
  } else {
    paymentMonth.value = unpaidMonths[0];
  }
}

function openPaymentDialog(student, month) {
  payingStudentId = student.id;
  clearForm(paymentForm);
  fillPaymentMonths(student, month);
  paymentDate.value = getToday();
  document.getElementById("payment-info").textContent = student.name;
  paymentDialog.showModal();
}

function isPaymentFormValid() {
  const amountIsValid = checkAmount(paymentAmount);
  const dateIsValid = checkRequired(paymentDate, "Choisissez une date valide.");
  return amountIsValid && dateIsValid;
}

function savePayment(event) {
  event.preventDefault();

  if (!isPaymentFormValid()) {
    focusFirstError(paymentForm);
    return;
  }

  const student = findStudent(payingStudentId);
  if (!student) {
    // L'élève a pu être supprimé dans un autre onglet.
    paymentDialog.close();
    refreshApp();
    showMessage("Cet élève n'existe plus. Le paiement n'a pas été enregistré.");
    return;
  }

  const amount = readAmount(paymentAmount);
  const remaining = getRemainingForMonth(student, paymentMonth.value);
  if (amount > remaining) {
    const question = "Ce paiement de " + formatAmount(amount) +
      " dépasse le reste à payer pour " + formatMonth(paymentMonth.value) +
      " (" + formatAmount(remaining) + "). Enregistrer quand même ?";
    if (!confirm(question)) {
      return;
    }
  }

  student.payments.push({
    id: createId(),
    month: paymentMonth.value,
    amount: amount,
    date: paymentDate.value,
    note: paymentNote.value.trim()
  });

  if (updateItem(STUDENTS_KEY, student)) {
    paymentDialog.close();
    refreshApp();
    showMessage("Paiement enregistré.");
  }
}

// ---------- Historique ----------

function openHistoryDialog(student) {
  const items = sortByNewest(student.payments).map(function (payment) {
    const details = createElement("div", "Mois : " + formatMonth(payment.month));
    details.append(createElement("p", "Payé le " + formatDate(payment.date), "details"));
    if (payment.note) {
      details.append(createElement("p", payment.note, "details"));
    }

    const item = document.createElement("li");
    item.append(details, createElement("span", formatAmount(payment.amount), "amount"));
    return item;
  });

  document.getElementById("history-title").textContent = "Historique : " + student.name;
  document.getElementById("history-list").replaceChildren(...items);
  document.getElementById("history-empty").hidden = items.length > 0;
  historyDialog.showModal();
}

// ---------- Page Paiements ----------

// Propose les mois depuis le premier cours, en gardant le mois déjà choisi.
function fillMonthFilter(students) {
  const currentMonth = getCurrentMonth();
  const selectedMonth = monthFilter.value || currentMonth;

  let firstMonth = currentMonth;
  for (const student of students) {
    const startMonth = getMonth(student.startDate);
    if (startMonth < firstMonth) {
      firstMonth = startMonth;
    }
  }

  monthFilter.replaceChildren();
  let month = addMonths(currentMonth, ADVANCE_MONTHS);
  while (month >= firstMonth) {
    monthFilter.append(createMonthOption(month, formatMonth(month)));
    month = addMonths(month, -1);
  }

  monthFilter.value = selectedMonth;
  if (monthFilter.value === "") {
    monthFilter.value = currentMonth;
  }
}

function renderPayments() {
  const students = loadStudents();
  fillMonthFilter(students);
  renderPaymentGroup("pending", STATUS_PENDING, students);
  renderPaymentGroup("partial", STATUS_PARTIAL, students);
  renderPaymentGroup("paid", STATUS_PAID, students);
}

// groupName est le début des identifiants HTML : pending, partial ou paid.
function renderPaymentGroup(groupName, status, students) {
  const month = monthFilter.value;
  const group = students.filter(function (student) {
    return getMonthStatus(student, month) === status;
  });

  let total = 0;
  for (const student of group) {
    total += status === STATUS_PAID
      ? getPaidForMonth(student, month)
      : getRemainingForMonth(student, month);
  }

  const cards = group.map(function (student) {
    return createStudentCard(student, month);
  });

  document.getElementById(groupName + "-total").textContent =
    formatAmount(roundAmount(total)) + (status === STATUS_PAID ? " reçus" : " à recevoir");
  document.getElementById(groupName + "-list").replaceChildren(...cards);
  document.getElementById(groupName + "-empty").hidden = group.length > 0;
}
