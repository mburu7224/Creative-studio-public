import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getDatabase, ref, push, set, get, update } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDz8tvf4KgFiDyFdcwgMXv5BNrg46o_BmI",
    authDomain: "creative-studio-f6cca.firebaseapp.com",
    databaseURL: "https://creative-studio-f6cca-default-rtdb.firebaseio.com",
    projectId: "creative-studio-f6cca"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
let projectData = {};

// --- PERSISTENT LOGIN CHECK ---
document.addEventListener("DOMContentLoaded", () => {
    const savedEmail = localStorage.getItem("clientEmail");
    if (savedEmail) {
        document.getElementById('login-email').value = savedEmail;
        window.handleLogin(); 
    }
});

// --- MODAL CONTROLS ---
window.openLogin = () => document.getElementById('login-modal').style.display = 'flex';
window.closeLogin = () => document.getElementById('login-modal').style.display = 'none';
window.openPortal = () => document.getElementById('request-modal').style.display = 'flex';
window.closePortal = () => document.getElementById('request-modal').style.display = 'none';

window.toggleCompanyField = () => {
    const val = document.getElementById('clientType').value;
    document.getElementById('companyName').style.display = (val === 'Company') ? 'block' : 'none';
};

window.goToStep = (n) => {
    document.querySelectorAll('.portal-step').forEach(p => p.classList.remove('active'));
    const target = (n === 'success') ? 'page-success' : `page-${n}`;
    document.getElementById(target).classList.add('active');
};

window.resetAndStartNew = () => {
    projectData = {}; 
    document.getElementById('projectForm').reset();
    window.goToStep(1);
};

// --- DYNAMIC BRIEF ---
window.startBrief = (service) => {
    projectData.service = service;
    const area = document.getElementById('dynamic-brief-area');
    let html = `<h3>${service} Specifics</h3>`;
    if(service === 'Photography') {
        html += `<input id="pType" placeholder="Type"><input id="pLoc" placeholder="Location">`;
    } else if(service === 'Videography') {
        html += `<input id="vType" placeholder="Type"><input id="vDur" placeholder="Duration">`;
    } else if(service === 'Design') {
        html += `<input id="dTitle" placeholder="Title"><textarea id="dContent" placeholder="Content"></textarea>`;
    } else if(service === 'Web') {
        html += `<input id="wType" placeholder="Type"><input id="wPages" placeholder="Pages">`;
    }
    area.innerHTML = html;
    window.goToStep(3);
};

window.setPkg = (pkg) => { projectData.package = pkg; };

// --- SUBMISSION ---
document.getElementById('submitBtn').addEventListener('click', async () => {
    const cID = document.getElementById('creatorID').value;
    if(!cID) return alert("Enter Creator ID");
    projectData.fullName = document.getElementById('name').value;
    projectData.email = document.getElementById('email').value;
    projectData.submittedAt = new Date().toISOString();

    await set(push(ref(db, `requests/${cID}`)), projectData);
    window.goToStep('success');
});

// --- DASHBOARD & PREVIEW LOGIC (FIXED) ---
window.handleLogin = async () => {
    const email = document.getElementById('login-email').value;
    if(!email) return alert("Please enter email");

    // Save for persistent login
    localStorage.setItem("clientEmail", email);

    document.getElementById('home-view').style.display = 'none';
    document.getElementById('login-modal').style.display = 'none';
    const dashboard = document.getElementById('dashboard-view');
    dashboard.style.display = 'block';

    const list = document.getElementById('project-list');
    list.innerHTML = "<p>Loading previews...</p>";

    try {
        const snapshot = await get(ref(db, 'requests'));
        if (snapshot.exists()) {
            let html = "";
            const data = snapshot.val();
            for (let cID in data) {
                for (let pID in data[cID]) {
                    const p = data[cID][pID];
                    if (p.email === email) {
                        html += `
                        <div class="preview-item" onclick="window.openProjectDetails('${cID}', '${pID}')" style="border: 1px solid var(--gold); padding: 15px; margin-bottom: 10px; border-radius: 8px;">
                            <h4 style="color: var(--gold);">${p.service || 'Project'}</h4>
                            <p>Sent to: ${cID}</p>
                        </div>`;
                    }
                }
            }
            list.innerHTML = html || "<p>No projects found.</p>";
        }
    } catch (e) { list.innerHTML = "<p>Error loading projects.</p>"; }
};

// --- OPEN & EDIT DETAIL ---
window.openProjectDetails = async (cID, pID) => {
    const list = document.getElementById('project-list');
    const pRef = ref(db, `requests/${cID}/${pID}`);
    const snap = await get(pRef);
    if(snap.exists()) {
        const p = snap.val();
        const oldNotes = p.notes || p.extra || "";
        list.innerHTML = `
            <div style="border: 1px solid var(--gold); padding: 20px;">
                <button class="nav-btn" onclick="window.handleLogin()" style="color:var(--gold)">← Back</button>
                <h3>${p.service} Detail</h3>
                <textarea id="edit-notes" style="height:100px; margin-top:10px;">${oldNotes}</textarea>
                <div id="update-actions" style="display:none;">
                    <button class="action-btn" id="saveUpdate">SUBMIT CORRECTIONS</button>
                </div>
            </div>`;
        
        const txt = document.getElementById('edit-notes');
        const box = document.getElementById('update-actions');
        txt.addEventListener('input', () => { box.style.display = (txt.value !== oldNotes) ? 'block' : 'none'; });
        
        document.getElementById('saveUpdate').onclick = async () => {
            await update(pRef, { notes: txt.value });
            alert("Updated!"); window.handleLogin();
        };
    }
};

window.logoutAndClear = () => {
    localStorage.removeItem("clientEmail");
    location.reload();
};