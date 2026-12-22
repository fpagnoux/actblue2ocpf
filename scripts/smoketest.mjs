import { readFileSync } from "node:fs";
import Papa from "papaparse";

const csv = readFileSync(
  new URL(
    "../examples/erika-uyterhoeven-93177-contributions-2026_10_01-2026_12_23.csv",
    import.meta.url,
  ),
  "utf8",
);

const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
const rows = parsed.data.filter((r) => r["Receipt ID"]);

const groups = new Map();
for (const r of rows) {
  const amt = parseFloat(r["Amount"] ?? "");
  if (!(amt > 0)) continue;
  const key = r["Check Date"];
  if (!key) continue;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(r);
}

const sortedKeys = [...groups.keys()].sort();
console.log(`Total rows parsed: ${rows.length}`);
console.log(`Distinct Check Dates: ${sortedKeys.length}`);

let grandTotal = 0;
let grandFee = 0;
for (const k of sortedKeys) {
  const bucket = groups.get(k);
  const total = bucket.reduce((s, r) => s + parseFloat(r["Amount"] || 0), 0);
  const fee = bucket.reduce((s, r) => s + parseFloat(r["Fee"] || 0), 0);
  grandTotal += total;
  grandFee += fee;
  console.log(
    `  ${k}  rows=${bucket.length}  total=${total.toFixed(2)}  fee=${fee.toFixed(2)}  net=${(total - fee).toFixed(2)}`,
  );
}
console.log(
  `Grand total=${grandTotal.toFixed(2)}  fee=${grandFee.toFixed(2)}  net=${(grandTotal - grandFee).toFixed(2)}`,
);

// Peek first OCPF output
const firstKey = sortedKeys[0];
const firstRow = groups.get(firstKey)[0];
const datePart = firstRow["Date"].slice(0, 10).split("-");
const dateFmt = `${datePart[1]}/${datePart[2]}/${datePart[0].slice(-2)}`;
console.log("\nSample OCPF row:");
console.log(
  [
    "2",
    "201",
    dateFmt,
    parseFloat(firstRow["Amount"]).toString(),
    firstRow["Donor Last Name"],
    firstRow["Donor First Name"],
    firstRow["Donor Addr1"],
    firstRow["Donor City"],
    firstRow["Donor State"],
    firstRow["Donor ZIP"],
    firstRow["Donor Occupation"],
    firstRow["Donor Employer"],
    "",
    "",
    "",
    "3",
  ].join("\t"),
);
