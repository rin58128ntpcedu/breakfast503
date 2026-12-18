// ==========================================
// 早餐點餐系統 — 主程式邏輯
// ==========================================

const cart = {}; // { itemId: quantity }
let currentOrderStatus = {
  isLocked: false,
  lockReason: "",
  deliveryDateISO: "",
  deliveryDateDisplay: ""
};
let lastReceiptText = "";

document.addEventListener("DOMContentLoaded", () => {
  initHeaderAndStatus();
  restoreSavedTeacherInfo();
  renderMenu();
  updateTotals();
  bindEvents();
});

// 1. 初始化標題與計算結單／取餐日期
function initHeaderAndStatus() {
  document.title = STORE_CONFIG.title;
  document.getElementById("storeTitle").textContent = STORE_CONFIG.title;
  document.getElementById("storeSubtitle").textContent = STORE_CONFIG.subtitle;

  const hh = String(STORE_CONFIG.cutoffHour).padStart(2, "0");
  const mm = String(STORE_CONFIG.cutoffMinute).padStart(2, "0");
  document.getElementById("cutoffBadge").textContent = `每日 ${hh}:${mm} 結單`;

  currentOrderStatus = calculateOrderStatus(new Date());

  const dateEl = document.getElementById("deliveryDateText");
  const lockedAlert = document.getElementById("lockedAlert");
  const lockedMessage = document.getElementById("lockedMessage");
  const submitBtn = document.getElementById("submitBtn");

  if (currentOrderStatus.isLocked) {
    dateEl.textContent = "目前暫停接單";
    lockedAlert.classList.remove("hidden");
    lockedMessage.textContent = currentOrderStatus.lockReason;
    submitBtn.disabled = true;
    submitBtn.textContent = "已過結單時間";
  } else {
    dateEl.textContent = currentOrderStatus.deliveryDateDisplay;
    lockedAlert.classList.add("hidden");
  }
}

// 計算取餐日與是否鎖單
function calculateOrderStatus(now) {
  const day = now.getDay(); // 0=日, 1=一 ... 5=五, 6=六
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const cutoffMins = STORE_CONFIG.cutoffHour * 60 + STORE_CONFIG.cutoffMinute;

  // 測試模式：忽略時間鎖定，直接算下一個上課日
  if (STORE_CONFIG.debugIgnoreCutoff) {
    const addDays = day === 5 ? 3 : day === 6 ? 2 : 1;
    const target = addDaysToDate(now, addDays);
    return {
      isLocked: false,
      lockReason: "",
      deliveryDateISO: formatDateISO(target),
      deliveryDateDisplay: `${formatDateDisplay(target)}（測試模式）`
    };
  }

  // 週末判斷
  if (day === 6 || day === 0) {
    if (!STORE_CONFIG.allowWeekendOrder) {
      return {
        isLocked: true,
        lockReason: STORE_CONFIG.weekendNotice,
        deliveryDateISO: "",
        deliveryDateDisplay: ""
      };
    }
    const addDays = day === 6 ? 2 : 1; // 週六+2、週日+1 -> 週一
    const target = addDaysToDate(now, addDays);
    return {
      isLocked: false,
      lockReason: "",
      deliveryDateISO: formatDateISO(target),
      deliveryDateDisplay: formatDateDisplay(target)
    };
  }

  // 平日判斷：超過 12:30 就鎖單
  if (currentMins >= cutoffMins) {
    return {
      isLocked: true,
      lockReason: STORE_CONFIG.lateNotice,
      deliveryDateISO: "",
      deliveryDateDisplay: ""
    };
  }

  // 平日 12:30 前：週五送下週一(+3)，週一至四送明天(+1)
  const addDays = day === 5 ? 3 : 1;
  const target = addDaysToDate(now, addDays);
  return {
    isLocked: false,
    lockReason: "",
    deliveryDateISO: formatDateISO(target),
    deliveryDateDisplay: formatDateDisplay(target)
  };
}

function addDaysToDate(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(date) {
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = weekdays[date.getDay()];
  return `${y}/${m}/${d}（週${w}）`;
}

// 2. 載入上次儲存的老師稱呼與位置
function restoreSavedTeacherInfo() {
  const savedName = localStorage.getItem("breakfast_teacherName");
  const savedLoc = localStorage.getItem("breakfast_location");
  if (savedName) document.getElementById("teacherName").value = savedName;
  if (savedLoc) document.getElementById("location").value = savedLoc;
}

// 3. 渲染菜單
function renderMenu() {
  const container = document.getElementById("menuContainer");
  container.innerHTML = "";

  MENU_CATEGORIES.forEach((cat) => {
    const items = MENU_ITEMS.filter(
      (item) => item.category === cat.id && item.available
    );
    if (items.length === 0) return;

    const block = document.createElement("div");
    block.className = "category-block";

    block.innerHTML = `
      <div class="category-header">
        <h3>${cat.label}</h3>
        <span>${cat.note || ""}</span>
      </div>
      <div class="menu-list">
        ${items
          .map(
            (item) => `
          <div class="menu-row" id="row-${item.id}">
            <span class="item-name">${item.name}</span>
            <span class="item-price">$${item.price}</span>
            <div class="qty-control">
              <button type="button" class="qty-btn" data-action="minus" data-id="${item.id}" aria-label="減少 ${item.name}" ${currentOrderStatus.isLocked ? "disabled" : ""}>−</button>
              <span class="qty-value" id="qty-${item.id}">0</span>
              <button type="button" class="qty-btn" data-action="plus" data-id="${item.id}" aria-label="增加 ${item.name}" ${currentOrderStatus.isLocked ? "disabled" : ""}>+</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
    container.appendChild(block);
  });
}

// 4. 綁定事件
function bindEvents() {
  document.getElementById("menuContainer").addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn");
    if (!btn || currentOrderStatus.isLocked) return;

    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const currentQty = cart[id] || 0;

    if (action === "plus") {
      cart[id] = currentQty + 1;
    } else if (action === "minus" && currentQty > 0) {
      cart[id] = currentQty - 1;
      if (cart[id] === 0) delete cart[id];
    }

    updateRowUI(id);
    updateTotals();
  });

  document.getElementById("submitBtn").addEventListener("click", handleSubmit);

  document.getElementById("closeModalBtn").addEventListener("click", () => {
    document.getElementById("receiptModal").classList.add("hidden");
  });

  document.getElementById("copyReceiptBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lastReceiptText);
      const btn = document.getElementById("copyReceiptBtn");
      btn.textContent = "已複製！";
      setTimeout(() => (btn.textContent = "複製明細留存"), 1800);
    } catch {
      alert("複製失敗，請手動截圖保存。");
    }
  });
}

