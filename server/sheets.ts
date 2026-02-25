/**
 * Google Sheets Integration Service
 * Fetches production data from the Hortas Cariocas spreadsheets
 * 
 * Supports multiple years (2023, 2024, 2025) with different structures:
 * - 2023: PRODUÇÃO_ANUAL sheet with horizontal layout (hortas in columns)
 * - 2024: PRODUÇÃO_ANUAL sheet with vertical layout (hortas in rows)
 * - 2025: "tabela de acompanhamento" sheet with products in rows, hortas in column groups
 */

// Spreadsheet IDs for each year
const SPREADSHEET_IDS: Record<number, string> = {
  2023: "1d9IhyGt4-KdRk9xi1l1dkBunhQ3-n86XxKk2TGlTpeM",
  2024: "1I80KJj5pidM1YLu4US7CiwQ5yl21YGDQXYFjsdWEsB0",
  2025: "1ntvN9b0SrQBOJ1LPpqea5YvH39Eq0D_rGlo9cbq-c-w",
};

// Spreadsheet with additional horta info (address, type, AP)
const INFO_SPREADSHEET_ID = "10j_7FGFRqrJUKA08CP1HHdpsC4js5AVAMJMw1VzLJDs";

// Sheet names for production data
const SHEET_NAME_2024 = "PRODUÇÃO_ANUAL";
const SHEET_NAME_2023 = "PRODUÇÃO_ANUAL";
const SHEET_NAME_2025 = "T/A";

// Month names in Portuguese
const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

// AP names for Rio de Janeiro
export const AP_NAMES: Record<string, string> = {
  "1": "AP 1 - Centro",
  "2": "AP 2 - Zona Sul",
  "3": "AP 3 - Zona Norte",
  "4": "AP 4 - Barra/Jacarepaguá",
  "5": "AP 5 - Zona Oeste",
};

// Map AP codes from spreadsheet to AP numbers
const AP_CODE_MAP: Record<string, string> = {
  "AP1": "1", "AP2": "2", "AP3": "3", "AP4": "4", "AP5": "5",
  "1": "1", "2": "2", "3": "3", "4": "4", "5": "5",
};

// Horta type mapping
export type HortaType = "Escolar" | "Comunitária" | "Todas";

export interface HortaInfo {
  codigo: string;
  nome: string;
  endereco: string;
  bairro: string;
  ap: string;
  tipo: HortaType;
}

