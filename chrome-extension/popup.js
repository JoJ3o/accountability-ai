const focusToggle = document.getElementById("focusToggle");
const statusLine = document.getElementById("statusLine");
const domainList = document.getElementById("domainList");
const domainCount = document.getElementById("domainCount");
const addForm = document.getElementById("addForm");
const domainInput = document.getElementById("domainInput");

function cleanDomain(raw) {
  let d = raw.trim().toLowerCase();
  d = d.replace(/^https?:\/\//, "");
  d = d.replace(/^www\./, "");
  d = d.split("/")[0];
  return d;
}

async function getStorage() {
  return chrome.storage.local.get({ focusMode: false, blocklist: [] });
}

function renderStatus(focusMode) {
  focusToggle.checked = focusMode;
  statusLine.textContent = focusMode
    ? "Focus mode is on — blocked sites will redirect you."
    : "Focus mode is off — nothing is blocked.";
  statusLine.classList.toggle("status--active", focusMode);
}

function renderList(blocklist) {
  domainList.innerHTML = "";
  domainCount.textContent = String(blocklist.length);

  if (blocklist.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No sites added yet.";
    domainList.appendChild(empty);
    return;
  }

  blocklist
    .slice()
    .sort((a, b) => a.localeCompare(b))
    .forEach((domain) => {
      const row = document.createElement("li");
      row.className = "domain-row";

      const name = document.createElement("span");
      name.className = "domain-row__name";
      name.textContent = domain;

      const remove = document.createElement("button");
      remove.className = "domain-row__remove";
      remove.setAttribute("aria-label", "Remove " + domain);
      remove.textContent = "\u2715";
      remove.addEventListener("click", () => removeDomain(domain));

      row.appendChild(name);
      row.appendChild(remove);
      domainList.appendChild(row);
    });
}

async function refresh() {
  const { focusMode, blocklist } = await getStorage();
  renderStatus(focusMode);
  renderList(blocklist);
}

focusToggle.addEventListener("change", async () => {
  await chrome.storage.local.set({ focusMode: focusToggle.checked });
  renderStatus(focusToggle.checked);
});

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const domain = cleanDomain(domainInput.value);
  if (!domain) return;

  const { blocklist } = await getStorage();
  if (!blocklist.includes(domain)) {
    blocklist.push(domain);
    await chrome.storage.local.set({ blocklist });
    renderList(blocklist);
  }
  domainInput.value = "";
  domainInput.focus();
});

async function removeDomain(domain) {
  const { blocklist } = await getStorage();
  const next = blocklist.filter((d) => d !== domain);
  await chrome.storage.local.set({ blocklist: next });
  renderList(next);
}

refresh();
