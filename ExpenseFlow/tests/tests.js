// Vérifie les calculs financiers. Ouvrir tests.html pour lancer les tests.

let testCount = 0;
let failureCount = 0;

function checkEqual(name, actual, expected) {
  testCount++;
  if (actual !== expected) {
    failureCount++;
    const item = document.createElement("li");
    item.textContent = name + " : attendu " + expected + ", obtenu " + actual;
    document.getElementById("failures").append(item);
  }
}

// Élève à 100 par mois depuis octobre. payments : liste de [mois, montant].
function createStudent(payments) {
  return {
    startDate: "2026-10-15",
    endDate: "",
    rates: [{ month: "2026-10", amount: 100 }],
    payments: payments.map(function (payment) {
      return { month: payment[0], amount: payment[1] };
    })
  };
}

checkEqual("Passage à l'année suivante", addMonths("2026-12", 1), "2027-01");
checkEqual("Retour à l'année précédente", addMonths("2026-01", -1), "2025-12");

const student = createStudent([["2026-10", 100], ["2026-11", 40]]);
checkEqual("Mois payé", getMonthStatus(student, "2026-10"), STATUS_PAID);
checkEqual("Mois partiel", getMonthStatus(student, "2026-11"), STATUS_PARTIAL);
checkEqual("Nouveau mois en attente", getMonthStatus(student, "2026-12"), STATUS_PENDING);
checkEqual("Avant le début des cours", getMonthStatus(student, "2026-09"), STATUS_INACTIVE);
checkEqual("Reste du mois", getRemainingForMonth(student, "2026-11"), 60);
checkEqual("Impayé cumulé", getTotalRemaining(student, "2026-12"), 160);

const decimalStudent = createStudent([["2026-10", 33.3], ["2026-10", 66.7]]);
checkEqual("Paiement en deux fois avec décimales", getMonthStatus(decimalStudent, "2026-10"), STATUS_PAID);

// Un trop-payé ne réduit pas les autres mois.
const overpaidStudent = createStudent([["2026-10", 120]]);
checkEqual("Trop-payé : reste à zéro", getRemainingForMonth(overpaidStudent, "2026-10"), 0);
checkEqual("Trop-payé : mois suivant dû", getTotalRemaining(overpaidStudent, "2026-11"), 100);

const finishedStudent = createStudent([]);
finishedStudent.endDate = "2026-11-10";
checkEqual("Rien n'est dû après la fin des cours", getTotalRemaining(finishedStudent, "2027-03"), 200);

const newRateStudent = createStudent([["2026-10", 100]]);
newRateStudent.rates.push({ month: "2026-11", amount: 150 });
checkEqual("Ancien tarif pour le passé", getMonthStatus(newRateStudent, "2026-10"), STATUS_PAID);
checkEqual("Nouveau tarif ensuite", getRemainingForMonth(newRateStudent, "2026-11"), 150);

const totals = calculateTotals(
  [{ type: "revenu", amount: 500 }, { type: "depense", amount: 120.5 }],
  [student, overpaidStudent],
  "2026-12"
);
checkEqual("Paiements reçus", totals.received, 260);
checkEqual("Paiements en attente", totals.pending, 360);
checkEqual("Total des revenus", totals.income, 760);
checkEqual("Total des dépenses", totals.expense, 120.5);
checkEqual("Solde", totals.balance, 639.5);

document.getElementById("result").textContent =
  (testCount - failureCount) + " tests réussis sur " + testCount;
