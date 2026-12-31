const ADMIN_CODE = 'ELYOSR2026';
const ADMIN_AUTH_KEY = 'admin_elyosr_auth';
const CRENEAUX_DISPO = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00'
];

function getRdvList() {
    return JSON.parse(localStorage.getItem('rdv_elyosr')) || [];
}

function saveRdvList(list) {
    localStorage.setItem('rdv_elyosr', JSON.stringify(list));
}

function normaliserTel(tel) {
    return (tel || '').replace(/\s+/g, '').trim();
}

function dateAujourdhuiISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function lireFichierBase64(file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve('');
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function estAdminConnecte() {
    return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
}

function verifierAccesAdmin() {
    const loginCard = document.getElementById('adminLoginCard');
    const panelCard = document.getElementById('adminPanelCard');
    if (!loginCard || !panelCard) return false;

    if (estAdminConnecte()) {
        loginCard.classList.add('hidden');
        panelCard.classList.remove('hidden');
        return true;
    }

    loginCard.classList.remove('hidden');
    panelCard.classList.add('hidden');
    return false;
}

function heuresPrises(service, date) {
    if (!service || !date) return [];
    return getRdvList()
        .filter(r => r.service === service && r.date === date && r.statut !== 'Refusé')
        .map(r => r.heure);
}

function mettreAJourCreneaux() {
    const serviceEl = document.getElementById('service');
    const dateEl = document.getElementById('date');
    const heureEl = document.getElementById('heure');
    if (!serviceEl || !dateEl || !heureEl) return;

    const prises = heuresPrises(serviceEl.value, dateEl.value);
    const valeurActuelle = heureEl.value;

    heureEl.innerHTML = '<option value="" disabled selected>-- Choisir une heure --</option>';

    CRENEAUX_DISPO.forEach(h => {
        const estPrise = prises.includes(h);
        const opt = document.createElement('option');
        opt.value = h;
        opt.textContent = estPrise ? `${h} (Réservée)` : h;
        opt.disabled = estPrise;
        heureEl.appendChild(opt);
    });

    if (valeurActuelle && !prises.includes(valeurActuelle)) {
        heureEl.value = valeurActuelle;
    }
}

function ouvrirCinModal(id) {
    const rdv = getRdvList().find(item => item.id === id);
    const modal = document.getElementById('cinModal');
    const img = document.getElementById('cinModalImg');
    if (!rdv || !rdv.cinPhoto || !modal || !img) return;
    img.src = rdv.cinPhoto;
    modal.classList.remove('hidden');
}

function fermerCinModal() {
    const modal = document.getElementById('cinModal');
    const img = document.getElementById('cinModalImg');
    if (modal) modal.classList.add('hidden');
    if (img) img.src = '';
}

const adminLoginForm = document.getElementById('adminLoginForm');
if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const code = document.getElementById('adminCode').value.trim();
        const err = document.getElementById('adminLoginError');

        if (code === ADMIN_CODE) {
            sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
            if (err) err.classList.add('hidden');
            adminLoginForm.reset();
            afficherRdv();
        } else if (err) {
            err.classList.remove('hidden');
        }
    });
}

function deconnexionAdmin() {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    verifierAccesAdmin();
}

const serviceEl = document.getElementById('service');
const dateEl = document.getElementById('date');
if (dateEl) {
    dateEl.min = dateAujourdhuiISO();
}
if (serviceEl && dateEl) {
    serviceEl.addEventListener('change', mettreAJourCreneaux);
    dateEl.addEventListener('change', mettreAJourCreneaux);
    mettreAJourCreneaux();
}

