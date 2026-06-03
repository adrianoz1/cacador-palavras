const SIZE = 5;
const defaultLetters = [
  ["U", "F", "Z", "R", "V"],
  ["M", "G", "O", "T", "A"],
  ["B", "I", "D", "H", "M"],
  ["P", "G", "M", "A", "E"],
  ["A", "N", "I", "J", "T"],
];

const rawDictionary = `
ame amo ato avo
dama dame data dote
fama fome fuga fumo
goma gota
ida iate item
mae mate mato meta mia mina miga migo moda modo moto
pato pita
rama ramo rato rota
tema tira toma tome
uma
amada amado amiga amigo amena ameno miada miado moita motim
`;

const extraScreenshotWords = [
  "ame",
  "mae",
  "amo",
  "ato",
  "ida",
  "mia",
  "mina",
  "iate",
  "tema",
  "meta",
  "mate",
  "dama",
  "dame",
  "gota",
  "rota",
  "rato",
];

const boardEl = document.querySelector("#board");
const layerEl = document.querySelector("#pathLayer");
const lettersInput = document.querySelector("#lettersInput");
const applyLetters = document.querySelector("#applyLetters");
const wordList = document.querySelector("#wordList");
const resultCount = document.querySelector("#resultCount");
const hideUsed = document.querySelector("#hideUsed");
const clearUsed = document.querySelector("#clearUsed");
const scanButton = document.querySelector("#scanButton");
const imageInput = document.querySelector("#imageInput");
const scanPanel = document.querySelector("#scanPanel");
const scanCanvas = document.querySelector("#scanCanvas");
const scanStatus = document.querySelector("#scanStatus");
const scanHelp = document.querySelector("#scanHelp");
const useScan = document.querySelector("#useScan");

let board = loadBoard();
let selected = null;
let usedWords = new Set(JSON.parse(localStorage.getItem("usedWords") || "[]"));
let scannedLetters = "";

function normalizeWord(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .toLowerCase();
}

const dictionary = [...new Set([...rawDictionary.split(/\s+/), ...extraScreenshotWords].map(normalizeWord))]
  .filter((word) => word.length >= 3)
  .sort((a, b) => b.length - a.length || a.localeCompare(b, "pt-BR"));

function loadBoard() {
  const saved = localStorage.getItem("boardLetters");
  if (!saved) return defaultLetters;
  const letters = normalizeWord(saved).toUpperCase().slice(0, SIZE * SIZE).split("");
  if (letters.length !== SIZE * SIZE) return defaultLetters;
  return Array.from({ length: SIZE }, (_, row) => letters.slice(row * SIZE, row * SIZE + SIZE));
}

function saveBoard() {
  const flat = board.flat().join("");
  localStorage.setItem("boardLetters", flat);
  lettersInput.value = flat.match(/.{1,5}/g).join(" ");
}

function renderBoard() {
  boardEl.innerHTML = "";
  board.forEach((row, rowIndex) => {
    row.forEach((letter, colIndex) => {
      const tile = document.createElement("button");
      tile.className = "tile";
      tile.type = "button";
      tile.textContent = letter;
      tile.ariaLabel = `Linha ${rowIndex + 1}, coluna ${colIndex + 1}: ${letter}`;
      tile.addEventListener("click", () => editTile(rowIndex, colIndex));
      boardEl.append(tile);
    });
  });
}

function editTile(row, col) {
  const current = board[row][col];
  const next = prompt("Letra desta casa:", current);
  const letter = normalizeWord(next || "").toUpperCase().at(0);
  if (!letter) return;
  board[row][col] = letter;
  selected = null;
  saveBoard();
  update();
}

function findPath(word) {
  const target = word.toUpperCase();
  const seen = new Set();

  function key(row, col) {
    return `${row},${col}`;
  }

  function walk(row, col, index, path) {
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return null;
    const pointKey = key(row, col);
    if (seen.has(pointKey) || board[row][col] !== target[index]) return null;

    const nextPath = [...path, { row, col }];
    if (index === target.length - 1) return nextPath;

    seen.add(pointKey);
    for (let rowDelta = -1; rowDelta <= 1; rowDelta += 1) {
      for (let colDelta = -1; colDelta <= 1; colDelta += 1) {
        if (rowDelta === 0 && colDelta === 0) continue;
        const found = walk(row + rowDelta, col + colDelta, index + 1, nextPath);
        if (found) return found;
      }
    }
    seen.delete(pointKey);
    return null;
  }

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const path = walk(row, col, 0, []);
      if (path) return path;
    }
  }
  return null;
}

function getSuggestions() {
  return dictionary
    .map((word) => ({ word, path: findPath(word) }))
    .filter((item) => item.path)
    .sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word, "pt-BR"));
}

