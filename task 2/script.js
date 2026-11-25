// ---------- State ----------
const expressionEl = document.getElementById("expression");
const valueEl = document.getElementById("value");
const keysEl = document.getElementById("keys");

const SYMBOLS = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const MAX_DIGITS = 12;

let current = "0";      // number being typed / shown
let previous = null;    // left-hand operand
let operator = null;    // pending operator
let overwrite = false;  // next digit starts a new number
let lastExpression = ""; // shown after pressing =
let error = null;       // error message, if any

// ---------- Helpers ----------
function format(str) {
  if (str.includes("e")) return str;
  const negative = str.startsWith("-");
  const [int, dec] = (negative ? str.slice(1) : str).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (negative ? "-" : "") + grouped + (dec !== undefined ? "." + dec : "");
}

function calculate(a, b, op) {
  a = parseFloat(a);
  b = parseFloat(b);
  let result;
  switch (op) {
    case "+": result = a + b; break;
    case "-": result = a - b; break;
    case "*": result = a * b; break;
    case "/":
      if (b === 0) return null;
      result = a / b;
      break;
  }
  // Trim floating point noise (0.1 + 0.2 → 0.3)
  return String(parseFloat(result.toPrecision(12)));
}

function showError(message) {
  error = message;
  current = "0";
  previous = null;
  operator = null;
  lastExpression = "";
  overwrite = true;
}

function clearError() {
  if (error) {
    error = null;
    current = "0";
  }
}

// ---------- Actions ----------
function inputDigit(digit) {
  clearError();
  if (overwrite) {
    current = digit;
    overwrite = false;
    lastExpression = "";
  } else {
    const digits = current.replace(/[-.]/g, "").length;
    if (digits >= MAX_DIGITS) return;
    current = current === "0" ? digit : current + digit;
  }
}

function inputDecimal() {
  clearError();
  if (overwrite) {
    current = "0.";
    overwrite = false;
    lastExpression = "";
    return;
  }
  if (!current.includes(".")) current += ".";
}

function chooseOperator(op) {
  clearError();
  lastExpression = "";
  if (operator && !overwrite) {
    // Chain: 2 + 3 × → compute 2 + 3 first
    const result = calculate(previous, current, operator);
    if (result === null) return showError("Can't divide by zero");
    previous = result;
    current = result;
  } else if (!operator) {
    previous = current;
  }
  operator = op;
  overwrite = true;
}

function equals() {
  if (error || !operator || previous === null) return;
  const a = previous;
  const b = current;
  const result = calculate(a, b, operator);
  if (result === null) return showError("Can't divide by zero");
  lastExpression = `${format(a)} ${SYMBOLS[operator]} ${format(b)} =`;
  current = result;
  previous = null;
  operator = null;
  overwrite = true;
}

function clearAll() {
  current = "0";
  previous = null;
  operator = null;
  overwrite = false;
  lastExpression = "";
  error = null;
}

function deleteLast() {
  if (error) return clearAll();
  if (overwrite) return;
  current = current.length > 1 && !(current.length === 2 && current.startsWith("-"))
    ? current.slice(0, -1)
    : "0";
}

function percent() {
  if (error) return;
  current = String(parseFloat((parseFloat(current) / 100).toPrecision(12)));
  overwrite = true;
}

function negate() {
  if (error || current === "0") return;
  current = current.startsWith("-") ? current.slice(1) : "-" + current;
}

// ---------- Render (real-time) ----------
function render() {
  valueEl.classList.toggle("error", Boolean(error));
  valueEl.textContent = error ? error : format(current);

  const len = valueEl.textContent.length;
  valueEl.classList.toggle("long", !error && len > 9);
  valueEl.classList.toggle("longer", !error && len > 12);

  if (lastExpression) {
    expressionEl.textContent = lastExpression;
  } else if (operator) {
    expressionEl.textContent = `${format(previous)} ${SYMBOLS[operator]}`;
  } else {
    expressionEl.textContent = "";
  }

  document.querySelectorAll(".key.op").forEach((btn) => {
    btn.classList.toggle("active", operator === btn.dataset.op && overwrite);
  });
}

// ---------- Mouse / touch ----------
keysEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.num !== undefined) inputDigit(btn.dataset.num);
  else if (btn.dataset.op) chooseOperator(btn.dataset.op);
  else {
    switch (btn.dataset.action) {
      case "decimal": inputDecimal(); break;
      case "equals": equals(); break;
      case "clear": clearAll(); break;
      case "delete": deleteLast(); break;
      case "percent": percent(); break;
      case "negate": negate(); break;
    }
  }
  render();
});

// ---------- Keyboard support ----------
function flash(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 120);
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key;

  if (/^[0-9]$/.test(key)) {
    inputDigit(key);
    flash(`[data-num="${key}"]`);
  } else if (key === ".") {
    inputDecimal();
    flash('[data-action="decimal"]');
  } else if (["+", "-", "*", "/", "x", "X"].includes(key)) {
    const op = key === "x" || key === "X" ? "*" : key;
    e.preventDefault(); // stop "/" opening Firefox quick find
    chooseOperator(op);
    flash(`[data-op="${op}"]`);
  } else if (key === "Enter" || key === "=") {
    e.preventDefault(); // don't re-click a focused button
    equals();
    flash('[data-action="equals"]');
  } else if (key === "Backspace") {
    deleteLast();
    flash('[data-action="delete"]');
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    clearAll();
    flash('[data-action="clear"]');
  } else if (key === "%") {
    percent();
    flash('[data-action="percent"]');
  } else {
    return;
  }
  render();
});

render();
