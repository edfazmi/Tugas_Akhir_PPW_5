const formulaElement = document.getElementById("formula-screen");
const inputElement = document.getElementById("input-screen");
const historyElement = document.getElementById("history-list");
const memIndicator = document.getElementById("mem-indicator");

let memoryValue = 0;
let historyData = [];
let currentExpression = "";
let displayExpression = "";
let isResultDisplayed = false;

function reset() {
  currentExpression = "";
  displayExpression = "";
  isResultDisplayed = false;
  updateDisplay();
}

function updateDisplay() {
  formulaElement.innerText = displayExpression;
  const match = displayExpression.match(/(\d+\.?\d*)$/);
  if (match) {
    inputElement.value = displayExpression;
  } else {
    inputElement.value = displayExpression || "0";
  }
}

function rebuildExpressionFromDisplay(disp) {
  let expr = disp;
  expr = expr
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("π", "Math.PI")
    .replaceAll("e", "Math.E")
    .replaceAll("sin", "Math.sin")
    .replaceAll("cos", "Math.cos")
    .replaceAll("tan", "Math.tan")
    .replaceAll("log", "Math.log10")
    .replaceAll("abs", "Math.abs")
    .replaceAll("√", "Math.sqrt")
    .replaceAll("²", "**2")
    .replaceAll("^", "**");
  return expr;
}

function insert(value, type = "number") {
  if (isResultDisplayed) {
    if (type === "operator" || type === "func-suffix") {
      isResultDisplayed = false;
    } else {
      reset();
    }
  }

  let jsValue = value;

  switch (value) {
    case "×":
      jsValue = "*";
      break;
    case "÷":
      jsValue = "/";
      break;
    case "π":
      jsValue = "Math.PI";
      break;
    case "e":
      jsValue = "Math.E";
      break;
    case "√(":
      jsValue = "Math.sqrt(";
      break;
    case "sin(":
      jsValue = "Math.sin(";
      break;
    case "cos(":
      jsValue = "Math.cos(";
      break;
    case "tan(":
      jsValue = "Math.tan(";
      break;
    case "log(":
      jsValue = "Math.log10(";
      break;
    case "ln(":
      jsValue = "Math.log(";
      break;
    case "abs(":
      jsValue = "Math.abs(";
      break;
    case "^":
      jsValue = "**";
      break;
    case "^2":
      value = "²";
      jsValue = "**2";
      break;
    default:
      jsValue = value;
  }

  const lastChar = currentExpression.slice(-1);
  const isOperator = ["+", "-", "*", "/", "**"].includes(lastChar);
  const inputIsOperator = ["+", "*", "/", "**"].includes(jsValue);

  if (isOperator && inputIsOperator) {
    currentExpression = currentExpression.slice(0, -1) + jsValue;
    displayExpression = displayExpression.slice(0, -1) + value;
  } else {
    currentExpression += jsValue;
    displayExpression += value;
  }

  updateDisplay();
}

function deleteLastChar() {
  if (isResultDisplayed) {
    reset();
    return;
  }
  displayExpression = displayExpression.slice(0, -1);
  currentExpression = rebuildExpressionFromDisplay(displayExpression);
  updateDisplay();
}

function compute() {
  try {
    let finalExpression = rebuildExpressionFromDisplay(displayExpression);

    const openParens = (finalExpression.match(/\(/g) || []).length;
    const closeParens = (finalExpression.match(/\)/g) || []).length;
    if (openParens > closeParens) {
      finalExpression += ")".repeat(openParens - closeParens);
    }

    let result = new Function("return " + finalExpression)();

    if (!Number.isInteger(result)) {
      result = parseFloat(result.toFixed(8));
    }

    if (!isFinite(result) || isNaN(result)) {
      throw new Error("Math Error");
    }

    addToHistory(displayExpression, result);

    currentExpression = result.toString();
    displayExpression = result.toString();
    isResultDisplayed = true;
    updateDisplay();
  } catch (error) {
    inputElement.value = "Error";
    setTimeout(() => updateDisplay(), 1500);
  }
}

function addToHistory(expr, res) {
  const open = (expr.match(/\(/g) || []).length;
  const close = (expr.match(/\)/g) || []).length;
  if (open > close) expr += ")".repeat(open - close);

  historyData.unshift({ expression: expr, result: res });
  if (historyData.length > 20) historyData.pop();

  renderHistory();
}

function renderHistory() {
  historyElement.innerHTML = "";

  if (historyData.length === 0) {
    historyElement.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-gray-500 opacity-50"><span class="text-4xl mb-2">📊</span><p class="text-sm">Kosong</p></div>`;
    return;
  }

  historyData.forEach((item) => {
    const div = document.createElement("div");
    div.className =
      "bg-gray-800 p-3 rounded-lg border border-gray-700 cursor-pointer hover:bg-gray-700 hover:border-accent transition group";

    div.addEventListener("click", () => {
      displayExpression += item.result;
      currentExpression += item.result;
      isResultDisplayed = false;
      updateDisplay();
    });

    div.innerHTML = `
      <div class="text-xs text-gray-400 mb-1 font-mono text-right border-b border-gray-700 pb-1 break-all">${item.expression}</div>
      <div class="text-lg font-bold text-accent text-right font-mono group-hover:text-white transition">= ${item.result}</div>
    `;
    historyElement.appendChild(div);
  });
}

function clearHistory() {
  historyData = [];
  renderHistory();
}

function showMemIndicator() {
  memIndicator.classList.remove("hidden");
}

function memoryClear() {
  memoryValue = 0;
  memIndicator.classList.add("hidden");
}

function memoryRecall() {
  insert(memoryValue.toString());
}

function memoryPlus() {
  compute();
  const val = parseFloat(currentExpression);
  if (!isNaN(val)) {
    memoryValue += val;
    showMemIndicator();
  }
  isResultDisplayed = true;
}

function memoryMinus() {
  compute();
  const val = parseFloat(currentExpression);
  if (!isNaN(val)) {
    memoryValue -= val;
    showMemIndicator();
  }
  isResultDisplayed = true;
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.number) insert(btn.dataset.number, "number");
  if (btn.dataset.operator) insert(btn.dataset.operator, "operator");
  if (btn.dataset.insert) insert(btn.dataset.insert, "func");

  if (btn.dataset.action === "compute") compute();
  if (btn.dataset.action === "clear") reset();
  if (btn.dataset.action === "delete") deleteLastChar();
  if (btn.dataset.action === "clear-history") clearHistory();

  if (btn.dataset.memory === "clear") memoryClear();
  if (btn.dataset.memory === "recall") memoryRecall();
  if (btn.dataset.memory === "plus") memoryPlus();
  if (btn.dataset.memory === "minus") memoryMinus();
});

document.addEventListener("keydown", (e) => {
  const key = e.key;

  if (/[0-9]/.test(key)) insert(key, "number");

  if (["+", "-", "*", "/"].includes(key)) {
    const map = { "*": "×", "/": "÷" };
    insert(map[key] || key, "operator");
  }

  if (key === "Enter" || key === "=") {
    e.preventDefault();
    compute();
  }

  if (key === "Backspace") deleteLastChar();
  if (key === "Escape") reset();

  if (key === "(" || key === ")") insert(key, "func");
  if (key === "^") insert("^", "func");
  if (key === ".") insert(".", "number");
});

reset();
renderHistory();
