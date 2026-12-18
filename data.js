// ==========================================
// 早餐點餐系統 — 總設定與菜單（日後修改都改這支檔）
// ==========================================

const STORE_CONFIG = {
  // 1. 部署完 Google Apps Script 後，把「網頁應用程式網址」貼在這裡
  gasUrl: "https://script.google.com/macros/s/AKfycbwc5EjbiO6l9FdF6hplUrimNsX8k-GtvNpZ04IPL-3bWe9-UV09lWVp9-2rJi3e32iZYQ/exec",

  // 2. 網頁標題與副標題
  title: "晨間早餐代訂點菜單",
  subtitle: "今日訂購、明日送達（週五訂購為下週一送達）",

  // 3. 每日結單時間設定（24小時制）
  cutoffHour: 12,
  cutoffMinute: 30,

  // 4. 超過結單時間的鎖單提示訊息
  lateNotice: "已超過今日 12:30 結單時間，線上點餐已鎖定。如需加點，請直接至 503 班找當事小朋友加點喔！",

  // 5. 週末是否開放線上訂「下週一」的早餐？（false = 週末鎖單；true = 週末可訂下週一）
  allowWeekendOrder: false,
  weekendNotice: "假日暫停線上點餐，請於上課日 12:30 前訂購，或直接至 503 班洽詢。",

  // 6. 測試開關：如果妳在 12:30 之後要自己測試下單，先改成 true，測完記得改回 false！
  debugIgnoreCutoff: false
};

// ==========================================
// 菜單分類與品項（想暫時停賣只要把 available 改成 false）
// ==========================================
const MENU_CATEGORIES = [
  { id: "bao", label: "包子・饅頭", note: "熱呼呼手作" },
  { id: "drink", label: "飲品", note: "每日現煮" }
];

const MENU_ITEMS = [
  // --- 包子・饅頭 ---
  { id: "b01", category: "bao", name: "鮮肉包", price: 18, available: true },
  { id: "b02", category: "bao", name: "高麗菜包", price: 18, available: true },
  { id: "b03", category: "bao", name: "雪菜包", price: 18, available: true },
  { id: "b04", category: "bao", name: "辣豆干包", price: 18, available: true },
  { id: "b05", category: "bao", name: "紅豆包", price: 18, available: true },
  { id: "b06", category: "bao", name: "芋頭包", price: 18, available: true },
  { id: "b07", category: "bao", name: "黑糖饅頭", price: 18, available: true },
  { id: "b08", category: "bao", name: "白饅頭", price: 18, available: true },

  // --- 飲品 ---
  { id: "d01", category: "drink", name: "有糖豆漿", price: 15, available: true },
  { id: "d02", category: "drink", name: "無糖豆漿", price: 15, available: true },
  { id: "d03", category: "drink", name: "米漿", price: 15, available: true },
  { id: "d04", category: "drink", name: "紅茶", price: 15, available: true },
  { id: "d05", category: "drink", name: "奶茶", price: 20, available: true },
  { id: "d06", category: "drink", name: "黑豆漿", price: 20, available: true },
  { id: "d07", category: "drink", name: "薏仁漿", price: 30, available: true },
  { id: "d08", category: "drink", name: "黑芝麻漿", price: 30, available: true },
  { id: "d09", category: "drink", name: "杏仁漿", price: 30, available: true },
  { id: "d10", category: "drink", name: "豆漿紅茶", price: 20, available: true }
];
