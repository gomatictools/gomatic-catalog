// Orders product names by size, e.g. "Pila 300 x 30" < "Pila 300 x 60" < "Pila 350 x 30".
// Numbers compare as numbers (including inch fractions such as 3/4 and 1 1/4), text alphabetically.
const NUMBER = /(?<![\d./])(\d+) (\d+)\/(\d+)(?![\d./])|(?<![\d./])(\d+)\/(\d+)(?![\d./])|\d+(?:\.\d+)?/g

// Names mix Cyrillic and Latin ("Чаура" / "Caura"), so compare both in Latin.
const LATIN = Object.fromEntries('а:a б:b в:v г:g д:d ѓ:g е:e ж:z з:z ѕ:dz и:i ј:j к:k л:l љ:lj м:m н:n њ:nj о:o п:p р:r с:s т:t ќ:k у:u ф:f х:h ц:c ч:c џ:dz ш:s'
  .split(' ').map(pair => pair.split(':')))

const tokenize = (name) => {
  const text = String(name || '').toLowerCase()
    .replace(/(\d\s*)х(?=\s*[a-z]?\d)/g, '$1x')
    .replace(/[а-џ]/g, ch => LATIN[ch] ?? ch)
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[x*]\s*(?=[a-z]?\d)/g, '|') // the "x" between dimensions, with or without spaces
    .replace(/\borange\b/g, ' ') // a brand in the middle of a saw name must not break the size order
    .replace(/\s+/g, ' ')
    .trim()
  const tokens = []
  let last = 0
  for (const m of text.matchAll(NUMBER)) {
    tokens.push(text.slice(last, m.index).replace(/[\s|-]+/g, ' ').trim())
    if (m[1]) tokens.push(Number(m[1]) + Number(m[2]) / Number(m[3]))
    else if (m[4]) tokens.push(Number(m[4]) / Number(m[5]))
    else tokens.push(Number(m[0]))
    last = m.index + m[0].length
  }
  tokens.push(text.slice(last).replace(/[\s|-]+/g, ' ').trim())
  return tokens
}

// Tokens alternate text, number, text, number, … so equal positions always hold the same type.
export const compareBySize = (nameA, nameB) => {
  const a = tokenize(nameA)
  const b = tokenize(nameB)
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) continue
    return typeof a[i] === 'number' ? a[i] - b[i] : a[i].localeCompare(b[i], 'mk')
  }
  return a.length - b.length
}
