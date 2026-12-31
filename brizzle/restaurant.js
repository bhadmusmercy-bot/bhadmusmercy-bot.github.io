const menu = [
  ["Chicken jollof", "Smoky tomato rice and a spiced drumstick", 4500, "Mains"],
  [
    "Beef fried rice",
    "Stir-fried rice with vegetables and beef strips",
    5000,
    "Mains",
  ],
  [
    "Golden plantain",
    "Sweet ripe plantain, fried until caramelised",
    1200,
    "Sides",
  ],
  ["Peppered chicken", "Chicken tossed in a hot pepper glaze", 2500, "Sides"],
  ["Chilled zobo", "Hibiscus, pineapple and ginger", 1000, "Drinks"],
  ["Fresh limeade", "Lime juice, mint and ice", 1500, "Drinks"],
];
const el = (id) => document.getElementById(id);
const money = (amount) => "₦" + amount.toLocaleString("en-NG");
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("brizzle-" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem("brizzle-" + key, JSON.stringify(value));
  } catch {}
}
// A line key identifies the dish, portion and extras, independent of quantity.
const bag = new Map();
const saved = load("lines", null);
if (Array.isArray(saved)) {
  for (const line of saved) {
    if (
      Array.isArray(line) &&
      typeof line[0] === "string" &&
      /^[0-5][01]2?3?[45]?$/.test(line[0]) &&
      Number.isSafeInteger(line[1]) &&
      line[1] > 0
    )
      bag.set(line[0], line[1]);
  }
} else {
  const previous = load("bag", []);
  menu.forEach((_, i) => {
    if (Number.isSafeInteger(previous?.[i]) && previous[i] > 0)
      bag.set(i + "0", previous[i]);
  });
}
const favourites = new Set(
  menu.map((_, i) => i).filter((i) => load("likes", [])?.includes?.(i)),
);
let timer,
  category = "All",
  draft = "";
