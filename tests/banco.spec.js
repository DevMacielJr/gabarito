// Confere a integridade dos bancos de questões (CSV) que vêm com o app.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ';') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

for (const file of ['questoes.csv', 'questoes-geral.csv']) {
  test(`${file}: toda questão tem enunciado, alternativas válidas, gabarito e comentário`, () => {
    const [head, ...rows] = parseCSV(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'));
    expect(head).toEqual(['materia', 'assunto', 'banca', 'ano', 'enunciado', 'A', 'B', 'C', 'D', 'E', 'gabarito', 'comentario']);
    expect(rows.length).toBeGreaterThan(100);
    const seen = new Set();
    for (const r of rows) {
      const where = `${r[1]}: ${r[4].slice(0, 50)}`;
      expect(r, where).toHaveLength(12);
      expect(r[0] && r[1] && r[4] && r[11], where).toBeTruthy();
      const alts = r.slice(5, 10);
      if (alts.every(a => !a)) expect(['C', 'E'], where).toContain(r[10]);
      else {
        expect(alts.every(Boolean), where).toBe(true);
        expect(new Set(alts).size, `alternativas repetidas em ${where}`).toBe(5);
        expect(['A', 'B', 'C', 'D', 'E'], where).toContain(r[10]);
      }
      const key = r[4] + r[5];
      expect(seen.has(key), `questão duplicada: ${where}`).toBe(false);
      seen.add(key);
    }
  });
}

test('banco do IBGE segue a estrutura do edital (Português, Matemática e Técnicos, 5 alternativas)', () => {
  const [, ...rows] = parseCSV(fs.readFileSync(path.join(__dirname, '..', 'questoes.csv'), 'utf8'));
  const by = m => rows.filter(r => r[0] === m).length;
  expect(by('Língua Portuguesa')).toBeGreaterThanOrEqual(15);
  expect(by('Matemática')).toBeGreaterThanOrEqual(15);
  expect(by('Conhecimentos Técnicos')).toBeGreaterThanOrEqual(30);
  expect(rows.every(r => r[5] && r[9])).toBe(true);
});
