/* GiftTracker Demo – Vanilla JS + localStorage
   - Colors & type per brief
   - Mobile-friendly
   - Simple reminders (in-page + optional Notification API)
*/

const STORAGE_KEY = "gifttracker_data_v1";

const dom = {
  form: document.getElementById("giftForm"),
  person: document.getElementById("person"),
  gift: document.getElementById("gift"),
  date: document.getElementById("date"),
  reminder: document.getElementById("reminder"),
  grid: document.getElementById("cards"),
  search: document.getElementById("search"),
  clear: document.getElementById("clearDataBtn"),
  tplCard: document.getElementById("cardTemplate"),
  tplItem: document.getElementById("giftItemTemplate"),
};

let data = load() || seed();

render();

/* ===== Events ===== */
dom.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const person = dom.person.value.trim();
  const gift = dom.gift.value.trim();
  const date = dom.date.value || "";
  const reminder = !!dom.reminder.checked;

  if (!person || !gift) return;

  if (!data[person]) data[person] = [];
  data[person].push({ id: uid(), gift, date, reminder });
  save(); render();

  dom.form.reset();
  dom.person.focus();
});

dom.search.addEventListener("input", () => render(dom.search.value));
dom.clear.addEventListener("click", () => {
  if (confirm("Reset demo data?")) {
    localStorage.removeItem(STORAGE_KEY);
    data = seed(); render();
  }
});

/* ===== Helpers ===== */
function uid(){ return Math.random().toString(36).slice(2,9); }

function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{ return null; }
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

function seed(){
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth()+1).padStart(2,"0");
  const dd = String(Math.min(today.getDate()+10, 28)).padStart(2,"0");
  return {
    "Sarah Ahmed": [
      { id: uid(), gift: "Indigo scarf", date: `${yyyy}-${mm}-${dd}`, reminder: true },
      { id: uid(), gift: "Chocolate box", date: "", reminder: false },
    ],
    "Omar Nabil": [
      { id: uid(), gift: "Smart mug", date: `${yyyy}-${mm}-${String(Math.min(today.getDate()+3,28)).padStart(2,"0")}`, reminder: true },
    ]
  };
}

/* Format: YYYY-MM-DD -> friendly text + days left */
function formatDateInfo(dateStr){
  if(!dateStr) return { label: "No date", daysLeft: null };
  const today = new Date(); today.setHours(0,0,0,0);
  const d = new Date(dateStr + "T00:00:00");
  const diffMs = d - today;
  const daysLeft = Math.ceil(diffMs / (1000*60*60*24));
  const label = isNaN(d.getTime()) ? "Invalid date" :
    (daysLeft === 0 ? "Today" :
     daysLeft === 1 ? "Tomorrow" :
     daysLeft > 1 ? `${dateStr} • in ${daysLeft}d` :
     `${dateStr} • passed`);
  return { label, daysLeft: isNaN(daysLeft) ? null : daysLeft };
}

/* Optional browser notification */
async function notify(msg){
  try{
    if(!("Notification" in window)) return;
    if(Notification.permission === "default"){
      await Notification.requestPermission();
    }
    if(Notification.permission === "granted"){
      new Notification("GiftTracker", { body: msg });
    }
  }catch{ /* ignore */ }
}

/* Schedule in-page timeouts (only while tab is open) */
function scheduleReminders(){
  // Clear existing timeouts by reloading page logic only
  Object.entries(data).forEach(([person, items])=>{
    items.forEach(item=>{
      if(!item.reminder || !item.date) return;
      const target = new Date(item.date + "T09:00:00"); // 9 AM local
      const now = new Date();
      const ms = target - now;
      if(ms > 0 && ms < 7*24*60*60*1000){ // schedule only within a week for demo
        setTimeout(()=>{
          notify(`Reminder: ${person} – ${item.gift} (${item.date})`);
        }, ms);
      }
    });
  });
}

/* Render UI */
function render(query=""){
  dom.grid.innerHTML = "";
  const q = query.trim().toLowerCase();

  Object.entries(data)
    .sort((a,b)=> a[0].localeCompare(b[0]))
    .forEach(([person, items])=>{
      // Filter by search
      const filtered = q
        ? items.filter(it => person.toLowerCase().includes(q) || it.gift.toLowerCase().includes(q))
        : items;

      if(filtered.length === 0 && q) return;

      const card = dom.tplCard.content.firstElementChild.cloneNode(true);
      card.querySelector(".person-name").textContent = person;

      const addQuickBtn = card.querySelector(".addQuick");
      addQuickBtn.addEventListener("click", ()=>{
        dom.person.value = person;
        dom.gift.focus();
      });

      const list = card.querySelector(".gift-list");
      (q ? filtered : items).forEach(item=>{
        const li = dom.tplItem.content.firstElementChild.cloneNode(true);
        const title = li.querySelector(".gift-title");
        const dateEl = li.querySelector(".event-date");
        const bellBtn = li.querySelector(".reminder-btn");

        title.textContent = item.gift;
        const info = formatDateInfo(item.date);
        dateEl.textContent = info.label;

        if(item.reminder) bellBtn.classList.add("active");

        bellBtn.addEventListener("click", ()=>{
          item.reminder = !item.reminder;
          save(); render(q);
        });

        // Edit
        li.querySelector(".edit").addEventListener("click", ()=>{
          const newGift = prompt("Edit gift name:", item.gift) ?? item.gift;
          const newDate = prompt("Edit event date (YYYY-MM-DD):", item.date) ?? item.date;
          item.gift = newGift.trim() || item.gift;
          item.date = newDate.trim();
          save(); render(q);
        });

        // Remove
        li.querySelector(".remove").addEventListener("click", ()=>{
          if(confirm("Delete this gift?")){
            data[person] = data[person].filter(g => g.id !== item.id);
            if(data[person].length === 0) delete data[person];
            save(); render(q);
          }
        });

        list.appendChild(li);
      });

      dom.grid.appendChild(card);
    });

  scheduleReminders();
}
