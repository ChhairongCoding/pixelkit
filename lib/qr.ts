// QR Code Model 2, byte mode, level L. Version tables follow ISO/IEC 18004.
const checkBytes = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const blockCounts = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
export const maxQrBytes = 2953;

type Matrix = number[][];
const cell = (value: number, index: number) => (value >>> index) & 1;

function totalBytes(version: number) {
  let modules = (16 * version + 128) * version + 64;
  if (version > 1) {
    const centers = Math.floor(version / 7) + 2;
    modules -= 25 * (centers * centers - 3) - 10 * (centers - 2);
  }
  if (version >= 7) modules -= 36;
  return Math.floor(modules / 8);
}

function multiply(left: number, right: number) {
  let value = 0;
  while (right) {
    if (right & 1) value ^= left;
    left <<= 1;
    if (left & 0x100) left ^= 0x11d;
    right >>>= 1;
  }
  return value;
}

function interleave(data: number[], version: number) {
  const degree = checkBytes[version];
  const blockCount = blockCounts[version];
  const shortLength = Math.floor(data.length / blockCount);
  const shortCount = blockCount - data.length % blockCount;
  let generator = [1];
  let root = 1;
  for (let term = 0; term < degree; term++) {
    const expanded = [...generator, 0];
    generator.forEach((value, index) => { expanded[index + 1] ^= multiply(value, root); });
    generator = expanded;
    root = multiply(root, 2);
  }

  let offset = 0;
  const blocks = Array.from({ length: blockCount }, (_, index) => {
    const length = shortLength + Number(index >= shortCount);
    const bytes = data.slice(offset, offset + length);
    offset += length;
    const division = [...bytes, ...Array<number>(degree).fill(0)];
    for (let column = 0; column < length; column++) {
      const factor = division[column];
      generator.forEach((value, term) => { division[column + term] ^= multiply(value, factor); });
    }
    return { bytes, parity: division.slice(length) };
  });

  const result: number[] = [];
  for (const key of ["bytes", "parity"] as const) {
    const longest = Math.max(...blocks.map((block) => block[key].length));
    for (let column = 0; column < longest; column++) {
      for (const block of blocks) {
        if (column < block[key].length) result.push(block[key][column]);
      }
    }
  }
  return result;
}

function writeFormat(matrix: Matrix, mask: number) {
  const size = matrix.length;
  const format = 8 | mask; // Level L uses the two-bit value 01.
  let remainder = format << 10;
  for (let bit = 14; bit >= 10; bit--) {
    if (cell(remainder, bit)) remainder ^= 0x537 << (bit - 10);
  }
  const bits = ((format << 10) | remainder) ^ 0x5412;
  for (let bit = 0; bit < 15; bit++) {
    const value = cell(bits, bit);
    if (bit < 8) {
      matrix[bit + Number(bit >= 6)][8] = value;
      matrix[8][size - 1 - bit] = value;
    } else {
      matrix[8][bit === 8 ? 7 : 14 - bit] = value;
      matrix[size - 15 + bit][8] = value;
    }
  }
  matrix[size - 8][8] = 1;
}

