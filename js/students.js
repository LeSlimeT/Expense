// Page Élèves : formulaire et liste des élèves.

const studentForm = document.getElementById("student-form");
const studentName = document.getElementById("student-name");
const studentPhone = document.getElementById("student-phone");
const studentAmount = document.getElementById("student-amount");
const studentAmountScope = document.getElementById("student-amount-scope");
const studentStart = document.getElementById("student-start");
const studentEnd = document.getElementById("student-end");
const studentCourse = document.getElementById("student-course");

// Identifiant de l'élève en cours de modification, ou null pour un ajout.
let editedStudentId = null;

function initStudents() {
  resetStudentForm();
  studentForm.addEventListener("submit", saveStudent);
  document.getElementById("student-cancel").addEventListener("click", resetStudentForm);
}

// ---------- Lecture ----------

function loadStudents() {
  return loadList(STUDENTS_KEY).map(upgradeStudent);
}

// La première version enregistrait un seul montant, sans notion de mois.
// On complète ces anciennes fiches : le montant devient le tarif mensuel.
function upgradeStudent(student) {
  if (student.rates) {
    return student;
  }

  // L'identifiant commence par la date de création de la fiche.
  let startDate = toDateText(new Date(Number(student.id.split("-")[0])));
  const payments = student.payments.map(function (payment) {
    if (payment.date < startDate) {
      startDate = payment.date;
    }
    return { ...payment, month: getMonth(payment.date) };
  });

  return {
    id: student.id,
    name: student.name,
    phone: student.phone,
    course: student.course,
    startDate: startDate,
    endDate: "",
    rates: [{ month: getMonth(startDate), amount: student.agreedAmount }],
    payments: payments
  };
}

function findStudent(id) {
  return loadStudents().find(function (student) {
    return student.id === id;
  });
}

// ---------- Formulaire ----------

function resetStudentForm() {
  editedStudentId = null;
  clearForm(studentForm);
  studentStart.value = getToday();
  document.getElementById("student-scope-field").hidden = true;
  document.getElementById("student-form-title").textContent = "Ajouter un élève";
  document.getElementById("student-submit").textContent = "Ajouter l'élève";
  document.getElementById("student-cancel").hidden = true;
}

function isStudentFormValid() {
  const nameIsValid = checkRequired(studentName, "Entrez le nom de l'élève.");
  const amountIsValid = checkAmount(studentAmount);
  // Les limites évitent une faute de frappe sur l'année, comme 0202 au lieu de 2022.
  const startIsValid = checkField(
    studentStart,
    studentStart.value >= "2000-01-01" && studentStart.value <= "2099-12-31",
    "Choisissez une date entre 2000 et 2099."
  );
  // badInput est vrai quand la date est commencée mais incomplète.
  const endIsValid = checkField(
    studentEnd,
    !studentEnd.validity.badInput && (studentEnd.value === "" || studentEnd.value >= studentStart.value),
    "La fin des cours doit être une date valide, après le début."
  );
  return nameIsValid && amountIsValid && startIsValid && endIsValid;
}

// Renvoie la liste des tarifs après l'enregistrement du formulaire.
function getUpdatedRates(existingStudent) {
  const amount = readAmount(studentAmount);
  const startMonth = getMonth(studentStart.value);

  if (!existingStudent || studentAmountScope.value === "all") {
    return [{ month: startMonth, amount: amount }];
  }

  const currentMonth = getCurrentMonth();
  const changeMonth = currentMonth > startMonth ? currentMonth : startMonth;
  if (getMonthlyAmount(existingStudent, changeMonth) === amount) {
    return existingStudent.rates;
  }

  // Les anciens tarifs restent valables pour les mois passés.
  const pastRates = existingStudent.rates.filter(function (rate) {
    return rate.month < changeMonth;
  });
  return pastRates.concat({ month: changeMonth, amount: amount });
}

function saveStudent(event) {
  event.preventDefault();

  if (!isStudentFormValid()) {
    focusFirstError(studentForm);
    return;
  }

  // En modification, on relit l'élève pour garder ses paiements.
  const existingStudent = findStudent(editedStudentId);
  const student = {
    id: existingStudent ? existingStudent.id : createId(),
    name: studentName.value.trim(),
    phone: studentPhone.value.trim(),
    course: studentCourse.value.trim(),
    startDate: studentStart.value,
    endDate: studentEnd.value,
    rates: getUpdatedRates(existingStudent),
    payments: existingStudent ? existingStudent.payments : []
  };

  const currentMonth = getCurrentMonth();
  const paidAmount = getPaidForMonth(student, currentMonth);
  if (paidAmount > getMonthlyAmount(student, currentMonth)) {
    const question = "Cet élève a déjà payé " + formatAmount(paidAmount) +
      " ce mois-ci, soit plus que le nouveau montant. Enregistrer quand même ?";
    if (!confirm(question)) {
      return;
    }
  }

  const isSaved = existingStudent
    ? updateItem(STUDENTS_KEY, student)
    : addItem(STUDENTS_KEY, student);

  if (isSaved) {
    resetStudentForm();
    refreshApp();
    showMessage(existingStudent ? "Élève modifié." : "Élève ajouté.");
  }
}

