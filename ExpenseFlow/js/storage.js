// Lecture et écriture des données dans LocalStorage.
// Les revenus et les dépenses sont dans la liste des transactions.
// Les paiements sont rangés dans la fiche de chaque élève (student.payments).

const TRANSACTIONS_KEY = "expenseflow_transactions";
const STUDENTS_KEY = "expenseflow_students";

// Renvoie la liste enregistrée, ou une liste vide s'il n'y a rien.
function loadList(key) {
  let savedText = null;

  try {
    savedText = localStorage.getItem(key);
    if (savedText === null) {
      return [];
    }

    const list = JSON.parse(savedText);
    if (!Array.isArray(list)) {
      throw new Error("La donnée enregistrée n'est pas une liste.");
    }
    return list;
  } catch (error) {
    console.warn("Lecture impossible :", key, error);
    if (savedText !== null) {
      backupUnreadableData(key, savedText);
    }
    return [];
  }
}

// Met de côté des données illisibles pour ne pas les écraser au prochain enregistrement.
function backupUnreadableData(key, savedText) {
  try {
    const backupKey = key + "_sauvegarde_" + Date.now();
    localStorage.setItem(backupKey, savedText);
    localStorage.removeItem(key);
    alert("Des données enregistrées sont illisibles. Une copie a été gardée dans LocalStorage sous le nom " + backupKey + ".");
  } catch (error) {
    console.warn("Copie de secours impossible :", error);
  }
}

// Renvoie true si l'enregistrement a réussi, false sinon.
function saveList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch (error) {
    console.warn("Enregistrement impossible :", key, error);
    alert("L'enregistrement a échoué. Le stockage du navigateur est peut-être plein ou désactivé.");
    return false;
  }
}

function addItem(key, item) {
  const list = loadList(key);
  list.push(item);
  return saveList(key, list);
}

// Remplace l'élément qui a le même identifiant.
function updateItem(key, updatedItem) {
  const list = loadList(key).map(function (item) {
    return item.id === updatedItem.id ? updatedItem : item;
  });
  return saveList(key, list);
}

function deleteItem(key, id) {
  const list = loadList(key).filter(function (item) {
    return item.id !== id;
  });
  return saveList(key, list);
}

function createId() {
  return Date.now() + "-" + Math.floor(Math.random() * 1000000);
}
