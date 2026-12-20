import { createHash } from "node:crypto";
import {
  deriveImportedPeriod,
  type ImportedStatement,
  type ImportedTransaction,
  normalizeImportedAmount,
  normalizeImportedType,
} from "@conti/domain/transactions";
import ExcelJS from "exceljs";

const spreadsheetRowIdPrefix = "spreadsheet-row:";

export async function parseSpreadsheetStatement(content: Buffer): Promise<ImportedStatement> {
  const workbook = new ExcelJS.Workbook();
  const workbookData = content.buffer.slice(
    content.byteOffset,
    content.byteOffset + content.byteLength,
  ) as ArrayBuffer;
  await workbook.xlsx.load(workbookData);
  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) throw new Error("Spreadsheet has no rows");

  const headers = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, column) => {
    headers.set(normalizeHeader(readSpreadsheetValue(cell.value)), column);
  });
  const dateColumn = findHeader(headers, ["data", "date"]);
  const nameColumn = findHeader(headers, ["descricao", "description", "historico"]);
  const amountColumn = findHeader(headers, ["valor", "amount"]);
  const typeColumn = findHeader(headers, ["tipo", "type"]);
  const categoryColumn = findHeader(headers, ["categoria", "category"]);
  if (!dateColumn || !nameColumn || !amountColumn) throw new Error("Required columns not found");

  const transactions: ImportedTransaction[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const rawAmount = readSpreadsheetValue(row.getCell(amountColumn).value);
    const signedAmount = parseSignedSpreadsheetAmount(rawAmount);
    const amount = normalizeImportedAmount(rawAmount);
    const purchaseDate = parseSpreadsheetDate(row.getCell(dateColumn).value);
    const name = String(readSpreadsheetValue(row.getCell(nameColumn).value) ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
    if (!purchaseDate || !name || !amount || amount <= 0) return;

    transactions.push({
      // Spreadsheets carry no bank ID. The fingerprint already hashes the file bytes, so the row
      // number identifies the line within that exact file and a re-upload is recognised.
      externalId: `${spreadsheetRowIdPrefix}${rowNumber}`,
      purchaseDate,
      amount,
      name,
      type: normalizeImportedType(
        typeColumn ? readSpreadsheetValue(row.getCell(typeColumn).value) : null,
        signedAmount,
      ),
      categoryName: categoryColumn
        ? String(readSpreadsheetValue(row.getCell(categoryColumn).value) ?? "").trim() || null
        : null,
    });
  });
  if (!transactions.length) throw new Error("Spreadsheet has no valid transactions");

  return {
    sourceName: "Planilha",
    sourceReference: `spreadsheet:${createHash("sha256").update(content).digest("hex")}`,
    accountNumber: null,
    period: deriveImportedPeriod(transactions),
    isCreditCard: false,
    transactions,
  };
}

function findHeader(headers: Map<string, number>, names: string[]) {
  return names.map((name) => headers.get(name)).find(Boolean) ?? null;
}

function normalizeHeader(value: unknown) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function readSpreadsheetValue(value: ExcelJS.CellValue): unknown {
  if (value && typeof value === "object") {
    if (value instanceof Date) return value;
    if ("result" in value) return value.result;
    if ("text" in value) return value.text;
    if ("richText" in value) return value.richText.map((item) => item.text).join("");
  }
  return value;
}

function parseSignedSpreadsheetAmount(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return undefined;
  const amount = normalizeImportedAmount(value);
  return amount === null ? undefined : value.includes("-") ? -amount : amount;
}

function parseSpreadsheetDate(value: ExcelJS.CellValue) {
  const raw = readSpreadsheetValue(value);
  if (raw instanceof Date) {
    return `${raw.getUTCFullYear()}-${String(raw.getUTCMonth() + 1).padStart(2, "0")}-${String(raw.getUTCDate()).padStart(2, "0")}`;
  }
  if (typeof raw === "number" && raw > 0) {
    const adjusted = raw > 60 ? raw - 1 : raw;
    return new Date(Date.UTC(1899, 11, 31) + adjusted * 86_400_000).toISOString().slice(0, 10);
  }
  const text = String(raw ?? "").trim();
  const dmy = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2]?.padStart(2, "0")}-${dmy[1]?.padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}
