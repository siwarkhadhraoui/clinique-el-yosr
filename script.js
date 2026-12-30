const STORAGE_KEY = "el_yosr_rdv";

function getRdvs() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveRdvs(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function nextTicketNumber(rdvs) {
  const num = rdvs.length + 1;
  return "A " + String(num).padStart(3, "0");
}

const rdvForm = document.getElementById("rdv-form");
if (rdvForm) {
  rdvForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const rdvs = getRdvs();
    const ticket = nextTicketNumber(rdvs);

    const item = {
      id: Date.now(),
      ticket: ticket,
      nom: document.getElementById("nom").value.trim(),
      tel: document.getElementById("tel").value.trim(),
      cin: document.getElementById("cin").value.trim(),
      specialite: document.getElementById("specialite").value,
      date: document.getElementById("date").value,
      heure: document.getElementById("heure").value,
      statut: "En attente"
    };

    rdvs.push(item);
    saveRdvs(rdvs);

    document.getElementById("ticket-num").textContent = item.ticket;
    document.getElementById("ticket-details").textContent =
      item.nom + " — " + item.specialite + " (" + item.date + " à " + item.heure + ")";
    document.getElementById("ticket-box").classList.remove("hidden");
    rdvForm.reset();
  });
}

const loginBtn = document.getElementById("login-btn");
if (loginBtn) {
  loginBtn.addEventListener("click", function () {
    const user = document.getElementById("login-user").value.trim();
    const pass = document.getElementById("login-pass").value.trim();

    if (user === "reception" && pass === "1234") {
      document.getElementById("login-box").classList.add("hidden");
      document.getElementById("dashboard").classList.remove("hidden");
      renderDashboard();
    } else {
      alert("Identifiant ou mot de passe incorrect (test: reception / 1234)");
    }
  });
}

function updateStatut(id, statut) {
  const rdvs = getRdvs().map((r) => {
    if (r.id === id) {
      return { ...r, statut: statut };
    }
    return r;
  });
  saveRdvs(rdvs);
  renderDashboard();
}

const nextBtn = document.getElementById("next-btn");
if (nextBtn) {
  nextBtn.addEventListener("click", function () {
    const rdvs = getRdvs();
    const current = rdvs.find((r) => r.statut === "En cours");
    if (current) {
      current.statut = "Terminé";
    }
    const next = rdvs.find((r) => r.statut === "En attente");
    if (next) {
      next.statut = "En cours";
    }
    saveRdvs(rdvs);
    renderDashboard();
  });
}

const searchInput = document.getElementById("search");
if (searchInput) {
  searchInput.addEventListener("input", renderDashboard);
}

function renderDashboard() {
  const tbody = document.getElementById("rdv-tbody");
  if (!tbody) return;

  const rdvs = getRdvs();
  const q = (document.getElementById("search")?.value || "").toLowerCase();

  const current = rdvs.find((r) => r.statut === "En cours");
  document.getElementById("current-ticket").textContent = current
    ? current.ticket + " (" + current.nom + ")"
    : "Aucun";

  document.getElementById("count-attente").textContent = rdvs.filter((r) => r.statut === "En attente").length;
  document.getElementById("count-cours").textContent = rdvs.filter((r) => r.statut === "En cours").length;
  document.getElementById("count-termine").textContent = rdvs.filter((r) => r.statut === "Terminé").length;

  const filtered = rdvs.filter(
    (r) =>
      r.nom.toLowerCase().includes(q) ||
      r.tel.toLowerCase().includes(q) ||
      r.ticket.toLowerCase().includes(q)
  );

  tbody.innerHTML = "";
  filtered.forEach((r) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.ticket}</td>
      <td>${r.nom}</td>
      <td>${r.tel}</td>
      <td>${r.specialite}</td>
      <td>${r.heure}</td>
      <td>${r.statut}</td>
      <td>
        <button class="action-btn" onclick="updateStatut(${r.id}, 'En cours')">Appeler</button>
        <button class="action-btn" onclick="updateStatut(${r.id}, 'Terminé')">Terminé</button>
        <button class="action-btn" onclick="updateStatut(${r.id}, 'Absent')">Absent</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}