const rdvForm = document.getElementById('rdvForm');
if (rdvForm) {
    rdvForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const service = document.getElementById('service').value;
        const date = document.getElementById('date').value;
        const heure = document.getElementById('heure').value;
        const cinFile = document.getElementById('cinPhoto')?.files[0];

        if (date < dateAujourdhuiISO()) {
            alert('Veuillez choisir une date égale ou supérieure à aujourd\'hui.');
            return;
        }

        if (heuresPrises(service, date).includes(heure)) {
            alert('Cette heure est déjà réservée pour ce service et cette date.');
            mettreAJourCreneaux();
            return;
        }

        if (cinFile && cinFile.size > 2 * 1024 * 1024) {
            alert('La photo de la CIN ne doit pas dépasser 2 Mo.');
            return;
        }

        const cinData = await lireFichierBase64(cinFile);

        const newRdv = {
            id: Date.now(),
            nom: document.getElementById('nom').value.trim(),
            tel: document.getElementById('tel').value.trim(),
            email: document.getElementById('email').value.trim(),
            cinPhoto: cinData,
            service: service,
            date: date,
            heure: heure,
            message: document.getElementById('message').value.trim(),
            statut: 'En attente'
        };

        const list = getRdvList();
        list.push(newRdv);
        saveRdvList(list);

        rdvForm.reset();
        if (dateEl) dateEl.min = dateAujourdhuiISO();
        mettreAJourCreneaux();

        const msg = document.getElementById('confirmationMsg');
        if (msg) {
            msg.classList.remove('hidden');
            setTimeout(() => {
                msg.classList.add('hidden');
            }, 5000);
        }
    });
}

function verifierStatut() {
    const telInput = document.getElementById('searchTel');
    const resultDiv = document.getElementById('statutResult');
    if (!telInput || !resultDiv) return;

    const telRecherche = normaliserTel(telInput.value);
    if (!telRecherche) {
        resultDiv.innerHTML = '<p class="empty-state">Veuillez saisir un numéro de téléphone.</p>';
        return;
    }

    const resultats = getRdvList().filter(rdv => normaliserTel(rdv.tel) === telRecherche);
    if (resultats.length === 0) {
        resultDiv.innerHTML = '<p class="empty-state">Aucun rendez-vous trouvé.</p>';
        return;
    }

    resultDiv.innerHTML = resultats.map(rdv => {
        let badgeClass = 'badge-pending';
        if (rdv.statut === 'Accepté') badgeClass = 'badge-accepted';
        if (rdv.statut === 'Refusé') badgeClass = 'badge-refused';

        return `
            <div class="status-item">
                <p><strong>Patient :</strong> ${rdv.nom}</p>
                <p><strong>Service :</strong> ${rdv.service}</p>
                <p><strong>Date :</strong> ${rdv.date}</p>
                <p><strong>Heure :</strong> ${rdv.heure || '-'}</p>
                <p><strong>Statut :</strong> <span class="badge ${badgeClass}">${rdv.statut}</span></p>
            </div>
        `;
    }).join('');
}

const rdvListContainer = document.getElementById('rdvList');
const adminSearchEl = document.getElementById('adminSearch');
const adminFilterStatutEl = document.getElementById('adminFilterStatut');

if (adminSearchEl) adminSearchEl.addEventListener('input', afficherRdv);
if (adminFilterStatutEl) adminFilterStatutEl.addEventListener('change', afficherRdv);

function mettreAJourStats(list) {
    const total = document.getElementById('countTotal');
    const pending = document.getElementById('countPending');
    const accepted = document.getElementById('countAccepted');
    const refused = document.getElementById('countRefused');
    if (!total || !pending || !accepted || !refused) return;

    total.textContent = list.length;
    pending.textContent = list.filter(r => r.statut === 'En attente').length;
    accepted.textContent = list.filter(r => r.statut === 'Accepté').length;
    refused.textContent = list.filter(r => r.statut === 'Refusé').length;
}

function afficherBannerAdmin(texte) {
    const banner = document.getElementById('adminConfirmBanner');
    if (!banner) return;
    banner.textContent = texte;
    banner.classList.remove('hidden');
    setTimeout(() => {
        banner.classList.add('hidden');
    }, 4000);
}

function getListeFiltree(list) {
    const q = (adminSearchEl ? adminSearchEl.value : '').trim().toLowerCase();
    const statut = adminFilterStatutEl ? adminFilterStatutEl.value : 'Tous';

    return list.filter(rdv => {
        const matchStatut = statut === 'Tous' || rdv.statut === statut;
        const matchQuery = !q ||
            (rdv.nom || '').toLowerCase().includes(q) ||
            (rdv.email || '').toLowerCase().includes(q) ||
            normaliserTel(rdv.tel).includes(normaliserTel(q)) ||
            (rdv.service || '').toLowerCase().includes(q);
        return matchStatut && matchQuery;
    });
}

