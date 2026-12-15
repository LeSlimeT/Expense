// Point de départ de l'application : navigation et mise à jour de l'affichage.

const PAGE_NAMES = ["dashboard", "transactions", "students", "payments"];

// Affiche la page indiquée dans l'adresse, par exemple index.html#students.
function showCurrentPage() {
  let currentPage = location.hash.replace("#", "");
  if (!PAGE_NAMES.includes(currentPage)) {
    currentPage = "dashboard";
  }

  for (const pageName of PAGE_NAMES) {
    document.getElementById("page-" + pageName).hidden = pageName !== currentPage;
  }

  for (const link of document.querySelectorAll(".main-nav a")) {
    if (link.getAttribute("href") === "#" + currentPage) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  window.scrollTo(0, 0);
}

// Redessine toutes les pages. Appelée après chaque ajout, modification ou suppression.
function refreshApp() {
  renderDashboard();
  renderTransactions();
  renderStudents();
  renderPayments();
}

initTransactions();
initStudents();
initPayments();
refreshApp();
showCurrentPage();
window.addEventListener("hashchange", showCurrentPage);
