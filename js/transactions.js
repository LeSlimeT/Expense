// Page Transactions : formulaire, liste, recherche et filtres.

const CATEGORIES = {
  revenu: ["Salaire", "Vente", "Cadeau", "Remboursement", "Autre"],
  depense: ["Alimentation", "Logement", "Transport", "Santé", "Études", "Loisirs", "Autre"]
};

const transactionForm = document.getElementById("transaction-form");
const transactionType = document.getElementById("transaction-type");
const transactionDescription = document.getElementById("transaction-description");
const transactionAmount = document.getElementById("transaction-amount");
const transactionCategory = document.getElementById("transaction-category");
const transactionDate = document.getElementById("transaction-date");
const transactionNote = document.getElementById("transaction-note");

const filterSearch = document.getElementById("filter-search");
const filterType = document.getElementById("filter-type");
const filterCategory = document.getElementById("filter-category");

// Identifiant de la transaction en cours de modification, ou null pour un ajout.
let editedTransactionId = null;

function initTransactions() {
  fillFilterCategories();
  resetTransactionForm();

  transactionForm.addEventListener("submit", saveTransaction);
  transactionType.addEventListener("change", fillFormCategories);
  document.getElementById("transaction-cancel").addEventListener("click", resetTransactionForm);

  filterSearch.addEventListener("input", renderTransactions);
  filterType.addEventListener("change", renderTransactions);
  filterCategory.addEventListener("change", renderTransactions);
}

// ---------- Catégories ----------

function addCategoryOptions(select, categories) {
  for (const category of categories) {
    select.append(createElement("option", category));
  }
}

// Le choix des catégories dépend du type : revenu ou dépense.
function fillFormCategories() {
  transactionCategory.replaceChildren();
  addCategoryOptions(transactionCategory, CATEGORIES[transactionType.value]);
}

function fillFilterCategories() {
  // Set retire les doublons (« Autre » existe dans les deux listes).
  const allCategories = new Set(CATEGORIES.revenu.concat(CATEGORIES.depense));
  addCategoryOptions(filterCategory, allCategories);
}

// ---------- Formulaire ----------

function resetTransactionForm() {
  editedTransactionId = null;
  clearForm(transactionForm);
  fillFormCategories();
  transactionDate.value = getToday();
  document.getElementById("transaction-form-title").textContent = "Ajouter une transaction";
  document.getElementById("transaction-submit").textContent = "Ajouter la transaction";
  document.getElementById("transaction-cancel").hidden = true;
}

function isTransactionFormValid() {
  const descriptionIsValid = checkRequired(transactionDescription, "Entrez une description.");
  const amountIsValid = checkAmount(transactionAmount);
  const dateIsValid = checkRequired(transactionDate, "Choisissez une date valide.");
  return descriptionIsValid && amountIsValid && dateIsValid;
}

function saveTransaction(event) {
  event.preventDefault();

  if (!isTransactionFormValid()) {
    focusFirstError(transactionForm);
    return;
  }

  const isEditing = editedTransactionId !== null;
  const transaction = {
    id: isEditing ? editedTransactionId : createId(),
    type: transactionType.value,
    description: transactionDescription.value.trim(),
    amount: readAmount(transactionAmount),
    category: transactionCategory.value,
    date: transactionDate.value,
    note: transactionNote.value.trim()
  };

  const isSaved = isEditing
    ? updateItem(TRANSACTIONS_KEY, transaction)
    : addItem(TRANSACTIONS_KEY, transaction);

  if (isSaved) {
    resetTransactionForm();
    refreshApp();
    showMessage(isEditing ? "Transaction modifiée." : "Transaction ajoutée.");
  }
}

function startEditingTransaction(transaction) {
  resetTransactionForm();
  editedTransactionId = transaction.id;

  transactionType.value = transaction.type;
  fillFormCategories();
  transactionDescription.value = transaction.description;
  transactionAmount.value = transaction.amount;
  transactionCategory.value = transaction.category;
  transactionDate.value = transaction.date;
  transactionNote.value = transaction.note;

  document.getElementById("transaction-form-title").textContent = "Modifier la transaction";
  document.getElementById("transaction-submit").textContent = "Enregistrer les modifications";
  document.getElementById("transaction-cancel").hidden = false;
  transactionForm.scrollIntoView();
  transactionDescription.focus();
}

function removeTransaction(transaction) {
  if (!confirm("Supprimer la transaction « " + transaction.description + " » ?")) {
    return;
  }

  if (deleteItem(TRANSACTIONS_KEY, transaction.id)) {
    if (editedTransactionId === transaction.id) {
      resetTransactionForm();
    }
    refreshApp();
    showMessage("Transaction supprimée.");
  }
}

// ---------- Liste ----------

function filterTransactions(transactions) {
  const search = filterSearch.value.trim().toLowerCase();

  return transactions.filter(function (transaction) {
    const matchesSearch = transaction.description.toLowerCase().includes(search);
    const matchesType = filterType.value === "" || transaction.type === filterType.value;
    const matchesCategory = filterCategory.value === "" || transaction.category === filterCategory.value;
    return matchesSearch && matchesType && matchesCategory;
  });
}

function renderTransactions() {
  const allTransactions = loadList(TRANSACTIONS_KEY);
  const visibleTransactions = sortByNewest(filterTransactions(allTransactions));

  const rows = visibleTransactions.map(createTransactionRow);
  document.getElementById("transaction-rows").replaceChildren(...rows);

  const isEmpty = visibleTransactions.length === 0;
  const emptyMessage = document.getElementById("transaction-empty");
  document.getElementById("transaction-table").hidden = isEmpty;
  emptyMessage.hidden = !isEmpty;
  emptyMessage.textContent = allTransactions.length === 0
    ? "Aucune transaction pour le moment. Remplissez le formulaire pour ajouter la première."
    : "Aucune transaction ne correspond à votre recherche ou à vos filtres.";
}

// label sert de libellé sur téléphone, où l'en-tête du tableau est caché.
function createCell(label, content, className) {
  const cell = createElement("td", "", className);
  cell.dataset.label = label;
  cell.append(content);
  return cell;
}

function createTransactionRow(transaction) {
  const description = createElement("div", transaction.description);
  if (transaction.note) {
    description.append(createElement("p", transaction.note, "details"));
  }

  const actions = createElement("div", "", "actions");
  actions.append(
    createButton("Modifier", "Modifier " + transaction.description, "", function () {
      startEditingTransaction(transaction);
    }),
    createButton("Supprimer", "Supprimer " + transaction.description, "button-danger", function () {
      removeTransaction(transaction);
    })
  );

  const isIncome = transaction.type === "revenu";
  const badge = createElement(
    "span",
    isIncome ? "Revenu" : "Dépense",
    isIncome ? "badge badge-income" : "badge badge-expense"
  );

  const row = document.createElement("tr");
  row.append(
    createCell("Date", formatDate(transaction.date), "cell-date"),
    createCell("Description", description),
    createCell("Type", badge),
    createCell("Catégorie", transaction.category),
    createCell("Montant", createTransactionAmount(transaction), "cell-amount"),
    createCell("Actions", actions)
  );
  return row;
}

// Montant avec son signe et sa couleur, utilisé aussi sur le tableau de bord.
function createTransactionAmount(transaction) {
  const isIncome = transaction.type === "revenu";
  return createElement(
    "span",
    (isIncome ? "+ " : "− ") + formatAmount(transaction.amount),
    isIncome ? "amount amount-income" : "amount amount-expense"
  );
}