function photo(node, i) {
  const image = node.querySelector("img") || new Image();
  image.alt = node.closest("#viewer") ? menu[i][0] : "";
  image.loading = "lazy";
  image.src = "web/" + i + ".webp";
  if (!image.parentNode) node.prepend(image);
}
function meal(key) {
  const [i, large, ...extras] = Array.from(key, Number);
  const name = [
    menu[i][0] + (large ? " (large)" : ""),
    ...extras.map((n) => menu[n][0]),
  ].join(" + ");
  const price =
    menu[i][2] + large * 1000 + extras.reduce((sum, n) => sum + menu[n][2], 0);
  return { name, price };
}
let selected;
function mealKey() {
  return (
    selected +
    el("portion").value +
    Array.from(
      el("options").querySelectorAll(":checked[type=checkbox]"),
      (box) => box.value,
    ).join("") +
    el("drink").value
  );
}
function showPrice() {
  el("addMeal").textContent = "Add to bag · " + money(meal(mealKey()).price);
}
function add(i) {
  if (menu[i][3] !== "Mains") return put(i + "0");
  selected = i;
  el("options").reset();
  el("dish").textContent = menu[i][0];
  showPrice();
  el("custom").showModal();
}
el("options").onchange = showPrice;
el("cancelMeal").onclick = () => el("custom").close();
el("options").onsubmit = (e) => {
  e.preventDefault();
  el("custom").close();
  put(mealKey());
};
function put(key) {
  bag.set(key, (bag.get(key) || 0) + 1);
  renderBag();
  el("toast").textContent = menu[key[0]][0] + " added to bag";
  clearTimeout(timer);
  timer = setTimeout(() => (el("toast").textContent = ""), 1800);
}
function renderMenu() {
  const query = el("search").value.trim().toLowerCase();
  for (const button of el("filters").children)
    button.setAttribute("aria-pressed", button.textContent === category);
  el("dishes").replaceChildren();
  menu.forEach(([name, description, price, type], i) => {
    if (
      category === "Favourites"
        ? !favourites.has(i)
        : category !== "All" && category !== type
    )
      return;
    if (!(name + " " + description).toLowerCase().includes(query)) return;
    const card = document.createElement("article");
    card.innerHTML = /* HTML */ `<div class="photo">
        <button
          class="like"
          aria-label="Favourite ${name}"
          aria-pressed="${favourites.has(i)}"
        >
          ${favourites.has(i) ? "♥" : "♡"}
        </button>
      </div>
      <h3>${name}</h3>
      <p>${description}</p>
      <div class="bar">
        <strong>${money(price)}</strong>
        <button aria-label="Add ${name}">+</button>
      </div>`;
    photo(card.firstElementChild, i);
    const [heart, plus] = card.querySelectorAll("button");
    heart.onclick = () => {
      if (favourites.has(i)) favourites.delete(i);
      else favourites.add(i);
      save("likes", [...favourites]);
      heart.textContent = favourites.has(i) ? "♥" : "♡";
      heart.setAttribute("aria-pressed", favourites.has(i));
      if (category === "Favourites") renderMenu();
    };
    plus.onclick = () => add(i);
    el("dishes").append(card);
  });
  if (!el("dishes").children.length)
    el("dishes").textContent =
      "No dishes here yet. Try another filter or search.";
}
for (const type of ["All", "Mains", "Sides", "Drinks", "Favourites"]) {
  const button = document.createElement("button");
  button.textContent = type;
  button.onclick = () => {
    category = type;
    renderMenu();
  };
  el("filters").append(button);
}
el("search").oninput = renderMenu;
menu.forEach(([name, , price], i) => {
  const tile = document.createElement("button");
  tile.className = "photo";
  tile.setAttribute("aria-label", "View " + name);
  photo(tile, i);
  tile.onclick = () => {
    photo(el("viewer").firstElementChild, i);
    el("viewer").querySelector("h3").textContent = name;
    el("viewer").showModal();
  };
  el("photos").append(tile);
  if (i === 0 || i === 3) {
    const row = document.createElement("article");
    row.innerHTML = /* HTML */ `<div class="photo"></div>
      <strong>${name}<br />${money(price)}</strong
      ><button aria-label="Add special ${name}">+</button>`;
    photo(row.firstElementChild, i);
    row.lastElementChild.onclick = () => add(i);
    el("picks").append(row);
  }
});
el("viewer").querySelector("button").onclick = () => el("viewer").close();
el("special").onclick = () => add(0);

function renderBag() {
  save("lines", Array.from(bag));
  const count = Array.from(bag.values()).reduce((a, b) => a + b, 0);
  el("count").textContent = count;
  el("items").textContent = count ? "" : "Your bag is empty.";
  el("checkout").hidden = !count;
  let total = 0;
  const lines = [];
  bag.forEach((qty, i) => {
    const { name, price } = meal(i);
    total += qty * price;
    lines.push(qty + " × " + name + " — " + money(qty * price));
    const row = document.createElement("article");
    row.innerHTML = /* HTML */ `<div>
        <h3>${name}</h3>
        ${money(qty * price)}
      </div>
      <div class="step">
        <button aria-label="Decrease ${name}">−</button>${qty}<button
          aria-label="Increase ${name}"
        >
          +
        </button>
      </div>`;
    row.querySelectorAll("button").forEach((button, index) => {
      button.onclick = () => {
        const next = qty + (index ? 1 : -1);
        if (next) bag.set(i, next);
        else bag.delete(i);
        renderBag();
        (
          el("items").querySelector(
            '[aria-label="' + button.ariaLabel + '"]',
          ) || el("closeCart")
        ).focus();
      };
    });
    el("items").append(row);
  });
  const keys = Array.from(bag.keys());
  const discount =
    keys.some((k) => /^[01]/.test(k)) && keys.some((k) => /[45]/.test(k))
      ? Math.round(total * 0.1)
      : 0;
  el("saving").textContent = discount
    ? "10% meal offer −" + money(discount)
    : "";
  if (discount) lines.push(el("saving").textContent);
  el("total").textContent = money(total - discount);
  lines.push("Food and drinks total " + money(total - discount));
  draft = lines.join("\n");
}
el("openCart").onclick = () => el("cart").showModal();
el("closeCart").onclick = () => el("cart").close();
el("method").onchange = () => {
  const delivery = el("method").value === "Delivery";
  el("locationField").hidden = !delivery;
  el("address").required = delivery;
  el("address").disabled = !delivery;
};
el("method").onchange();
let booking = false;
function review(title, message) {
  booking = !el("cart").open;
  el("title").textContent = title;
  el("summary").textContent = message;
  el("confirm").textContent = booking ? "Simulate booking" : "Place demo order";
  el("review").showModal();
}
el("back").onclick = () => el("review").close();
el("checkout").onsubmit = (e) => {
  e.preventDefault();
  review(
    "Confirm order",
    draft +
      "\n" +
      (el("method").value === "Pickup"
        ? "Pickup"
        : "Delivery to " + el("address").value.trim() + "\nDelivery included"),
  );
};
const lagosNow = () =>
  new Date(Date.now() + 3600000).toISOString().slice(0, 16);