function drawPath(path = []) {
  layerEl.innerHTML = "";
  document.querySelectorAll(".tile").forEach((tile) => tile.classList.remove("active"));
  if (!path.length) return;

  const points = path.map(({ row, col }) => {
    const x = ((col + 0.5) / SIZE) * 100;
    const y = ((row + 0.5) / SIZE) * 100;
    return `${x},${y}`;
  });

  const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  polyline.setAttribute("class", "path-line");
  polyline.setAttribute("points", points.join(" "));
  layerEl.append(polyline);

  path.forEach(({ row, col }) => {
    const index = row * SIZE + col;
    boardEl.children[index]?.classList.add("active");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("class", "path-dot");
    dot.setAttribute("cx", ((col + 0.5) / SIZE) * 100);
    dot.setAttribute("cy", ((row + 0.5) / SIZE) * 100);
    dot.setAttribute("r", 1.35);
    layerEl.append(dot);
  });
}

function renderWords() {
  const suggestions = getSuggestions();
  const visible = suggestions.filter((item) => !hideUsed.checked || !usedWords.has(item.word));
  resultCount.textContent = visible.length;
  wordList.innerHTML = "";

  visible.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `word-card${usedWords.has(item.word) ? " used" : ""}`;
    button.innerHTML = `<strong>${item.word.toUpperCase()}</strong><span>${item.word.length} letras</span>`;
    button.addEventListener("click", () => {
      selected = item;
      usedWords.add(item.word);
      localStorage.setItem("usedWords", JSON.stringify([...usedWords]));
      drawPath(item.path);
      renderWords();
    });
    wordList.append(button);
  });

  if (selected) drawPath(selected.path);
}

function update() {
  renderBoard();
  renderWords();
}

function startNewRound(letters) {
  board = Array.from({ length: SIZE }, (_, row) => letters.slice(row * SIZE, row * SIZE + SIZE));
  selected = null;
  usedWords = new Set();
  localStorage.removeItem("usedWords");
  drawPath();
  saveBoard();
  update();
}

function isPurpleTile(r, g, b) {
  return r >= 25 && r <= 95 && g <= 55 && b >= 45 && b <= 125;
}

function isWhiteLetter(r, g, b) {
  return r > 180 && g > 180 && b > 180;
}

function findTileBoxes(canvas, ctx) {
  const { width, height } = canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const visited = new Uint8Array(width * height);
  const boxes = [];
  const queue = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (visited[start]) continue;
      const offset = start * 4;
      if (!isPurpleTile(image.data[offset], image.data[offset + 1], image.data[offset + 2])) continue;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;
      visited[start] = 1;
      queue.length = 0;
      queue.push(start);

      for (let cursor = 0; cursor < queue.length; cursor += 1) {
        const index = queue[cursor];
        const px = index % width;
        const py = Math.floor(index / width);
        count += 1;
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);

        const neighbors = [index - 1, index + 1, index - width, index + width];
        neighbors.forEach((next) => {
          if (next < 0 || next >= visited.length || visited[next]) return;
          const nx = next % width;
          const ny = Math.floor(next / width);
          if (Math.abs(nx - px) + Math.abs(ny - py) !== 1) return;
          const nextOffset = next * 4;
          if (!isPurpleTile(image.data[nextOffset], image.data[nextOffset + 1], image.data[nextOffset + 2])) return;
          visited[next] = 1;
          queue.push(next);
        });
      }

      const boxWidth = maxX - minX + 1;
      const boxHeight = maxY - minY + 1;
      const area = boxWidth * boxHeight;
      const fill = count / area;
      if (boxWidth > 24 && boxHeight > 24 && fill > 0.35) {
        boxes.push({ x: minX, y: minY, width: boxWidth, height: boxHeight, count });
      }
    }
  }

  const candidates = boxes
    .filter((box) => box.width / box.height > 0.65 && box.width / box.height < 1.35)
    .sort((a, b) => b.count - a.count)
    .slice(0, SIZE * SIZE);

  if (candidates.length < SIZE * SIZE) return [];

  return candidates
    .sort((a, b) => a.y - b.y)
    .reduce((rows, box) => {
      const row = rows.find((item) => Math.abs(item[0].y - box.y) < box.height * 0.55);
      if (row) row.push(box);
      else rows.push([box]);
      return rows;
    }, [])
    .slice(0, SIZE)
    .flatMap((row) => row.sort((a, b) => a.x - b.x).slice(0, SIZE));
}