export interface HortaData {
  ap: string;
  apName: string;
  nome: string;
  codigo?: string;
  numero?: string;
  area?: number;
  numMutirantes?: number;
  producaoKg: number;
  produtividadePerCapita?: number;
  monthlyProduction?: number[];
  endereco?: string;
  bairro?: string;
  tipo?: HortaType;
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

/**
 * Fetch data from Google Sheets using the public CSV export
 */
async function fetchSheetData(spreadsheetId: string, sheetName: string): Promise<string[][]> {
  const encodedSheetName = encodeURIComponent(sheetName);
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodedSheetName}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to fetch sheet ${sheetName}: ${response.status}`);
      return [];
    }
    
    const csvText = await response.text();
    return parseCSV(csvText);
  } catch (error) {
    console.error(`Error fetching sheet ${sheetName}:`, error);
    return [];
  }
}

/**
 * Parse CSV text into 2D array
 */
function parseCSV(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;
  
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];
    
    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = "";
      } else if (char === '\n' || (char === '\r' && nextChar === '\n')) {
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell !== "")) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = "";
        if (char === '\r') i++;
      } else if (char !== '\r') {
        currentCell += char;
      }
    }
  }
  
  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some(cell => cell !== "")) {
      rows.push(currentRow);
    }
  }
  
  return rows;
}

/**
 * Parse production value from string (handles Brazilian number format)
 * @param value - The string value to parse
 * @param convertToKg - If true, multiply by 1000 (for tons to kg conversion)
 */
function parseProductionValue(value: string, convertToKg: boolean = true): number {
  if (!value || value === "" || value === "-") return 0;
  
  // Remove currency symbols and clean the value
  const cleanValue = value.replace(/[R$\s]/g, "").replace(/\./g, "").replace(",", ".");
  const numValue = parseFloat(cleanValue);
  
  if (isNaN(numValue)) return 0;
  
  // Convert tons to kg if needed
  return convertToKg ? numValue * 1000 : numValue;
}

/**
 * Normalize horta name for matching
 */
function normalizeHortaName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

/**
 * Cache for horta info data
 */
let hortaInfoCache: {
  data: Map<string, HortaInfo>;
  timestamp: number;
} | null = null;

/**
 * Cache for production data by year
 */
const productionDataCache: Map<number, {
  data: HortaData[];
  timestamp: number;
}> = new Map();

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch and parse horta info (address, type, AP) from the info spreadsheet
 */
async function fetchHortaInfo(): Promise<Map<string, HortaInfo>> {
  // Check cache
  if (hortaInfoCache && Date.now() - hortaInfoCache.timestamp < CACHE_TTL) {
    return hortaInfoCache.data;
  }

  const data = await fetchSheetData(INFO_SPREADSHEET_ID, "");
  const infoMap = new Map<string, HortaInfo>();
  
  if (data.length === 0) {
    console.error("Failed to fetch horta info");
    return infoMap;
  }
  
  // Skip header row
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length < 9) continue;
    
    // Columns: 0=Index, 1=inclusão, 2=DO, 3=Código, 4=Horta, 5=Endereço, 6=Bairro, 7=AP, 8=Escolar/Comunitária
    const codigo = row[3]?.toString().trim() || "";
    const nome = row[4]?.toString().trim() || "";
    const endereco = row[5]?.toString().trim() || "";
    const bairro = row[6]?.toString().trim() || "";
    const ap = row[7]?.toString().trim() || "";
    const tipoRaw = row[8]?.toString().trim() || "";
    
    if (!nome) continue;
    
    // Determine type
    let tipo: HortaType = "Comunitária";
    if (tipoRaw.toLowerCase().includes("ensino") || tipoRaw.toLowerCase().includes("escolar") || 
        nome.toLowerCase().includes("e.m") || nome.toLowerCase().includes("em ") || 
        nome.toLowerCase().includes("ciep") || nome.toLowerCase().includes("edi ") ||
        nome.toLowerCase().includes("creche")) {
      tipo = "Escolar";
    }
    
    const normalizedName = normalizeHortaName(nome);
    
    infoMap.set(normalizedName, {
      codigo,
      nome,
      endereco,
      bairro,
      ap: AP_CODE_MAP[ap] || ap,
      tipo,
    });
    
    // Also map by codigo
    if (codigo) {
      const cleanCodigo = codigo.replace("-", "").replace(/^0+/, "");
      infoMap.set(cleanCodigo, {
        codigo,
        nome,
        endereco,
        bairro,
        ap: AP_CODE_MAP[ap] || ap,
        tipo,
      });
    }
  }
  
  // Update cache
  hortaInfoCache = {
    data: infoMap,
    timestamp: Date.now(),
  };
  
  console.log(`Loaded info for ${infoMap.size} hortas`);
  return infoMap;
}

/**
 * Parse 2024 production data (vertical layout - hortas in rows)
 */
async function parse2024ProductionData(): Promise<HortaData[]> {
  const spreadsheetId = SPREADSHEET_IDS[2024];
  const [data, hortaInfo] = await Promise.all([
    fetchSheetData(spreadsheetId, SHEET_NAME_2024),
    fetchHortaInfo(),
  ]);
  
  if (data.length === 0) {
    console.error("Failed to fetch 2024 production data");
    return [];
  }
  
  const hortas: HortaData[] = [];
  
  // Parse data rows (starting from row 1, skipping header at row 0)
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length < 17) continue;
    
    const apCode = row[0]?.toString().trim() || "";
    const hortaName = row[1]?.toString().trim() || "";
    
    // Skip TOTAL row and empty rows
    if (apCode.toUpperCase() === "TOTAL" || apCode === "" || !hortaName) continue;
    
    // Get AP number from code
    let apNum = AP_CODE_MAP[apCode];
    
    // Try to get info from the info spreadsheet
    const normalizedName = normalizeHortaName(hortaName);
    const info = hortaInfo.get(normalizedName);
    
    // Use AP from info sheet if available
    if (info?.ap) {
      apNum = info.ap;
    }
    
    // Skip if no valid AP
    if (!apNum) continue;
    
    // Parse area and mutirantes
    const area = row[2] ? parseFloat(row[2].replace(",", ".")) : undefined;
    const numMutirantes = row[3] ? parseInt(row[3]) : undefined;
    
    // Parse monthly production (columns F-Q, indices 5-16) - values are in TONS
    const monthlyProduction: number[] = [];
    let totalProduction = 0;
    
    for (let m = 0; m < 12; m++) {
      const colIndex = 5 + m;
      const cellValue = row[colIndex]?.toString().trim() || "";
      const monthlyKg = parseProductionValue(cellValue, true); // Convert tons to kg
      monthlyProduction.push(monthlyKg);
      totalProduction += monthlyKg;
    }
    
    // Also check if there's a total column (R = index 17)
    const totalFromSheet = row[17] ? parseProductionValue(row[17], true) : 0;
    const finalTotal = totalFromSheet > 0 ? totalFromSheet : totalProduction;
    
    hortas.push({
      ap: apNum,
      apName: AP_NAMES[apNum] || `AP ${apNum}`,
      nome: hortaName,
      codigo: info?.codigo,
      area: area && !isNaN(area) ? area : undefined,
      numMutirantes: numMutirantes && !isNaN(numMutirantes) ? numMutirantes : undefined,
      producaoKg: finalTotal,
      monthlyProduction,
      endereco: info?.endereco,
      bairro: info?.bairro,
      tipo: info?.tipo || "Comunitária",
    });
  }
  
  console.log(`Parsed ${hortas.length} hortas for year 2024`);
  return hortas;
}

/**
 * Parse 2023 production data (horizontal layout - hortas in columns)
 * Structure: Row 1 = horta names, Row "Total (tonelada)" = production per horta
 */
async function parse2023ProductionData(): Promise<HortaData[]> {
  const spreadsheetId = SPREADSHEET_IDS[2023];
  const [data, hortaInfo] = await Promise.all([
    fetchSheetData(spreadsheetId, SHEET_NAME_2023),
    fetchHortaInfo(),
  ]);
  
  if (data.length === 0) {
    console.error("Failed to fetch 2023 production data");
    return [];
  }
  
  const hortas: HortaData[] = [];
  
  // Find the header row with horta names (row 0)
  const headerRow = data[0] || [];
  
  // Find the "Total (tonelada)" row
  let totalRow: string[] = [];
  for (const row of data) {
    if (row[0]?.toLowerCase().includes("total") && row[0]?.toLowerCase().includes("tonelada")) {
      totalRow = row;
      break;
    }
  }
  
  if (totalRow.length === 0) {
    console.error("Could not find Total (tonelada) row in 2023 data");
    return [];
  }
  
  // Parse hortas from columns
  // Each horta has 4 columns: Name, Un, Mol, Kg, Total
  // Starting from column B (index 1)
  for (let col = 1; col < headerRow.length; col += 4) {
    const hortaName = headerRow[col]?.toString().trim() || "";
    
    // Skip empty or total columns
    if (!hortaName || hortaName.toLowerCase().includes("total")) continue;
    
    // Get production value from the Total (tonelada) row
    const productionValue = totalRow[col]?.toString().trim() || "0";
    const producaoKg = parseProductionValue(productionValue, true); // Convert tons to kg
    
    // Skip hortas with zero production
    if (producaoKg === 0) continue;
    
    // Try to get info from the info spreadsheet
    const normalizedName = normalizeHortaName(hortaName);
    const info = hortaInfo.get(normalizedName);
    
    // Get AP from info or default to "3" (most hortas are in AP3)
    const apNum = info?.ap || "3";
    
    hortas.push({
      ap: apNum,
      apName: AP_NAMES[apNum] || `AP ${apNum}`,
      nome: hortaName,
      codigo: info?.codigo,
      producaoKg,
      monthlyProduction: [], // 2023 doesn't have monthly breakdown in this format
      endereco: info?.endereco,
      bairro: info?.bairro,
      tipo: info?.tipo || "Comunitária",
    });
  }
  
  console.log(`Parsed ${hortas.length} hortas for year 2023`);
  return hortas;
}

/**
 * Parse 2025 production data from "T/A" sheet
 * Structure: 
 * - Row 1: Headers (Código, Frente, Janeiro...Dezembro, TOTAL ANUAL)
 * - Rows 2-86: Individual horta data with monthly production
 * - Row 87: "Totais" row with total monthly and annual production
 * - Column O (index 14): TOTAL ANUAL per horta
 * - Columns C-N (indices 2-13): Monthly production (Jan-Dec)
 * Data is already in KG
 */
async function parse2025ProductionData(): Promise<HortaData[]> {
  const spreadsheetId = SPREADSHEET_IDS[2025];
  const [data, hortaInfo] = await Promise.all([
    fetchSheetData(spreadsheetId, SHEET_NAME_2025),
    fetchHortaInfo(),
  ]);
  
  if (data.length === 0) {
    console.error("Failed to fetch 2025 production data");
    return [];
  }
  
  const hortas: HortaData[] = [];
  
  // Parse data rows (starting from row 2, index 1, skipping header)
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row || row.length < 15) continue;
    
    const codigo = row[0]?.toString().trim() || "";
    const hortaName = row[1]?.toString().trim() || "";
    
    // Skip "Totais" row and empty rows
    if (codigo.toLowerCase() === "totais" || codigo === "" || !hortaName) continue;
    
    // Parse monthly production (columns C-N, indices 2-13)
    const monthlyProduction: number[] = [];
    for (let m = 0; m < 12; m++) {
      const colIndex = 2 + m;
      const cellValue = row[colIndex]?.toString().trim() || "0";
      const monthKg = parseProductionValue(cellValue, false); // Already in kg
      monthlyProduction.push(monthKg);
    }
    
    // Get total annual from column O (index 14)
    const totalAnnualValue = row[14]?.toString().trim() || "0";
    const producaoKg = parseProductionValue(totalAnnualValue, false); // Already in kg
    
    // Skip hortas with zero production
    if (producaoKg === 0) continue;
    
    // Clean codigo for lookup
    const cleanCodigo = codigo.replace("-0", "").replace("-", "");
    
    // Try to get info from the info spreadsheet
    const normalizedName = normalizeHortaName(hortaName);
    const info = hortaInfo.get(normalizedName) || hortaInfo.get(cleanCodigo);
    
    // Get AP from info or default to "3"
    const apNum = info?.ap || "3";
    
    // Determine type from name if not in info
    let tipo: HortaType = info?.tipo || "Comunitária";
    if (hortaName.toLowerCase().includes("e.m") || hortaName.toLowerCase().includes("em ") || 
        hortaName.toLowerCase().includes("ciep") || hortaName.toLowerCase().includes("edi ") ||
        hortaName.toLowerCase().includes("creche") || hortaName.toLowerCase().includes("escolar")) {
      tipo = "Escolar";
    }
    
    hortas.push({
      ap: apNum,
      apName: AP_NAMES[apNum] || `AP ${apNum}`,
      nome: hortaName,
      codigo: cleanCodigo || info?.codigo,
      producaoKg,
      monthlyProduction,
      endereco: info?.endereco,
      bairro: info?.bairro,
      tipo,
    });
  }
  
  console.log(`Parsed ${hortas.length} hortas for year 2025`);
  return hortas;
}

/**
 * Parse production data for a specific year
 */
async function parseProductionData(year: number): Promise<HortaData[]> {
  // Check cache
  const cached = productionDataCache.get(year);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  let hortas: HortaData[];
  
  switch (year) {
    case 2023:
      hortas = await parse2023ProductionData();
      break;
    case 2024:
      hortas = await parse2024ProductionData();
      break;
    case 2025:
      hortas = await parse2025ProductionData();
      break;
    default:
      console.error(`No parser configured for year ${year}`);
      return [];
  }
  
  // Update cache
  productionDataCache.set(year, {
    data: hortas,
    timestamp: Date.now(),
  });
  
  return hortas;
}

/**
 * Get available years
 */
export function getAvailableYears(): number[] {
  return Object.keys(SPREADSHEET_IDS).map(Number).sort((a, b) => b - a);
}

/**
 * Get yearly production data
 */
export async function getYearlyData(year: number, tipo?: HortaType): Promise<YearlyData | null> {
  const hortas = await parseProductionData(year);
  
  if (hortas.length === 0) {
    return null;
  }
  
  // Filter by type if specified
  const filteredHortas = tipo && tipo !== "Todas" 
    ? hortas.filter(h => h.tipo === tipo)
    : hortas;
  
  // Group by AP
  const byAPMap = new Map<string, HortaData[]>();
  
  for (const horta of filteredHortas) {
    const apHortas = byAPMap.get(horta.ap) || [];
    apHortas.push(horta);
    byAPMap.set(horta.ap, apHortas);
  }
  
  // Calculate totals by AP
  const byAP: ProductionByAP[] = [];
  let totalKg = 0;
  
  for (const [ap, apHortas] of byAPMap.entries()) {
    const apTotal = apHortas.reduce((sum, h) => sum + h.producaoKg, 0);
    totalKg += apTotal;
    
    byAP.push({
      ap,
      apName: AP_NAMES[ap] || `AP ${ap}`,
      totalKg: apTotal,
      hortas: apHortas.sort((a, b) => b.producaoKg - a.producaoKg),
    });
  }
  
  // Sort APs by number
  byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
  
  return {
    year,
    totalKg,
    totalHortas: filteredHortas.length,
    byAP,
  };
}

/**
 * Get monthly production data
 */
export async function getMonthlyData(year: number, tipo?: HortaType): Promise<MonthlyProduction[]> {
  const hortas = await parseProductionData(year);
  
  // Filter by type if specified
  const filteredHortas = tipo && tipo !== "Todas" 
    ? hortas.filter(h => h.tipo === tipo)
    : hortas;
  
  const monthlyData: MonthlyProduction[] = [];
  
  for (let m = 0; m < 12; m++) {
    // Group by AP for this month
    const byAPMap = new Map<string, { totalKg: number; hortas: HortaData[] }>();
    let monthTotal = 0;
    
    for (const horta of filteredHortas) {
      const monthlyKg = horta.monthlyProduction?.[m] || 0;
      monthTotal += monthlyKg;
      
      const apData = byAPMap.get(horta.ap) || { totalKg: 0, hortas: [] };
      apData.totalKg += monthlyKg;
      apData.hortas.push(horta);
      byAPMap.set(horta.ap, apData);
    }
    
    const byAP: ProductionByAP[] = [];
    for (const [ap, data] of byAPMap.entries()) {
      byAP.push({
        ap,
        apName: AP_NAMES[ap] || `AP ${ap}`,
        totalKg: data.totalKg,
        hortas: data.hortas,
      });
    }
    
    byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
    
    monthlyData.push({
      month: MONTH_NAMES[m],
      monthIndex: m,
      totalKg: monthTotal,
      byAP,
    });
  }
  
  return monthlyData;
}

/**
 * Get quarterly production data
 */
export async function getQuarterlyData(year: number, tipo?: HortaType): Promise<QuarterlyProduction[]> {
  const monthlyData = await getMonthlyData(year, tipo);
  
  const quarterlyData: QuarterlyProduction[] = [];
  const quarterNames = ["1° Trimestre", "2° Trimestre", "3° Trimestre", "4° Trimestre"];
  
  for (let q = 0; q < 4; q++) {
    const startMonth = q * 3;
    const quarterMonths = monthlyData.slice(startMonth, startMonth + 3);
    
    const totalKg = quarterMonths.reduce((sum, m) => sum + m.totalKg, 0);
    
    // Aggregate AP data
    const byAPMap = new Map<string, number>();
    for (const month of quarterMonths) {
      for (const ap of month.byAP) {
        const current = byAPMap.get(ap.ap) || 0;
        byAPMap.set(ap.ap, current + ap.totalKg);
      }
    }
    
    const byAP: ProductionByAP[] = [];
    for (const [ap, apTotal] of byAPMap.entries()) {
      byAP.push({
        ap,
        apName: AP_NAMES[ap] || `AP ${ap}`,
        totalKg: apTotal,
        hortas: [],
      });
    }
    
    byAP.sort((a, b) => parseInt(a.ap) - parseInt(b.ap));
    
    quarterlyData.push({
      quarter: quarterNames[q],
      quarterIndex: q,
      totalKg,
      byAP,
    });
  }
  
  return quarterlyData;
}

/**
 * Get horta details by name
 */
export async function getHortaDetails(nome: string, year: number): Promise<HortaData | null> {
  const hortas = await parseProductionData(year);
  
  const normalizedSearch = normalizeHortaName(nome);
  
  return hortas.find(h => normalizeHortaName(h.nome) === normalizedSearch) || null;
}

/**
 * Get all hortas for a year
 */
export async function getAllHortas(year: number, tipo?: HortaType): Promise<HortaData[]> {
  const hortas = await parseProductionData(year);
  
  // Filter by type if specified
  const filteredHortas = tipo && tipo !== "Todas" 
    ? hortas.filter(h => h.tipo === tipo)
    : hortas;
  
  return filteredHortas.sort((a, b) => b.producaoKg - a.producaoKg);
}

/**
 * Get production ranking by AP
 */
export async function getRankingByAP(year: number, tipo?: HortaType): Promise<ProductionByAP[]> {
  const yearlyData = await getYearlyData(year, tipo);
  
  if (!yearlyData) return [];
  
  return yearlyData.byAP.sort((a, b) => b.totalKg - a.totalKg);
}

/**
 * Get production ranking by horta
 */
export async function getRankingByHorta(year: number, tipo?: HortaType, limit?: number): Promise<HortaData[]> {
  const hortas = await getAllHortas(year, tipo);
  
  const sorted = hortas.sort((a, b) => b.producaoKg - a.producaoKg);
  
  return limit ? sorted.slice(0, limit) : sorted;
}