el("day").min = lagosNow().slice(0, 10);
el("booking").oninput = () => el("day").setCustomValidity("");
el("booking").onsubmit = (e) => {
  e.preventDefault();
  const { guest, guests, day, time } = Object.fromEntries(
    new FormData(e.target),
  );
  if (day + "T" + time <= lagosNow()) {
    el("day").setCustomValidity("Select a future date and time in Nigeria.");
    return el("day").reportValidity();
  }
  review(
    "Table request",
    `Table for ${guests} on ${day} at ${time} WAT.\nName: ${guest.trim()}`,
  );
};
// The simulation uses no network and keeps contact details out of storage.
let clock;
el("confirm").onclick = () => {
  const delivery = el("method").value === "Delivery";
  el("review").close();
  el("summary").textContent = "";
  el("steps").replaceChildren();
  if (booking) {
    el("booking").reset();
    el("progressTitle").textContent = "Demo booking complete";
    el("status").textContent =
      "You finished the preview. No table has been reserved.";
  } else {
    el("cart").close();
    bag.clear();
    renderBag();
    el("checkout").reset();
    el("method").onchange();
    el("progressTitle").textContent = "Demo order placed";
    const stages = delivery
      ? ["Preparing", "Out for delivery", "Delivered"]
      : ["Preparing", "Ready for pickup", "Collected"];
    const items = stages.map((stage) => {
      const item = document.createElement("li");
      item.textContent = stage;
      el("steps").append(item);
      return item;
    });
    let current = 0;
    function advance() {
      items.forEach((item, i) =>
        item.setAttribute("aria-current", i === current ? "step" : "false"),
      );
      el("status").textContent =
        stages[current] +
        " · " +
        (current === 2 ? "Preview complete" : "Next step in 3 seconds");
      if (++current < 3) clock = setTimeout(advance, 3000);
    }
    advance();
  }
  el("progress").showModal();
};
el("done").onclick = () => el("progress").close();
el("progress").onclose = () => clearTimeout(clock);
el("address").oninput = (e) => {
  const value = e.target.value.trim();
  e.target.setCustomValidity(
    value.length < 5
      ? "Enter a sample street address with at least five characters."
      : "",
  );
};
function theme(dark) {
  document.body.classList.toggle("dark", dark);
  el("theme").textContent = dark ? "☀" : "☾";
  el("theme").setAttribute("aria-pressed", dark);
}
theme(load("dark", matchMedia("(prefers-color-scheme: dark)").matches));
el("theme").onclick = () => {
  const dark = !document.body.classList.contains("dark");
  theme(dark);
  save("dark", dark);
};
function navigation(open) {
  el("links").classList.toggle("open", open);
  el("toggle").setAttribute("aria-expanded", open);
}
el("toggle").onclick = () =>
  navigation(!el("links").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!el("toggle").contains(e.target)) navigation(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") navigation(false);
});
renderMenu();
renderBag();
