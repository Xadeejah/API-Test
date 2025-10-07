const API_BASE = "https://www.themealdb.com/api/json/v1/1";

// Sélection des éléments du DOM
const searchInput = document.getElementById("ingredient");
const searchBtn = document.getElementById("search-btn");
const randomBtn = document.getElementById("random-btn");
const homeBtn = document.getElementById("home-btn");
const backBtn = document.getElementById("back-btn");
const favBtn = document.getElementById("fav-btn");

const resultsEl = document.getElementById("results");
const emptyEl = document.getElementById("empty");
const countEl = document.getElementById("count");
const statusEl = document.getElementById("status");

const drawer = document.getElementById("drawer");
const mealNameEl = document.getElementById("meal-name");
const mealThumbEl = document.getElementById("meal-thumb");
const ingredientsEl = document.getElementById("ingredients");
const instructionsEl = document.getElementById("instructions");
const closeDrawerBtn = document.getElementById("close-drawer");
const favDetailBtn = document.getElementById("fav-detail");

// Gestion des favoris via localStorage
function getFavorites() {
  return JSON.parse(localStorage.getItem("favorites")) || [];
}

function saveFavorites(favs) {
  localStorage.setItem("favorites", JSON.stringify(favs));
}

function toggleFavorite(id) {
  const favs = getFavorites();
  const index = favs.indexOf(id);
  if (index === -1) {
    favs.push(id);
    saveFavorites(favs);
    return true;
  } else {
    favs.splice(index, 1);
    saveFavorites(favs);
    return false;
  }
}

function isFavorite(id) {
  return getFavorites().includes(id);
}

// Afficher un message
function showMessage(msg) {
  statusEl.textContent = msg;
}

// Ouvrir / fermer le drawer
function toggleDrawer(open) {
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", !open);
}

// Traductions
async function traduireTexte(texte) {
  if (!texte) return "";
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(texte)}&langpair=en|fr`);
    const data = await res.json();
    return data.responseData.translatedText || texte;
  } catch (err) {
    console.error("Erreur traduction :", err);
    return texte;
  }
}

async function traduireLongTexte(texte) {
  if (!texte) return "";
  const max = 500;
  let result = "";
  for (let i = 0; i < texte.length; i += max) {
    const chunk = texte.slice(i, i + max);
    try {
      const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|fr`);
      const data = await res.json();
      result += data.responseData.translatedText;
    } catch (err) {
      console.error("Erreur traduction :", err);
      result += chunk;
    }
  }
  return result;
}

