// ===== API KEY (THIS MUST BE AT THE VERY TOP) =====
const API_KEY = "d63nie1r01ql6dj0ootgd63nie1r01ql6dj0oou0";
// ===== GLOBAL STATE =====
let balance = 10000;
let portfolio = {};
// portfolio example:
// {
//   AAPL: { shares: 2, totalCost: 350 }
// }
let trades = [];
let prices = {}; // last known price per stock, e.g. prices.AAPL = 231.5

let username = prompt("Enter Username:") || "guest";

function storageKey() {
  // Demo mode gets its OWN save slot. Fake prices and pretend trades
  // stay out of the real save, and the other way around.
  return (QUOTE_SERVER ? "MockMarket_" : "MockMarketDemo_") + username;
}

function saveData() {
  const data = { username, balance, portfolio, trades, prices };
  localStorage.setItem(storageKey(), JSON.stringify(data));
}

function loadData() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey()));
  } catch (e) {
    saved = null;
  }

  // The old broken version tried to save under keys with no username in
  // them. Those saves can't be tied to any one username, so they are NOT
  // adopted into anyone's account. They are left untouched, just in case.
  if (saved && saved.username && saved.username !== username) {
    saved = null; // belongs to a different username on a shared browser
  }

  if (saved) {
    if (typeof saved.balance === "number") balance = saved.balance;
    portfolio = saved.portfolio || {};
    trades = saved.trades || [];
    prices = saved.prices || {};
  }
  updateUI();
}

// Wait until the page is fully loaded before reading saved data,
// otherwise the script runs before the elements exist and crashes.
window.addEventListener("DOMContentLoaded", function () {
  loadData();
});

let currentSymbol = null;
let currentPrice = null;
let searchSeq = 0; // newest search wins; older in-flight searches are ignored

// Symbols come from typed input and saved data, so escape them before
// putting them into innerHTML.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Stock symbols only: starts with a letter, then letters, numbers,
// dot or dash, up to 12 characters total.
function looksLikeSymbol(symbol) {
  return /^[A-Z][A-Z0-9.-]{0,11}$/.test(symbol);
}

// Deterministic fake price for demo mode, $20.00 - $500.00.
function demoPrice(symbol) {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) {
    h = (h * 31 + symbol.charCodeAt(i)) % 100000;
  }
  return 20 + (h % 48000) / 100;
}

// ===== LOAD STOCK =====
async function loadStock() {
  // Every new search attempt (even a blank or invalid one) cancels the
  // last one: clear what can be traded on and wipe the old price, so a
  // slow or failed search can never leave a stale stock ready to trade.
  const mySeq = ++searchSeq;
  currentSymbol = null;
  currentPrice = null;
  document.getElementById("price").textContent = "";
  document.getElementById("feedback").textContent = "";

  const symbol = document.getElementById("symbol").value.trim().toUpperCase();

  if (!symbol) {
    alert("Type a stock symbol like AAPL");
    return;
  }

  if (!looksLikeSymbol(symbol)) {
    alert("That doesn't look like a stock symbol. Try one like AAPL.");
    return;
  }

  // Demo mode: no quote server set up yet. Clearly labeled fake price,
  // everything else (buy, sell, portfolio, saving) works, saved separately.
  if (!QUOTE_SERVER) {
    currentSymbol = symbol;
    currentPrice = demoPrice(symbol);
    prices[symbol] = currentPrice;

    document.getElementById("price").textContent =
      "DEMO " + symbol + ": $" + currentPrice.toFixed(2);

    document.getElementById("feedback").textContent =
      "Demo mode: fake price, not a live quote. Set up quote-server.js for live prices.";

    updateUI();
    saveData();
    return;
  }

  try {
    const res = await fetch(
      QUOTE_SERVER + "/quote?symbol=" + encodeURIComponent(symbol)
    );
    const data = await res.json();

    // A newer search started while this one was in flight: drop this result.
    if (mySeq !== searchSeq) return;

    if (data && data.error) {
      document.getElementById("feedback").textContent =
        "Quote server: " + data.error;
      return;
    }

    if (!data || typeof data.price !== "number") {
      document.getElementById("feedback").textContent =
        "No price returned for " + symbol + ". Check the symbol.";
      return;
    }

    currentSymbol = symbol;
    currentPrice = data.price;
    prices[symbol] = data.price;

    const companyName = data.name || symbol;

    document.getElementById("price").textContent =
      companyName + " (" + symbol + "): $" + currentPrice.toFixed(2);

    document.getElementById("feedback").textContent =
      "Live price loaded";

    updateUI();
    saveData();
  } catch (err) {
    if (mySeq !== searchSeq) return; // a newer search already took over
    console.error("loadStock error:", err);
    document.getElementById("feedback").textContent =
      "Error loading stock: " + err.message;
  }
}

// ===== BUY STOCK =====
function buyStock() {
  if (!currentSymbol || !currentPrice) {
    alert("Search for a stock first");
    return;
  }
  if (balance < currentPrice) {
    alert("Not enough Mock Money to buy this!");
    return;
  }
  balance -= currentPrice;

  if (!portfolio[currentSymbol]) {
    portfolio[currentSymbol] = {
      shares: 0,
      totalCost: 0
    };
  }

  portfolio[currentSymbol].shares += 1;
  portfolio[currentSymbol].totalCost += currentPrice;

  updateUI();
  saveData();
}