function updateRowUI(id) {
  const qty = cart[id] || 0;
  document.getElementById(`qty-${id}`).textContent = qty;
  const row = document.getElementById(`row-${id}`);
  row.classList.toggle("has-qty", qty > 0);
}

function updateTotals() {
  let totalCount = 0;
  let totalPrice = 0;

  MENU_ITEMS.forEach((item) => {
    const qty = cart[item.id] || 0;
    if (qty > 0) {
      totalCount += qty;
      totalPrice += item.price * qty;
    }
  });

  document.getElementById("totalCount").textContent = totalCount;
  document.getElementById("totalPrice").textContent = totalPrice;
}

// 5. 送出訂單到 Google Apps Script
async function handleSubmit() {
  // 送出前再次檢查是否剛好跨過 12:30
  const latestStatus = calculateOrderStatus(new Date());
  if (latestStatus.isLocked) {
    initHeaderAndStatus();
    alert(latestStatus.lockReason);
    return;
  }

  const teacherName = document.getElementById("teacherName").value.trim();
  const location = document.getElementById("location").value.trim();
  const note = document.getElementById("orderNote").value.trim();

  if (!teacherName) {
    alert("請填寫您的「稱呼」喔！");
    document.getElementById("teacherName").focus();
    return;
  }
  if (!location) {
    alert("請填寫「辦公室／教室位置」，方便小朋友送餐！");
    document.getElementById("location").focus();
    return;
  }

  const orderedItems = MENU_ITEMS.filter((item) => (cart[item.id] || 0) > 0).map(
    (item) => {
      const qty = cart[item.id];
      const catObj = MENU_CATEGORIES.find((c) => c.id === item.category);
      return {
        category: catObj ? catObj.label : "",
        name: item.name,
        price: item.price,
        qty: qty,
        subtotal: item.price * qty
      };
    }
  );

  if (orderedItems.length === 0) {
    alert("您還沒勾選任何餐點喔！");
    return;
  }

  if (!STORE_CONFIG.gasUrl || STORE_CONFIG.gasUrl.includes("請貼上")) {
    alert("系統尚未設定 Google 試算表網址，請先更新 data.js 裡的 gasUrl。");
    return;
  }

  // 記住老師資料
  localStorage.setItem("breakfast_teacherName", teacherName);
  localStorage.setItem("breakfast_location", location);

  const totalPrice = orderedItems.reduce((sum, i) => sum + i.subtotal, 0);
  const itemsSummary = orderedItems.map((i) => `${i.name} x${i.qty}`).join("、");

  const payload = {
    deliveryDate: latestStatus.deliveryDateISO,
    teacherName,
    location,
    note,
    itemsSummary,
    totalPrice,
    items: orderedItems
  };

  const submitBtn = document.getElementById("submitBtn");
  submitBtn.disabled = true;
  submitBtn.textContent = "送出中...";

  try {
    const res = await fetch(STORE_CONFIG.gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (data.status !== "success") {
      throw new Error(data.message || "寫入失敗");
    }

    // 組合回執內容
    lastReceiptText = [
      `訂單編號：${data.orderId}`,
      `預計送達：${latestStatus.deliveryDateDisplay}`,
      `訂購人：${teacherName}（${location}）`,
      `餐點明細：`,
      ...orderedItems.map((i) => `  ・${i.name} x${i.qty}（$${i.subtotal}）`),
      note ? `備註：${note}` : null,
      `合計金額：NT$ ${totalPrice}`
    ]
      .filter(Boolean)
      .join("\n");

    document.getElementById("receiptContent").textContent = lastReceiptText;
    document.getElementById("receiptModal").classList.remove("hidden");

    // 清空購物車與備註
    Object.keys(cart).forEach((id) => {
      delete cart[id];
      updateRowUI(id);
    });
    document.getElementById("orderNote").value = "";
    updateTotals();
  } catch (err) {
    console.error(err);
    alert("訂單送出失敗，請檢查網路連線，或直接至 503 班洽詢。");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "送出訂單";
  }
}
