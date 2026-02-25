/**
 * Google Sheets Integration Service — Unified Spreadsheet
 * Single spreadsheet with tabs per year: 2023, 2024, 2025, 2026
 *
 * Column layout (0-indexed):
 *   0  = Data de Abertura
 *   1  = Código
 *   2  = Frente (nome da horta)
 *   3  = Endereço
 *   4  = Bairro
 *   5  = Localização Geográfica (Longitude)
 *   6  = Localização Geográfica (Latitude)
 *   7  = AP
 *   8  = Escolar / Comunitária
 *   9-20 = Janeiro … Dezembro
 *   21 = TOTAL ANUAL
 *   22 = N° de Multirantes
 *   23 = Produção Percapta
 *
 * NOTE: 2023 and 2024 monthly values are in TONS → multiply by 1000 to get kg.
 *       2025 and 2026 monthly values are already in kg.
 *       The TOTAL ANUAL column is always in kg for all years.
 */

const SPREADSHEET_ID = "1W3Oq0zv7u5fuqEft6TjC-1lxjKp7g7gjH3qrFijo_Qw";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const AP_NAMES: Record<string, string> = {
  "1": "AP 1 - Centro",
  "2": "AP 2 - Zona Sul",
  "3": "AP 3 - Zona Norte",
  "4": "AP 4 - Barra/Jacarepaguá",
  "5": "AP 5 - Zona Oeste",
};

export type HortaType = "Escolar" | "Comunitária" | "Todas";

export interface HortaData {
  ap: string;
  apName: string;
  nome: string;
  codigo?: string;
  dataAbertura?: string;
  endereco?: string;
  bairro?: string;
  latitude?: number;
  longitude?: number;
  tipo?: HortaType;
  numMutirantes?: number;
  producaoKg: number;
  producaoPercapta?: number;
  monthlyProduction?: number[];
}

export interface ProductionByAP {
  ap: string;
  apName: string;
  totalKg: number;
  hortas: HortaData[];
}

export interface MonthlyProduction {
  month: string;
  monthIndex: number;
  totalKg: number;
  byAP: ProductionByAP[];
}

export interface QuarterlyProduction {
  quarter: string;
  quarterIndex: number;
  totalKg: number;
  byAP: ProductionByAP[];
}

export interface YearlyData {
  year: number;
  totalKg: number;
  totalHortas: number;
  byAP: ProductionByAP[];
}

