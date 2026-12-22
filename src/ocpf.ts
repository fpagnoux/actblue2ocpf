import Papa from "papaparse";

export type ActBlueRow = Record<string, string>;

export interface OcpfRow {
  recordTypeId: "201";
  date: string;
  amount: string;
  name: string;
  firstName: string;
  streetAddress: string;
  city: string;
  state: string;
  zip: string;
  occupation: string;
  employer: string;
  description: string;
  relatedCpfId: string;
  principalOfficer: string;
  tenderTypeId: "3";
}

export interface DepositGroup {
  checkDate: string;
  rows: ActBlueRow[];
  totalAmount: number;
  totalFee: number;
  netAmount: number;
}

export const OCPF_HEADERS = [
  "Record_Type_ID",
  "Date",
  "Amount",
  "Name",
  "First_Name",
  "Street Address",
  "City",
  "State",
  "Zip",
  "Occupation",
  "Employer",
  "Description",
  "Related_CPF_ID",
  "Principal_Officer",
  "Tender_Type_ID",
] as const;

export function parseActBlueCsv(text: string): ActBlueRow[] {
  const result = Papa.parse<ActBlueRow>(text, {
    header: true,
    skipEmptyLines: true,
  });
  return result.data.filter((r) => r["Receipt ID"]);
}

function parseAmount(raw: string): number {
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

export function groupByCheckDate(rows: ActBlueRow[]): DepositGroup[] {
  const groups = new Map<string, ActBlueRow[]>();
  for (const row of rows) {
    if (parseAmount(row["Amount"] ?? "") <= 0) continue;
    const key = row["Check Date"] ?? "";
    if (!key) continue;
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }

  const result: DepositGroup[] = [];
  for (const [checkDate, bucketRows] of groups) {
    let totalAmount = 0;
    let totalFee = 0;
    for (const r of bucketRows) {
      totalAmount += parseAmount(r["Amount"] ?? "");
      totalFee += parseAmount(r["Fee"] ?? "");
    }
    const round = (n: number) => Math.round(n * 100) / 100;
    result.push({
      checkDate,
      rows: bucketRows,
      totalAmount: round(totalAmount),
      totalFee: round(totalFee),
      netAmount: round(totalAmount - totalFee),
    });
  }

  result.sort((a, b) => a.checkDate.localeCompare(b.checkDate));
  return result;
}

function formatOcpfDate(actblueDate: string): string {
  const datePart = actblueDate.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return "";
  const mm = String(parseInt(m, 10)).padStart(2, "0");
  const dd = String(parseInt(d, 10)).padStart(2, "0");
  const yy = y.slice(-2);
  return `${mm}/${dd}/${yy}`;
}

function formatAmount(raw: string): string {
  const n = parseAmount(raw);
  return n.toString();
}

export function toOcpfRow(row: ActBlueRow): OcpfRow {
  return {
    recordTypeId: "201",
    date: formatOcpfDate(row["Date"] ?? ""),
    amount: formatAmount(row["Amount"] ?? ""),
    name: row["Donor Last Name"] ?? "",
    firstName: row["Donor First Name"] ?? "",
    streetAddress: row["Donor Addr1"] ?? "",
    city: row["Donor City"] ?? "",
    state: row["Donor State"] ?? "",
    zip: row["Donor ZIP"] ?? "",
    occupation: row["Donor Occupation"] ?? "",
    employer: row["Donor Employer"] ?? "",
    description: "",
    relatedCpfId: "",
    principalOfficer: "",
    tenderTypeId: "3",
  };
}

export function buildOcpfTsv(rows: ActBlueRow[]): string {
  const lines: string[] = [];
  lines.push(OCPF_HEADERS.join("\t"));
  for (const row of rows) {
    const r = toOcpfRow(row);
    const cells = [
      r.recordTypeId,
      r.date,
      r.amount,
      r.name,
      r.firstName,
      r.streetAddress,
      r.city,
      r.state,
      r.zip,
      r.occupation,
      r.employer,
      r.description,
      r.relatedCpfId,
      r.principalOfficer,
      r.tenderTypeId,
    ];
    lines.push(cells.join("\t"));
  }
  return lines.join("\n");
}

export function ocpfFilename(checkDate: string): string {
  return `${checkDate}-Actblue-check.txt`;
}