// Afficher les catégories
async function showCategories() {
  try {
    showMessage("Chargement des catégories...");
    resultsEl.innerHTML = "";
    emptyEl.hidden = true;
    backBtn.style.display = "none";

    const res = await fetch(`${API_BASE}/categories.php`);
    const data = await res.json();
    const categories = data.categories;

    countEl.textContent = `${categories.length} catégories disponibles`;

    categories.forEach(cat => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <img src="${cat.strCategoryThumb}" alt="${cat.strCategory}">
        <div class="card-title">${cat.strCategory}</div>
      `;
      card.addEventListener("click", () => loadMealsByCategory(cat.strCategory));
      resultsEl.appendChild(card);
    });
    showMessage("Catégories disponibles");
  } catch (err) {
    showMessage("Erreur lors du chargement des catégories.");
    console.error(err);
  }
}

// Charger les plats d'une catégorie
async function loadMealsByCategory(category) {
  try {
    showMessage(`Chargement des plats de la catégorie "${category}"...`);
    const res = await fetch(`${API_BASE}/filter.php?c=${category}`);
    const data = await res.json();
    displayResults(data.meals);
    showMessage(`Plats de la catégorie "${category}"`);
    backBtn.style.display = "block";
  } catch (err) {
    showMessage("Erreur lors du chargement des plats.");
    console.error(err);
  }
}

// Rechercher par ingrédient
async function searchMeals() {
  const ingredient = searchInput.value.trim();
  if (!ingredient) {
    showMessage("Veuillez entrer un ingrédient.");
    return;
  }

  showMessage(`Recherche de plats contenant "${ingredient}"...`);
  resultsEl.innerHTML = "";
  emptyEl.hidden = true;

  try {
    const res = await fetch(`${API_BASE}/filter.php?i=${ingredient}`);
    const data = await res.json();
    if (!data.meals) {
      emptyEl.hidden = false;
      countEl.textContent = "0 résultat";
      showMessage("Aucun plat trouvé pour cet ingrédient.");
      return;
    }
    displayResults(data.meals);
    countEl.textContent = `${data.meals.length} plat(s) trouvé(s)`;
    showMessage("Résultats de la recherche");
    backBtn.style.display = "block";
  } catch (err) {
    showMessage("Erreur lors de la recherche.");
    console.error(err);
  }
}

// Afficher les cartes
function displayResults(meals) {
  resultsEl.innerHTML = "";
  meals.forEach(meal => {
    const card = document.createElement("div");
    card.className = "card";
    const favActive = isFavorite(meal.idMeal) ? "active" : "";
    card.innerHTML = `
      <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
      <div class="card-title">${meal.strMeal}</div>
      <button class="fav-btn ${favActive}" data-id="${meal.idMeal}">☆</button>
    `;
    card.querySelector(".fav-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      const btn = e.target;
      const id = btn.getAttribute("data-id");
      const active = toggleFavorite(id);
      btn.classList.toggle("active", active);
    });
    card.addEventListener("click", () => loadMealDetail(meal.idMeal));
    resultsEl.appendChild(card);
  });
}

// Charger les détails d’un plat
async function loadMealDetail(id) {
  try {
    showMessage("Chargement des détails du plat...");
    const res = await fetch(`${API_BASE}/lookup.php?i=${id}`);
    const data = await res.json();
    const meal = data.meals[0];

    showMessage("Traduction en français...");
    const nomTraduit = await traduireTexte(meal.strMeal);
    const instructionsTraduites = await traduireLongTexte(meal.strInstructions);

    mealNameEl.textContent = nomTraduit;
    mealThumbEl.src = meal.strMealThumb;
    mealThumbEl.alt = nomTraduit;

    ingredientsEl.innerHTML = "";
    for (let i = 1; i <= 20; i++) {
      const ingredient = meal[`strIngredient${i}`];
      const measure = meal[`strMeasure${i}`];
      if (ingredient && ingredient.trim() !== "") {
        const ingredientTraduit = await traduireTexte(ingredient);
        const span = document.createElement("span");
        span.textContent = `${ingredientTraduit} (${measure})`;
        ingredientsEl.appendChild(span);
      }
    }

    instructionsEl.textContent = instructionsTraduites;

    // Gestion du bouton favori dans le détail
    favDetailBtn.classList.toggle("active", isFavorite(id));
    favDetailBtn.onclick = () => {
      const active = toggleFavorite(id);
      favDetailBtn.classList.toggle("active", active);
    };

    showMessage("Détails du plat chargés !");
    toggleDrawer(true);
  } catch (err) {
    showMessage("Erreur lors du chargement du plat.");
    console.error(err);
  }
}

// Afficher les favoris
async function showFavorites() {
  const favs = getFavorites();
  if (favs.length === 0) {
    resultsEl.innerHTML = "";
    emptyEl.hidden = false;
    countEl.textContent = "0 favori";
    showMessage("Aucun plat en favori.");
    return;
  }

  showMessage("Chargement de vos favoris...");
  const meals = [];

  for (const id of favs) {
    try {
      const res = await fetch(`${API_BASE}/lookup.php?i=${id}`);
      const data = await res.json();
      if (data.meals) meals.push(data.meals[0]);
    } catch (err) {
      console.error("Erreur chargement favori :", err);
    }
  }

  displayResults(meals);
  countEl.textContent = `${meals.length} favori(s)`;
  showMessage("Vos plats favoris");
  backBtn.style.display = "block";
}

// Plat aléatoire
async function randomMeal() {
  try {
    const res = await fetch(`${API_BASE}/random.php`);
    const data = await res.json();
    const meal = data.meals[0];
    loadMealDetail(meal.idMeal);
  } catch (err) {
    console.error(err);
  }
}

// Événements
backBtn.addEventListener("click", () => {
  backBtn.style.display = "none";
  showCategories();
});
searchBtn.addEventListener("click", searchMeals);
randomBtn.addEventListener("click", randomMeal);
homeBtn.addEventListener("click", showCategories);
closeDrawerBtn.addEventListener("click", () => toggleDrawer(false));
favBtn.addEventListener("click", showFavorites);

// Charger les catégories au démarrage
document.addEventListener("DOMContentLoaded", showCategories);