function afficherRdv() {
    if (document.getElementById('adminLoginCard') && !verifierAccesAdmin()) {
        return;
    }

    const list = getRdvList();
    mettreAJourStats(list);

    if (!rdvListContainer) return;

    const filtered = getListeFiltree(list);
    const emptyMsg = document.getElementById('emptyMsg');
    rdvListContainer.innerHTML = '';

    if (filtered.length === 0) {
        if (emptyMsg) emptyMsg.classList.remove('hidden');
        return;
    }

    if (emptyMsg) emptyMsg.classList.add('hidden');

    filtered.forEach(rdv => {
        let badgeClass = 'badge-pending';
        if (rdv.statut === 'Accepté') badgeClass = 'badge-accepted';
        if (rdv.statut === 'Refusé') badgeClass = 'badge-refused';

        const cinCell = rdv.cinPhoto
            ? `<img src="${rdv.cinPhoto}" alt="CIN" class="cin-thumb" onclick="ouvrirCinModal(${rdv.id})">`
            : '-';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${rdv.nom}</strong><br><small>${rdv.email}</small></td>
            <td>${cinCell}</td>
            <td>${rdv.tel}</td>
            <td>${rdv.service}</td>
            <td>${rdv.date}</td>
            <td>${rdv.heure || '-'}</td>
            <td><span class="badge ${badgeClass}">${rdv.statut}</span></td>
            <td>
                <button class="btn-action btn-accept" onclick="changerStatut(${rdv.id}, 'Accepté')">Accepter</button>
                <button class="btn-action btn-refuse" onclick="changerStatut(${rdv.id}, 'Refusé')">Refuser</button>
                <button class="btn-action btn-danger-outline" onclick="supprimerRdv(${rdv.id})">Supprimer</button>
            </td>
        `;
        rdvListContainer.appendChild(tr);
    });
}

function changerStatut(id, nouveauStatut) {
    const list = getRdvList();
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return;

    const patient = list[index];
    const actionTexte = nouveauStatut === 'Accepté' ? 'confirmer (accepter)' : 'refuser';
    const ok = confirm(`Voulez-vous vraiment ${actionTexte} le rendez-vous de ${patient.nom} (${patient.date} à ${patient.heure || '-'}) ?`);
    if (!ok) return;

    list[index].statut = nouveauStatut;
    saveRdvList(list);
    afficherRdv();
    mettreAJourCreneaux();
    afficherBannerAdmin(`Rendez-vous de ${patient.nom} marqué comme : ${nouveauStatut}.`);
}

function supprimerRdv(id) {
    const list = getRdvList();
    const patient = list.find(item => item.id === id);
    if (!patient) return;

    if (!confirm(`Supprimer le rendez-vous de ${patient.nom} ?`)) return;

    const nouvelleListe = list.filter(item => item.id !== id);
    saveRdvList(nouvelleListe);
    afficherRdv();
    mettreAJourCreneaux();
    afficherBannerAdmin(`Rendez-vous de ${patient.nom} supprimé.`);
}

function exporterCSV() {
    const list = getRdvList();
    if (list.length === 0) {
        alert('Aucun rendez-vous à exporter.');
        return;
    }

    const entetes = ['Nom', 'Telephone', 'Email', 'Service', 'Date', 'Heure', 'Statut', 'Notes'];
    const lignes = list.map(r => [
        r.nom, r.tel, r.email, r.service, r.date, r.heure || '', r.statut, r.message || ''
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';'));

    const csv = '\uFEFF' + [entetes.join(';'), ...lignes].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rdv_clinique_elyosr_${dateAujourdhuiISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

function viderTout() {
    if (confirm('Supprimer tous les rendez-vous ?')) {
        localStorage.removeItem('rdv_elyosr');
        afficherRdv();
        mettreAJourCreneaux();
    }
}

afficherRdv();