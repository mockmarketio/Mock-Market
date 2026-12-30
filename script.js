// ===== API KEY (THIS MUST BE AT THE VERY TOP) =====
const API_KEY = "d63nie1r01ql6dj0ootgd63nie1r01ql6dj0oou0";
// ===== GLOBAL STATE =====
let balance = 10000;
let portfolio = {};

let gems = 0;

function loadGems() {
  const saved = localStorage.getItem("MockMarket_gems");
  if (saved !== null) {
    gems = Number(saved) || 0;
  }
  updateGemDisplay();
}

function saveGems() {
  localStorage.setItem("MockMarket_gems", String(gems));
}

function updateGemDisplay() {
  document.getElementById("gemBalance").textContent = gems + " gems";
}

loadGems();
let badges = [];
const BADGES = [
  {
    name: "Market Mogul", description: "You are up 2500$!", profit: 2500
  },
  {
    name: "Question Genius", description: "You got 10 questions correct in a row!", questions: 10
  },
  {
    name: "Diversified", description: "You own more than 4 different stocks", stocks: 4
  },
  {
    name: "Green Day", description: "All of your stocks are up today!", allUp: true
  },
  {
    name: "Money Making tycoon", desciption: "You're portfolio is worth 20,000$!", profit: 20000
  },
  {
    name: "Wall Street Rookie", description: "You made your first trade", stocks: 1
  }
]
// portfolio example:
// {?
///////////////////////////////////////////
//   AAPL: { shares: 2, totalCost: 350 }
// }
let username = prompt("Enter Username:") || "guest";
let trades = [];
function saveData() {
const data = {balance ,portfolio, trades};
localStorage.setItem("MockMarket_" + username, JSON.stringify(data)); 
}
function loadData() {
  let saved = null;
  try {
    saved =
    JSON.parse(localStorage.getItem("MockMarket_" + username));
  } catch (err) {
    console.error("Saved data was unreadable, starting fresh:", err);
    saved = null;
  }
  if(saved) {
    if (typeof saved.balance === "number") {
      balance = saved.balance;
    }
    if (saved.portfolio && typeof saved.portfolio === "object" && !Array.isArray(saved.portfolio)) {
      portfolio = saved.portfolio;
    }
    if (Array.isArray(saved.trades)) {
      trades = saved.trades;
    }
  }
  updateUI();
  }
let currentSymbol = null;
let currentPrice = null;
loadData()

// ===== LOAD STOCK (LIVE PRICE) =====
async function loadStock() {
  try {
    const symbol = document.getElementById("symbol").value.trim().toUpperCase();

    if (!symbol) {
      alert("Type a stock symbol like AAPL");
      return;
    }

    const url =
      "https://finnhub.io/api/v1/quote?symbol=" +
      symbol +
      "&token=" +
      API_KEY;
    const res = await fetch(url);
    const data = await res.json();

    if (!data || typeof data.c !== "number" || data.c === 0) {
      alert("No live price returned. Check symbol or API key.");
      return;
    }
    currentSymbol = symbol;
    currentPrice = data.c;
    let companyName = symbol;
    try {
      const profileUrl =
        "https://finnhub.io/api/v1/stock/profile2?symbol=" +
        symbol +
        "&token=" +
        API_KEY;
      const res2 = await fetch(profileUrl);
      const data2 = await res2.json();
      if (data2 && data2.name) {
        companyName = data2.name;
      }
    } catch (profileErr) {
      console.error("Company name lookup failed:", profileErr);
    }

    document.getElementById("price").textContent =
      companyName + " (" + symbol + "): $" + currentPrice.toFixed(2);

    document.getElementById("feedback").textContent =
      "Live price loaded";

  } catch (err) {
    console.error("loadStock error:", err);
    alert("Error loading stock. Check console.");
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
    alert("You don’t own this stock");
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
    const profit = (currentPrice - avgPrice) * stock.shares;
    const percent = (profit / stock.totalCost) * 100;

    totalProfit += profit;
    totalInvested += stock.totalCost;

    const sign = profit >= 0 ? "+" : "";

    html += `
      <div style="margin-bottom: 12px;">
        <strong>${symbol}</strong><br>
        Shares: ${stock.shares}<br>
        Avg Price: $${avgPrice.toFixed(2)}<br>
        P/L: ${sign}$${profit.toFixed(2)} (${sign}${percent.toFixed(2)}%)
      </div>
    `;
  }

  const totalPercent = (totalProfit / totalInvested) * 100;
  const totalSign = totalProfit >= 0 ? "+" : "";

  totalPLDiv.textContent =
    `Total P/L: ${totalSign}$${totalProfit.toFixed(2)} (${totalSign}${totalPercent.toFixed(2)}%)`;

  portfolioDiv.innerHTML = html;
}
// ===== STOCK MARKET CHALLENGES =====
const questions = [
  {
  q: "What hours are the Stock Exchange open?",
    options:  [
      "9:30 am to 4:00 pm",
      "10:45 am to 530 pm",
      "11:00 am to 330 pm"
    ],
    correct: 0,
    reward: 750 },
   {
    q: "What is a portfolio?",
    options:  [
      "A trading fee",
      "A stock advice app",
      "A place to see all the stocks you own"
    ],
    correct: 2,
    reward:  750 },

  {
    q: "What does a bull market mean?",
    options:  [
      "A market where stocks are rising or are expected to rise",
      "A market where stocks are falling",
      "A low point in the market so you should buy while its low"
    ],
    correct: 0,
    reward: 750 },
  {
    q: "When is the best time to buy a stock?",
    options:  [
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
      "Selling if the stock goes down",
      "Company growth"
    ],
    correct: 2,
    reward: 750
  },
  {
    q: "Which index tracks 500 of the largest publicly traded U.S. companies?",
    options: [
      "Dow Jones",
      "S&P 500",
      "Russell 2000"
    ],
    correct: 1,
    reward: 750
  },
  {
    q: "What is Wall Street?",
  options: [
    "A street in New York where the stock exchange is, used to mean the whole finance world",
    "A wall built around the stock market",
    "A type of stock you can buy"
  ],
  correct: 0,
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

    document.getElementById("challengeResult").textContent =
      `✅ Correct 750$ +$${currentQuestion.reward}`;
  } else {
    document.getElementById("challengeResult").textContent =
      "❌ Incorrect. Try again."; 
  }

  currentQuestion = null;
}
