const FORMULA_START = /^[=+\-@\t\r]/

/** Escape satu sel CSV, termasuk pencegahan formula injection di Excel. */
export function csvCell(value: string | number): string {
  let s = String(value)
  if (FORMULA_START.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** BOM di depan supaya Excel membaca UTF-8 dengan benar. */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(','))
  return `﻿${lines.join('\r\n')}\r\n`
}

const wib = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
})

/** Format "2026-12-04 10:30:00" dalam WIB. */
export const formatWib = (d: Date): string => wib.format(d)
