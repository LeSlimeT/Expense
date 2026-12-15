// Calculs financiers. Ces fonctions ne touchent ni à la page ni à LocalStorage.

const STATUS_PAID = "Payé";
const STATUS_PARTIAL = "Partiellement payé";
const STATUS_PENDING = "En attente";
const STATUS_INACTIVE = "Pas de cours";

// Arrondit à 2 décimales, car en JavaScript 0.1 + 0.2 donne 0.30000000000000004.
function roundAmount(amount) {
  return Math.round(amount * 100) / 100;
}

function sumAmounts(list) {
  let total = 0;
  for (const item of list) {
    total += item.amount;
  }
  return roundAmount(total);
}

// Total de tous les paiements reçus, tous mois confondus.
function getPaidAmount(student) {
  return sumAmounts(student.payments);
}

// ---------- Mois ----------
// Un mois est un texte comme "2026-03". Deux mois se comparent donc avec < et >.

function getMonth(date) {
  return date.slice(0, 7);
}

function addMonths(month, count) {
  const parts = month.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1 + count, 1);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

// Mois de cours de l'élève, du début jusqu'à lastMonth ou jusqu'à la fin des cours.
function getStudentMonths(student, lastMonth) {
  const months = [];
  let month = getMonth(student.startDate);
  while (month <= lastMonth && isActiveMonth(student, month)) {
    months.push(month);
    month = addMonths(month, 1);
  }
  return months;
}

function isActiveMonth(student, month) {
  const hasStarted = month >= getMonth(student.startDate);
  const isFinished = student.endDate !== "" && month > getMonth(student.endDate);
  return hasStarted && !isFinished;
}

// ---------- Paiement d'un mois ----------

// student.rates contient les tarifs successifs, du plus ancien au plus récent.
// On garde le dernier tarif qui a commencé avant ou pendant le mois demandé.
function getMonthlyAmount(student, month) {
  let amount = student.rates[0].amount;
  for (const rate of student.rates) {
    if (rate.month <= month) {
      amount = rate.amount;
    }
  }
  return amount;
}

function getPaidForMonth(student, month) {
  return sumAmounts(student.payments.filter(function (payment) {
    return payment.month === month;
  }));
}

// Le reste à payer ne descend jamais sous zéro, même si l'élève a trop payé.
function getRemainingForMonth(student, month) {
  if (!isActiveMonth(student, month)) {
    return 0;
  }
  return Math.max(0, roundAmount(getMonthlyAmount(student, month) - getPaidForMonth(student, month)));
}

// Total impayé depuis le début des cours jusqu'à lastMonth inclus.
function getTotalRemaining(student, lastMonth) {
  let total = 0;
  for (const month of getStudentMonths(student, lastMonth)) {
    total += getRemainingForMonth(student, month);
  }
  return roundAmount(total);
}

function getMonthStatus(student, month) {
  if (!isActiveMonth(student, month)) {
    return STATUS_INACTIVE;
  }
  if (getRemainingForMonth(student, month) === 0) {
    return STATUS_PAID;
  }
  if (getPaidForMonth(student, month) > 0) {
    return STATUS_PARTIAL;
  }
  return STATUS_PENDING;
}

// ---------- Totaux ----------

// Les mois impayés sont comptés jusqu'à currentMonth inclus.
function calculateTotals(transactions, students, currentMonth) {
  let income = 0;
  let expense = 0;
  let received = 0;
  let pending = 0;

  for (const transaction of transactions) {
    if (transaction.type === "revenu") {
      income += transaction.amount;
    } else {
      expense += transaction.amount;
    }
  }

  for (const student of students) {
    received += getPaidAmount(student);
    pending += getTotalRemaining(student, currentMonth);
  }

  // Un paiement d'élève est un revenu : il compte dans les revenus et dans le solde.
  income += received;

  return {
    income: roundAmount(income),
    expense: roundAmount(expense),
    balance: roundAmount(income - expense),
    received: roundAmount(received),
    pending: roundAmount(pending)
  };
}