function startEditingStudent(student) {
  resetStudentForm();
  editedStudentId = student.id;

  studentName.value = student.name;
  studentPhone.value = student.phone;
  studentAmount.value = getMonthlyAmount(student, getCurrentMonth());
  studentStart.value = student.startDate;
  studentEnd.value = student.endDate;
  document.getElementById("student-scope-field").hidden = false;
  studentCourse.value = student.course;

  document.getElementById("student-form-title").textContent = "Modifier l'élève";
  document.getElementById("student-submit").textContent = "Enregistrer les modifications";
  document.getElementById("student-cancel").hidden = false;
  studentForm.scrollIntoView();
  studentName.focus();
}

function removeStudent(student) {
  let question = "Supprimer l'élève « " + student.name + " » ?";
  if (student.payments.length > 0) {
    question += " Ses paiements (" + formatAmount(getPaidAmount(student)) +
      ") seront aussi supprimés et retirés du solde." +
      " S'il arrête les cours, indiquez plutôt une date de fin dans sa fiche.";
  }
  if (!confirm(question)) {
    return;
  }

  if (deleteItem(STUDENTS_KEY, student.id)) {
    if (editedStudentId === student.id) {
      resetStudentForm();
    }
    refreshApp();
    showMessage("Élève supprimé.");
  }
}

// ---------- Liste ----------

function renderStudents() {
  const students = loadStudents();
  const currentMonth = getCurrentMonth();
  document.getElementById("student-month").textContent = "Situation : " + formatMonth(currentMonth);

  const cards = students.map(function (student) {
    const card = createStudentCard(student, currentMonth);
    card.querySelector(".actions").append(
      createButton("Modifier", "Modifier " + student.name, "", function () {
        startEditingStudent(student);
      }),
      createButton("Supprimer", "Supprimer " + student.name, "button-danger", function () {
        removeStudent(student);
      })
    );
    return card;
  });

  document.getElementById("student-list").replaceChildren(...cards);
  document.getElementById("student-empty").hidden = students.length > 0;
}

function createStatusBadge(status) {
  const classNames = {
    [STATUS_PAID]: "badge badge-paid",
    [STATUS_PARTIAL]: "badge badge-partial",
    [STATUS_PENDING]: "badge badge-pending",
    [STATUS_INACTIVE]: "badge badge-inactive"
  };
  return createElement("span", status, classNames[status]);
}

function createAmountBlock(label, amount) {
  const block = document.createElement("div");
  block.append(
    createElement("dt", label),
    createElement("dd", formatAmount(amount), "amount")
  );
  return block;
}

// Fiche d'un élève pour un mois donné, utilisée sur les pages Élèves et Paiements.
function createStudentCard(student, month) {
  const header = createElement("div", "", "student-header");
  header.append(
    createElement("h3", student.name),
    createStatusBadge(getMonthStatus(student, month))
  );

  const card = document.createElement("li");
  card.append(header);
  if (student.course) {
    card.append(createElement("p", student.course, "details"));
  }
  if (student.phone) {
    card.append(createElement("p", student.phone, "details"));
  }

  const amounts = createElement("dl", "", "student-amounts");
  amounts.append(
    createAmountBlock("Convenu par mois", getMonthlyAmount(student, month)),
    createAmountBlock("Payé", getPaidForMonth(student, month)),
    createAmountBlock("Reste à payer", getRemainingForMonth(student, month))
  );
  card.append(amounts);

  const lateAmount = getTotalRemaining(student, addMonths(month, -1));
  if (lateAmount > 0) {
    card.append(createElement("p", "Impayé des mois précédents : " + formatAmount(lateAmount), "late"));
  }

  const actions = createElement("div", "", "actions");
  actions.append(
    createButton("Enregistrer un paiement", "Enregistrer un paiement de " + student.name, "", function () {
      openPaymentDialog(student, month);
    }),
    createButton("Historique", "Historique des paiements de " + student.name, "", function () {
      openHistoryDialog(student);
    })
  );

  card.append(actions);
  return card;
}
