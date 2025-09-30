// utils.ts (versión 100% UTC)
import { readSheet, writeToSheet } from './sheets';

interface Slot {
  dia: string;      // "Monday" ... en UTC
  inicio: string;   // "HH:MM" en UTC
  final: string;    // "HH:MM" en UTC
  mesas: { [key: string]: string | null };
  completo: boolean;
}

function norm(s: string) {
  return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}
function weekdayUTC(d: Date) {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return days[d.getUTCDay()];
}
function toHHMMUTC(d: Date) {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
// 0-based -> letra columna ("A", "B", ... "AA")
function colToLetter(colIndex0: number): string {
  let n = colIndex0 + 1, s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

async function getParsedData(): Promise<{
  slots: Slot[];
  headerIndex: number;
  headerRow: string[];
  rows: string[][];
  idxDia: number; idxIni: number; idxFin: number;
  mesaCols: { name: string; i: number }[];
}> {
  const data = await readSheet();
  if (!data) throw new Error('No se pudieron leer los datos de Google Sheets.');

  // Detecta header sin depender de tildes ni posiciones
  const headerRow = data.find(row => {
    const ns = row.map(norm);
    return ns.includes('dia') && ns.includes('slot inicio') && ns.includes('slot final');
  });
  if (!headerRow) throw new Error('No se encontró la fila de encabezado.');

  const headerIndex = data.indexOf(headerRow);
  const rows = data.slice(headerIndex + 1);

  const idxDia = headerRow.findIndex(h => norm(h) === 'dia' || norm(h) === 'día');
  const idxIni = headerRow.findIndex(h => norm(h) === 'slot inicio');
  const idxFin = headerRow.findIndex(h => norm(h) === 'slot final');
  if (idxDia < 0 || idxIni < 0 || idxFin < 0) {
    throw new Error('Faltan columnas Dia/Slot Inicio/Slot Final.');
  }

  const mesaCols = headerRow
    .map((h, i) => ({ name: h, i }))
    .filter(({ name }) => norm(name).startsWith('mesa'));

  const slots: Slot[] = rows.map(r => {
    const s: Slot = {
      dia: (r[idxDia] ?? '').toString().trim(),       // ya en UTC en la hoja
      inicio: (r[idxIni] ?? '').toString().trim(),    // "HH:MM" UTC
      final: (r[idxFin] ?? '').toString().trim(),     // "HH:MM" UTC
      mesas: {},
      completo: false,
    };
    for (const { name, i } of mesaCols) {
      const v = (r[i] ?? '').toString().trim();
      s.mesas[name] = v ? v : null;
    }
    s.completo = Object.values(s.mesas).every(v => v !== null);
    return s;
  });

  return { slots, headerIndex, headerRow, rows, idxDia, idxIni, idxFin, mesaCols };
}

// === DISPONIBILIDAD (UTC) ===
export async function dateAvailable(startDateUTC: Date): Promise<boolean> {
  try {
    const { slots } = await getParsedData();
    const day = weekdayUTC(startDateUTC);     // "Monday" en UTC
    const hhmm = toHHMMUTC(startDateUTC);     // "12:00" en UTC

    const slot = slots.find(s => s.dia === day && s.inicio === hhmm);
    if (!slot) return false;

    return Object.values(slot.mesas).some(v => v === null);
  } catch (err) {
    console.error('Error en dateAvailable (UTC):', err);
    return false;
  }
}

// === RESERVA (UTC) ===
export async function addReservation(dateUTC: Date, name: string): Promise<boolean> {
  try {
    const { slots, headerIndex, headerRow, rows, idxDia, idxIni, idxFin, mesaCols } = await getParsedData();

    const day = weekdayUTC(dateUTC);
    const hhmm = toHHMMUTC(dateUTC);

    // Encuentra el slot que contenga la hora en UTC
    const slotIdx = rows.findIndex(r =>
      (r[idxDia] || '') === day &&
      (r[idxIni] || '') <= hhmm &&
      (r[idxFin] || '') >= hhmm
    );
    if (slotIdx === -1) {
      //console.log('[addReservation UTC] No se encontró slot para', day, hhmm);
      return false;
    }

    const row = rows[slotIdx];
    const libre = mesaCols.find(({ i }) => !row[i] || String(row[i]).trim() === '');
    if (!libre) {
      //console.log('[addReservation UTC] Slot lleno para', day, hhmm);
      return false;
    }

    const sheetRow = headerIndex + 1 + slotIdx + 1; // fila 1-based
    const colLetter = colToLetter(libre.i);         // D/E/F/G...
    const range = `'Hoja 1'!${colLetter}${sheetRow}:${colLetter}${sheetRow}`;

    //console.log('[addReservation UTC] Escribiendo', { range, name, day, hhmm });
    await writeToSheet([[name]], range);
    return true;
  } catch (err) {
    console.error('Error en addReservation (UTC):', err);
    return false;
  }
}