function letterMaskFromImage(ctx, box, size = 42) {
  const source = ctx.getImageData(box.x, box.y, box.width, box.height);
  let minX = box.width;
  let minY = box.height;
  let maxX = 0;
  let maxY = 0;
  const pixels = [];

  for (let y = 0; y < box.height; y += 1) {
    for (let x = 0; x < box.width; x += 1) {
      const offset = (y * box.width + x) * 4;
      const white = isWhiteLetter(source.data[offset], source.data[offset + 1], source.data[offset + 2]);
      if (!white) continue;
      pixels.push({ x, y });
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (!pixels.length) return null;

  const mask = new Uint8Array(size * size);
  const letterWidth = Math.max(1, maxX - minX + 1);
  const letterHeight = Math.max(1, maxY - minY + 1);
  pixels.forEach((pixel) => {
    const x = Math.min(size - 1, Math.floor(((pixel.x - minX) / letterWidth) * size));
    const y = Math.min(size - 1, Math.floor(((pixel.y - minY) / letterHeight) * size));
    mask[y * size + x] = 1;
  });
  return mask;
}

function templateMask(letter, size = 42) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#fff";
  ctx.font = `500 ${Math.floor(size * 0.92)}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, size / 2, size / 2 + size * 0.04);
  const image = ctx.getImageData(0, 0, size, size);
  const mask = new Uint8Array(size * size);
  for (let index = 0; index < mask.length; index += 1) {
    const offset = index * 4;
    mask[index] = image.data[offset] > 60 ? 1 : 0;
  }
  return mask;
}

const letterTemplates = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => ({
  letter,
  mask: templateMask(letter),
}));

function compareMasks(mask, template) {
  let diff = 0;
  for (let index = 0; index < mask.length; index += 1) {
    if (mask[index] !== template[index]) diff += 1;
  }
  return diff;
}

function recognizeLetter(ctx, box) {
  const mask = letterMaskFromImage(ctx, box);
  if (!mask) return "?";
  return letterTemplates
    .map((template) => ({ letter: template.letter, diff: compareMasks(mask, template.mask) }))
    .sort((a, b) => a.diff - b.diff)[0].letter;
}

function drawDetectionOverlay(ctx, boxes) {
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ff6437";
  ctx.fillStyle = "#ff6437";
  ctx.font = "700 28px Arial, sans-serif";
  boxes.forEach((box, index) => {
    ctx.strokeRect(box.x + 2, box.y + 2, box.width - 4, box.height - 4);
    ctx.fillText(String(index + 1), box.x + 8, box.y + 30);
  });
}

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function analyzeScreenshot(file) {
  scanPanel.hidden = false;
  scanStatus.textContent = "Analisando imagem";
  scanHelp.textContent = "Procurando os 25 blocos roxos do tabuleiro...";
  useScan.disabled = true;
  scannedLetters = "";

  const image = await loadImage(file);
  const maxWidth = 900;
  const scale = Math.min(1, maxWidth / image.naturalWidth);
  scanCanvas.width = Math.round(image.naturalWidth * scale);
  scanCanvas.height = Math.round(image.naturalHeight * scale);
  const ctx = scanCanvas.getContext("2d");
  ctx.drawImage(image, 0, 0, scanCanvas.width, scanCanvas.height);

  const boxes = findTileBoxes(scanCanvas, ctx);
  if (boxes.length !== SIZE * SIZE) {
    scanStatus.textContent = "Nao encontrei o tabuleiro";
    scanHelp.textContent = "Tente um print mais completo, sem corte no tabuleiro, ou digite as letras manualmente.";
    return;
  }

  scannedLetters = boxes.map((box) => recognizeLetter(ctx, box)).join("");
  drawDetectionOverlay(ctx, boxes);
  lettersInput.value = scannedLetters.match(/.{1,5}/g).join(" ");
  scanStatus.textContent = `Detectei: ${lettersInput.value}`;
  scanHelp.textContent = "Confira as letras. Se estiverem certas, toque em Usar letras.";
  useScan.disabled = scannedLetters.includes("?");
}

applyLetters.addEventListener("click", () => {
  const letters = normalizeWord(lettersInput.value).toUpperCase().slice(0, SIZE * SIZE).split("");
  if (letters.length !== SIZE * SIZE) {
    alert("Digite exatamente 25 letras, linha por linha ou tudo junto.");
    return;
  }
  startNewRound(letters);
});

hideUsed.addEventListener("change", renderWords);

clearUsed.addEventListener("click", () => {
  usedWords = new Set();
  localStorage.removeItem("usedWords");
  selected = null;
  drawPath();
  renderWords();
});

scanButton.addEventListener("click", () => imageInput.click());
imageInput.addEventListener("change", async () => {
  const file = imageInput.files?.[0];
  if (!file) return;
  try {
    await analyzeScreenshot(file);
  } catch {
    scanPanel.hidden = false;
    scanStatus.textContent = "Erro ao ler o print";
    scanHelp.textContent = "Tente outro arquivo de imagem ou digite as letras manualmente.";
  } finally {
    imageInput.value = "";
  }
});

useScan.addEventListener("click", () => {
  const letters = normalizeWord(scannedLetters).toUpperCase().slice(0, SIZE * SIZE).split("");
  if (letters.length !== SIZE * SIZE) return;
  startNewRound(letters);
  scanStatus.textContent = "Rodada atualizada";
  scanHelp.textContent = "As palavras foram recalculadas. Corrija uma casa tocando nela se alguma letra saiu errada.";
});

saveBoard();
update();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});
}
