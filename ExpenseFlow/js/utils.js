// Petites fonctions utilisées par plusieurs pages.

// Pour changer de devise : "EUR", "USD", "XOF" (franc CFA)...
const CURRENCY = "XOF";

const amountFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

let messageTimer = null;

function formatAmount(amount) {
  return amountFormatter.format(amount);
}

// Transforme "2025-03-09" en "09/03/2025".
function formatDate(date) {
  return date.split("-").reverse().join("/");
}

// Transforme "2025-03" en "mars 2025".
function formatMonth(month) {
  const parts = month.split("-");
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

// Transforme une Date en texte "2025-03-09", le format de <input type="date">.
function toDateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function getToday() {
  return toDateText(new Date());
}

function getCurrentMonth() {
  return getMonth(getToday());
}

// Renvoie les éléments du plus récent au plus ancien.
// reverse() place d'abord le dernier ajouté quand deux dates sont identiques.
function sortByNewest(list) {
  return list.slice().reverse().sort(function (a, b) {
    return b.date.localeCompare(a.date);
  });
}

// Crée un choix de liste déroulante dont la valeur est un mois.
function createMonthOption(month, text) {
  const option = createElement("option", text);
  option.value = month;
  return option;
}

// Crée un élément HTML. textContent évite d'interpréter le texte saisi comme du HTML.
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) {
    element.className = className;
  }
  return element;
}

// label décrit le bouton aux lecteurs d'écran, par exemple « Modifier Loyer ».
function createButton(text, label, className, onClick) {
  const button = createElement("button", text, "button " + className);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

// Affiche un message pendant quelques secondes en bas de l'écran.
function showMessage(text) {
  const message = document.getElementById("message");
  message.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () {
    message.textContent = "";
  }, 4000);
}

// ---------- Vérification des formulaires ----------

// Un champ vide ou incorrect donne 0, qui est refusé par checkAmount.
function readAmount(input) {
  return roundAmount(Number(input.value));
}

// Affiche ou efface l'erreur sous un champ, puis renvoie isValid.
function checkField(input, isValid, errorMessage) {
  const error = document.getElementById(input.id + "-error");
  error.textContent = isValid ? "" : errorMessage;
  input.setAttribute("aria-invalid", String(!isValid));
  return isValid;
}

function checkRequired(input, errorMessage) {
  return checkField(input, input.value.trim() !== "", errorMessage);
}

function checkAmount(input) {
  return checkField(input, readAmount(input) > 0, "Entrez un montant supérieur à 0.");
}

function focusFirstError(form) {
  form.querySelector('[aria-invalid="true"]').focus();
}

// Vide le formulaire et efface ses messages d'erreur.
function clearForm(form) {
  form.reset();
  for (const input of form.querySelectorAll("[aria-invalid]")) {
    input.removeAttribute("aria-invalid");
  }
  for (const error of form.querySelectorAll(".field-error")) {
    error.textContent = "";
  }
}