function functionPatterns(version: number) {
  const size = 17 + 4 * version;
  const matrix = Array.from({ length: size }, () => Array<number>(size).fill(-1));
  for (let index = 0; index < size; index++) {
    matrix[6][index] = matrix[index][6] = Number(index % 2 === 0);
  }

  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (y + dy < 0 || y + dy >= size || x + dx < 0 || x + dx >= size) continue;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        matrix[y + dy][x + dx] = Number(ring !== 2 && ring !== 4);
      }
    }
  }

  if (version > 1) {
    const count = Math.floor(version / 7) + 2;
    const spacing = 2 * Math.floor((version * 8 + count * 3 + 5) / (4 * (count - 1)));
    const last = size - 7;
    const centers = [6, ...Array.from({ length: count - 1 }, (_, index) => last - (count - 2 - index) * spacing)];
    for (const y of centers) {
      for (const x of centers) {
        if ((x === 6 && (y === 6 || y === last)) || (x === last && y === 6)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            matrix[y + dy][x + dx] = Number(Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
  }

  if (version >= 7) {
    let remainder = version << 12;
    for (let bit = 17; bit >= 12; bit--) {
      if (cell(remainder, bit)) remainder ^= 0x1f25 << (bit - 12);
    }
    const bits = (version << 12) | remainder;
    for (let bit = 0; bit < 18; bit++) {
      const x = size - 11 + bit % 3;
      const y = Math.floor(bit / 3);
      matrix[y][x] = matrix[x][y] = cell(bits, bit);
    }
  }
  writeFormat(matrix, 0);
  return matrix;
}

const masks = [
  (x: number, y: number) => (x + y) % 2,
  (_x: number, y: number) => y % 2,
  (x: number) => x % 3,
  (x: number, y: number) => (x + y) % 3,
  (x: number, y: number) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
  (x: number, y: number) => (x * y) % 2 + (x * y) % 3,
  (x: number, y: number) => ((x * y) % 2 + (x * y) % 3) % 2,
  (x: number, y: number) => ((x + y) % 2 + (x * y) % 3) % 2,
];

function maskPenalty(matrix: Matrix) {
  const size = matrix.length;
  let score = 0;
  let dark = 0;
  for (let y = 0; y < size; y++) {
    let rowRun = 0;
    let columnRun = 0;
    let rowBits = 0;
    let columnBits = 0;
    for (let x = 0; x < size; x++) {
      const value = matrix[y][x];
      dark += value;
      rowRun = x > 0 && value === matrix[y][x - 1] ? rowRun + 1 : 1;
      columnRun = x > 0 && matrix[x][y] === matrix[x - 1][y] ? columnRun + 1 : 1;
      if (rowRun >= 5) score += rowRun === 5 ? 3 : 1;
      if (columnRun >= 5) score += columnRun === 5 ? 3 : 1;
      if (y > 0 && x > 0 && value === matrix[y - 1][x] &&
        value === matrix[y][x - 1] && value === matrix[y - 1][x - 1]) score += 3;

      rowBits = ((rowBits << 1) | value) & 0x7ff;
      columnBits = ((columnBits << 1) | matrix[x][y]) & 0x7ff;
      if (x >= 10) {
        if (rowBits === 0x05d || rowBits === 0x5d0) score += 40;
        if (columnBits === 0x05d || columnBits === 0x5d0) score += 40;
      }
    }
  }
  return score + Math.floor(Math.abs(20 * dark / (size * size) - 10)) * 10;
}

export function encodeQr(text: string): Matrix {
  const input = new TextEncoder().encode(text);
  const unicode = input.some((byte) => byte >= 128);
  let version = 1;
  let dataBytes = 0;
  for (; version <= 40; version++) {
    dataBytes = totalBytes(version) - blockCounts[version] * checkBytes[version];
    const overhead = (version < 10 ? 12 : 20) + (unicode ? 12 : 0);
    if (input.length * 8 + overhead <= dataBytes * 8) break;
  }
  if (version > 40) throw new RangeError("This text is too long for a QR code.");

  const bits: number[] = [];
  function append(value: number, width: number) {
    for (let index = width - 1; index >= 0; index--) bits.push(cell(value, index));
  }
  if (unicode) {
    append(7, 4); // ECI mode.
    append(26, 8); // UTF-8.
  }
  append(4, 4);
  append(input.length, version < 10 ? 8 : 16);
  input.forEach((byte) => append(byte, 8));
  append(0, Math.min(4, dataBytes * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const bytes: number[] = [];
  for (let offset = 0; offset < bits.length; offset += 8) {
    bytes.push(bits.slice(offset, offset + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  for (let pad = 0; bytes.length < dataBytes; pad++) bytes.push(pad % 2 ? 0x11 : 0xec);

  const codewords = interleave(bytes, version);
  const template = functionPatterns(version);
  const size = template.length;
  const positions: Array<[number, number]> = [];
  let upwards = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let row = 0; row < size; row++) {
      const y = upwards ? size - 1 - row : row;
      for (const x of [right, right - 1]) {
        if (template[y][x] === -1) positions.push([x, y]);
      }
    }
    upwards = !upwards;
  }

  let best = template;
  let bestPenalty = Infinity;
  masks.forEach((mask, index) => {
    const matrix = template.map((row) => row.slice());
    positions.forEach(([x, y], offset) => {
      const byte = codewords[offset >>> 3] ?? 0;
      matrix[y][x] = cell(byte, 7 - offset % 8) ^ Number(mask(x, y) === 0);
    });
    writeFormat(matrix, index);
    const penalty = maskPenalty(matrix);
    if (penalty < bestPenalty) {
      best = matrix;
      bestPenalty = penalty;
    }
  });
  return best;
}