// ===== SELL STOCK =====
function sellStock() {
  if (!currentSymbol || !portfolio[currentSymbol]) {
    alert("You don't own this stock");
    return;
  }

  balance += currentPrice;

  portfolio[currentSymbol].shares -= 1;
  portfolio[currentSymbol].totalCost -=
    portfolio[currentSymbol].totalCost / (portfolio[currentSymbol].shares + 1);

  if (portfolio[currentSymbol].shares === 0) {
    delete portfolio[currentSymbol];
  }

  updateUI();
  saveData();
}

// ===== UPDATE UI =====
function updateUI() {
  document.getElementById("balance").textContent =
    "Balance: $" + balance.toFixed(2);

  const portfolioDiv = document.getElementById("portfolio");
  const totalPLDiv = document.getElementById("totalPL");

  if (Object.keys(portfolio).length === 0) {
    portfolioDiv.innerHTML = "Portfolio: none";
    totalPLDiv.textContent = "Total P/L: $0.00 (0.00%)";
    return;
  }

  let html = "";
  let totalProfit = 0;
  let totalInvested = 0;

  for (let symbol in portfolio) {
    const stock = portfolio[symbol];
    const avgPrice = stock.totalCost / stock.shares;

    html += `
      <div style="margin-bottom: 12px;">
        <strong>${escapeHtml(symbol)}</strong><br>
        Shares: ${stock.shares}<br>
        Avg Price: $${avgPrice.toFixed(2)}<br>
    `;

    // Each stock uses ITS OWN last looked-up price, so owning more
    // than one stock doesn't mix up the gain math.
    if (typeof prices[symbol] === "number") {
      const profit = (prices[symbol] - avgPrice) * stock.shares;
      const percent = (profit / stock.totalCost) * 100;
      const sign = profit >= 0 ? "+" : "";

      totalProfit += profit;
      totalInvested += stock.totalCost;

      html += `P/L: ${sign}$${profit.toFixed(2)} (${sign}${percent.toFixed(2)}%)\n`;
    } else {
      html += `P/L: search this stock to update\n`;
    }

    html += `</div>`;
  }

  if (totalInvested > 0) {
    const totalPercent = (totalProfit / totalInvested) * 100;
    const totalSign = totalProfit >= 0 ? "+" : "";

    totalPLDiv.textContent =
      `Total P/L: ${totalSign}$${totalProfit.toFixed(2)} (${totalSign}${totalPercent.toFixed(2)}%)`;
  } else {
    totalPLDiv.textContent = "Total P/L: search your stocks to update";
  }

  portfolioDiv.innerHTML = html;
}

// ===== STOCK MARKET CHALLENGES =====
const questions = [
  {
    q: "What hours are the Stock Exchange open?",
    options: [
      "9:30 am to 4:00 pm",
      "10:45 am to 530 pm",
      "11:00 am to 330 pm"
    ],
    correct: 0,
    reward: 750 },
  {
    q: "What does a bull market mean?",
    options: [
      "A market where stocks are rising or are expected to rise",
      "A market where stocks are falling",
      "A low point in the market so you should buy while its low"
    ],
    correct: 0,
    reward: 750 },
  {
    q: "When is the best time to buy a stock?",
    options: [
      "When it's at it's peak and going up",
      "When it's flat and barely doing anything",
      "When it's low and at a dip"
    ],
    correct: 2,
    reward: 750 },
  {
    q: "What does owning a stock mean?",
    options: [
      "You own part of a company",
      "You loan money to the government",
      "You get guaranteed profit"
    ],
    correct: 0,
    reward: 750 },

  {
    q: "What usually reduces investment risk?",
    options: [
      "Buying one stock",
      "Diversification",
      "Selling at a dip"
    ],
    correct: 1,
    reward: 750 }
  ,
  {
    q: "What is a dividend?",
    options: [
      "A company profit payment",
      "A stock price drop",
      "A trading fee"
    ],
    correct: 0,
    reward: 750
  },
  {
    q: "Long-term investors usually focus on:",
    options: [
      "Daily price changes",
      "Company growth",
      "Market rumors"
    ],
    correct: 1,
    reward: 750
  }
];

let currentQuestion = null;

function newQuestion() {
  const i = Math.floor(Math.random() * questions.length);
  currentQuestion = questions[i];

  document.getElementById("challengeQuestion").textContent =
    currentQuestion.q;

  document.getElementById("opt0").textContent =
    currentQuestion.options[0];
  document.getElementById("opt1").textContent =
    currentQuestion.options[1];
  document.getElementById("opt2").textContent =
    currentQuestion.options[2];

  document.getElementById("challengeResult").textContent = "";
}

function answerQuestion(choice) {
  if (!currentQuestion) return;

  if (choice === currentQuestion.correct) {
    balance += currentQuestion.reward;
    updateUI();
    saveData();

    document.getElementById("challengeResult").textContent =
      `✅ Correct! +$${currentQuestion.reward}`;
  } else {
    document.getElementById("challengeResult").textContent =
      "❌ Incorrect. Try again.";
  }

  currentQuestion = null;
}