// Cache
const productionDataCache = new Map<number, { data: HortaData[]; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

async function fetchSheetData(sheetName: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to fetch sheet "${sheetName}": ${response.status}`);
      return [];
    }
    return parseCSV(await response.text());
  } catch (error) {
    console.error(`Error fetching sheet "${sheetName}":`, error);
    return [];
  }
}

function parseCSV(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];
    if (inQuotes) {
      if (char === '"' && nextChar === '"') { currentCell += '"'; i++; }
      else if (char === '"') { inQuotes = false; }
      else { currentCell += char; }
    } else {
      if (char === '"') { inQuotes = true; }
      else if (char === ',') { currentRow.push(currentCell.trim()); currentCell = ""; }
      else if (char === '\n' || (char === '\r' && nextChar === '\n')) {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c !== "")) rows.push(currentRow);
        currentRow = []; currentCell = "";
        if (char === '\r') i++;
      } else if (char !== '\r') { currentCell += char; }
    }
  }
  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c !== "")) rows.push(currentRow);
  }
  return rows;
}

function parseBrNumber(value: string): number {
  if (!value || value === "" || value === "-") return 0;
  const clean = value.replace(/\./g, "").replace(",", ".");
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

function parseCoordinate(value: string): number | undefined {
  if (!value || value === "") return undefined;
  const clean = value.replace(/\./g, "").replace(",", ".");
  const raw = parseFloat(clean);
  if (isNaN(raw)) return undefined;
  return raw / 1e11;
}

function parseTipo(value: string): HortaType {
  const v = value.toLowerCase();
  if (v.includes("ensino") || v.includes("escolar") || v.includes("escola") ||
      v.includes("ciep") || v.includes("edi ") || v.includes("creche")) {
    return "Escolar";
  }
  return "Comunitária";
}

export function normalizeHortaName(name: string): string {
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "").trim();
}

function isHortaActiveForYear(dataAbertura: string, year: number): boolean {
  if (!dataAbertura) return true;
  try {
    const parts = dataAbertura.split("/");
    if (parts.length !== 3) return true;
    return parseInt(parts[2]) <= year;
  } catch { return true; }
}

async function parseProductionData(year: number): Promise<HortaData[]> {
  const cached = productionDataCache.get(year);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) return cached.data;

  const rows = await fetchSheetData(String(year));
  if (rows.length < 2) { console.error(`No data for year ${year}`); return []; }

  const monthlyInTons = year === 2023 || year === 2024;
  const hortas: HortaData[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 9) continue;

    const dataAbertura = row[0]?.trim() || "";
    const codigo = row[1]?.trim() || "";
    const nome = row[2]?.trim() || "";
    const endereco = row[3]?.trim() || "";
    const bairro = row[4]?.trim() || "";
    const longitudeRaw = row[5]?.trim() || "";
    const latitudeRaw = row[6]?.trim() || "";
    const apRaw = row[7]?.trim() || "";
    const tipoRaw = row[8]?.trim() || "";

    if (!nome || !apRaw || !["1", "2", "3", "4", "5"].includes(apRaw)) continue;
    if (!isHortaActiveForYear(dataAbertura, year)) continue;

    const monthlyProduction: number[] = [];
    let calculatedTotal = 0;
    for (let m = 0; m < 12; m++) {
      let monthKg = parseBrNumber(row[9 + m]?.trim() || "");
      if (monthlyInTons) monthKg *= 1000;
      monthlyProduction.push(monthKg);
      calculatedTotal += monthKg;
    }

    const totalAnual = parseBrNumber(row[21]?.trim() || "");
    const producaoKg = totalAnual > 0 ? totalAnual : calculatedTotal;

    const numMutirantes = row[22] ? parseInt(row[22].replace(/\D/g, "")) : undefined;
    const producaoPercapta = row[23] ? parseBrNumber(row[23]) : undefined;
    const longitude = parseCoordinate(longitudeRaw);
    const latitude = parseCoordinate(latitudeRaw);

    hortas.push({
      ap: apRaw,
      apName: AP_NAMES[apRaw] || `AP ${apRaw}`,
      nome,
      codigo: codigo || undefined,
      dataAbertura: dataAbertura || undefined,
      endereco: endereco || undefined,
      bairro: bairro || undefined,
      longitude,
      latitude,
      tipo: parseTipo(tipoRaw),
      numMutirantes: numMutirantes && !isNaN(numMutirantes) ? numMutirantes : undefined,
      producaoKg,
      producaoPercapta: producaoPercapta && !isNaN(producaoPercapta) ? producaoPercapta : undefined,
      monthlyProduction,
    });
  }

  console.log(`Parsed ${hortas.length} hortas for year ${year}`);
  productionDataCache.set(year, { data: hortas, timestamp: Date.now() });
  return hortas;
}

export async function getYearlyData(year: number, tipo?: HortaType): Promise<YearlyData | null> {
  const hortas = await parseProductionData(year);
  if (!hortas.length) return null;
  const filtered = tipo && tipo !== "Todas" ? hortas.filter((h) => h.tipo === tipo) : hortas;
  const byAPMap = new Map<string, HortaData[]>();
  for (const horta of filtered) {
    const list = byAPMap.get(horta.ap) || [];
    list.push(horta);
    byAPMap.set(horta.ap, list);
  }
  let totalKg = 0;
  const byAP: ProductionByAP[] = [];
  for (const [ap, apHortas] of byAPMap.entries()) {
    const apTotal = apHortas.reduce((s, h) => s + h.producaoKg, 0);
    totalKg += apTotal;
    byAP.push({ ap, apName: AP_NAMES[ap] || `AP ${ap}`, totalKg: apTotal, hortas: apHortas.sort((a, b) => b.producaoKg - a.producaoKg) });
  }
  byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
  return { year, totalKg, totalHortas: filtered.length, byAP };
}

export async function getMonthlyData(year: number, tipo?: HortaType): Promise<MonthlyProduction[]> {
  const hortas = await parseProductionData(year);
  const filtered = tipo && tipo !== "Todas" ? hortas.filter((h) => h.tipo === tipo) : hortas;
  return MONTH_NAMES.map((month, m) => {
    const byAPMap = new Map<string, { totalKg: number; hortas: HortaData[] }>();
    let monthTotal = 0;
    for (const horta of filtered) {
      const monthKg = horta.monthlyProduction?.[m] ?? 0;
      monthTotal += monthKg;
      const apData = byAPMap.get(horta.ap) || { totalKg: 0, hortas: [] };
      apData.totalKg += monthKg;
      apData.hortas.push(horta);
      byAPMap.set(horta.ap, apData);
    }
    const byAP: ProductionByAP[] = [];
    for (const [ap, data] of byAPMap.entries()) {
      byAP.push({ ap, apName: AP_NAMES[ap] || `AP ${ap}`, totalKg: data.totalKg, hortas: data.hortas });
    }
    byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
    return { month, monthIndex: m, totalKg: monthTotal, byAP };
  });
}

export async function getQuarterlyData(year: number, tipo?: HortaType): Promise<QuarterlyProduction[]> {
  const monthly = await getMonthlyData(year, tipo);
  const quarterNames = ["1° Trimestre", "2° Trimestre", "3° Trimestre", "4° Trimestre"];
  return [0, 1, 2, 3].map((q) => {
    const quarterMonths = monthly.slice(q * 3, q * 3 + 3);
    const totalKg = quarterMonths.reduce((s, m) => s + m.totalKg, 0);
    const byAPMap = new Map<string, number>();
    for (const month of quarterMonths) {
      for (const ap of month.byAP) byAPMap.set(ap.ap, (byAPMap.get(ap.ap) || 0) + ap.totalKg);
    }
    const byAP: ProductionByAP[] = [];
    for (const [ap, apTotal] of byAPMap.entries()) {
      byAP.push({ ap, apName: AP_NAMES[ap] || `AP ${ap}`, totalKg: apTotal, hortas: [] });
    }
    byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
    return { quarter: quarterNames[q], quarterIndex: q, totalKg, byAP };
  });
}

export async function getAllHortas(year: number, tipo?: HortaType): Promise<HortaData[]> {
  const hortas = await parseProductionData(year);
  const filtered = tipo && tipo !== "Todas" ? hortas.filter((h) => h.tipo === tipo) : hortas;
  return filtered.sort((a, b) => b.producaoKg - a.producaoKg);
}

export async function getHortaDetails(nome: string, year: number): Promise<HortaData | null> {
  const hortas = await parseProductionData(year);
  const search = normalizeHortaName(nome);
  return hortas.find((h) => normalizeHortaName(h.nome) === search) || null;
}

export async function getRankingByAP(year: number, tipo?: HortaType): Promise<ProductionByAP[]> {
  const yearly = await getYearlyData(year, tipo);
  if (!yearly) return [];
  return yearly.byAP.sort((a, b) => b.totalKg - a.totalKg);
}

export async function getRankingByHorta(year: number, tipo?: HortaType, limit?: number): Promise<HortaData[]> {
  const sorted = await getAllHortas(year, tipo);
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getRankingByPercapta(year: number, tipo?: HortaType, limit?: number): Promise<HortaData[]> {
  const hortas = await parseProductionData(year);
  const filtered = tipo && tipo !== "Todas" ? hortas.filter((h) => h.tipo === tipo) : hortas;
  const withPercapta = filtered.filter((h) => h.producaoPercapta != null && h.producaoPercapta > 0);
  const sorted = withPercapta.sort((a, b) => (b.producaoPercapta ?? 0) - (a.producaoPercapta ?? 0));
  return limit ? sorted.slice(0, limit) : sorted;
}
