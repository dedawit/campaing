const express = require("express");
const cors = require("cors");
const multer = require("multer");
const xlsx = require("xlsx");
const nodemailer = require("nodemailer");
const MailComposer = require("nodemailer/lib/mail-composer");
const { ImapFlow } = require("imapflow");
const net = require("net");
const dns = require("dns");
const fs = require("fs");
const path = require("path");
const defaultConfig = require("./data/defaultConfig");

// Force IPv4 resolution & disable Node 20 multi-family race timeout so Gmail IMAP/SMTP connects reliably
if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}
if (typeof net.setDefaultAutoSelectFamily === "function") {
  net.setDefaultAutoSelectFamily(false);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(express.static(path.join(__dirname, "public")));

const DATA_DIR = path.join(__dirname, "data");
const CONFIG_PATH = path.join(DATA_DIR, "config.json");
const UPLOADS_DIR = path.join(__dirname, "uploads");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({ dest: UPLOADS_DIR });

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    fs.writeFileSync(
      CONFIG_PATH,
      JSON.stringify(defaultConfig, null, 2),
      "utf8",
    );
    return JSON.parse(JSON.stringify(defaultConfig));
  }
  try {
    const saved = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    return {
      accounts: { ...defaultConfig.accounts, ...(saved.accounts || {}) },
      campaigns: { ...defaultConfig.campaigns, ...(saved.campaigns || {}) },
      settings: { ...defaultConfig.settings, ...(saved.settings || {}) },
    };
  } catch (err) {
    return JSON.parse(JSON.stringify(defaultConfig));
  }
}

function saveConfig(newConfig) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(newConfig, null, 2), "utf8");
}

function colLetterToIndex(colRef) {
  if (typeof colRef === "number") return colRef;
  if (!colRef) return -1;
  const clean = String(colRef).trim().toUpperCase();
  if (/^\d+$/.test(clean)) return parseInt(clean, 10) - 1;
  let index = 0;
  for (let i = 0; i < clean.length; i++) {
    index = index * 26 + (clean.charCodeAt(i) - 64);
  }
  return index - 1;
}

function indexToColLetter(idx) {
  let letter = "";
  let temp = idx + 1;
  while (temp > 0) {
    const mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter;
}

function formatReviewDate(rawVal) {
  if (rawVal === undefined || rawVal === null || rawVal === "") return "";
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  if (typeof rawVal === "number" && rawVal > 20000 && rawVal < 80000) {
    const parsed = xlsx.SSF.parse_date_code(rawVal);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${months[parsed.m - 1]} ${parsed.d}, ${parsed.y}`;
    }
  }

  const str = String(rawVal).trim();
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10);
    const day = parseInt(isoMatch[3], 10);
    if (month >= 1 && month <= 12) {
      return `${months[month - 1]} ${day}, ${year}`;
    }
  }

  const usMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (usMatch) {
    const month = parseInt(usMatch[1], 10);
    const day = parseInt(usMatch[2], 10);
    const year = parseInt(usMatch[3], 10);
    if (month >= 1 && month <= 12) {
      return `${months[month - 1]} ${day}, ${year}`;
    }
  }

  const parsedDate = new Date(str);
  if (!isNaN(parsedDate.getTime()) && str.length >= 6) {
    return `${months[parsedDate.getUTCMonth()]} ${parsedDate.getUTCDate()}, ${parsedDate.getUTCFullYear()}`;
  }
  return str;
}

function cleanReviewText(rawText) {
  if (rawText === undefined || rawText === null) return "";
  const str = String(rawText)
    .replace(/\r\n/g, " ")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Strip pure emoji-only strings (e.g. "☹️🫠") when there are no alphanumeric/punctuation characters
  const hasLettersOrDigits = /[a-zA-Z0-9\u00C0-\u024F\u0400-\u04FF]/.test(str);
  if (!hasLettersOrDigits) return "";
  return str;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyCustomTags(htmlStr) {
  if (!htmlStr) return "";
  return String(htmlStr)
    .replace(
      /\[hl\]([\s\S]*?)\[\/hl\]/gi,
      '<mark style="background-color: #fff2a8;">$1</mark>',
    )
    .replace(
      /\[hl=([^\]]+)\]([\s\S]*?)\[\/hl\]/gi,
      '<mark style="background-color: $1;">$2</mark>',
    )
    .replace(/\[b\]([\s\S]*?)\[\/b\]/gi, "<strong>$1</strong>");
}

function htmlToPlainText(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li>/gi, "  • ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseRowRangeSpec(rangeStr, startRow, endRow, maxRows) {
  const selected = new Set();
  if (rangeStr && String(rangeStr).trim() !== "") {
    const parts = String(rangeStr).split(",");
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const dash = trimmed.match(/^(\d+)\s*-\s*(\d+)$/);
      if (dash) {
        const s = Math.max(1, parseInt(dash[1], 10));
        const e = Math.min(maxRows, parseInt(dash[2], 10));
        for (let r = Math.min(s, e); r <= Math.max(s, e); r++) selected.add(r);
      } else if (/^\d+$/.test(trimmed)) {
        const r = parseInt(trimmed, 10);
        if (r >= 1 && r <= maxRows) selected.add(r);
      }
    }
  } else {
    const s = Math.max(1, parseInt(startRow, 10) || 1);
    const e = Math.min(maxRows, parseInt(endRow, 10) || maxRows);
    for (let r = Math.min(s, e); r <= Math.max(s, e); r++) selected.add(r);
  }
  return Array.from(selected).sort((a, b) => a - b);
}

function getCellValue(rowArr, colSpec) {
  const idx = colLetterToIndex(colSpec);
  if (idx < 0 || !Array.isArray(rowArr) || idx >= rowArr.length) return "";
  const val = rowArr[idx];
  return val === undefined || val === null ? "" : String(val).trim();
}

function resolveSignatureHtml(accountConfig) {
  if (!accountConfig) return "";
  let sig = accountConfig.signatureHtml || "";
  const logoData = accountConfig.logoDataUrl || "";
  const logoWidth = parseInt(accountConfig.logoWidth, 10) || 165;
  if (logoData && !sig.includes("data:image/")) {
    if (/<img\b[^>]*class=["'][^"']*sig-logo-img[^"']*["'][^>]*>/i.test(sig)) {
      sig = sig.replace(
        /<img\b[^>]*class=["'][^"']*sig-logo-img[^"']*["'][^>]*>/i,
        `<img class="sig-logo-img" src="${logoData}" alt="Logo" width="${logoWidth}" style="display: block; width: ${logoWidth}px; height: auto; border: 0;" />`,
      );
    } else {
      sig = `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="${logoData}" alt="Logo" width="${logoWidth}" style="display: block; width: ${logoWidth}px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        ${sig}
      </td>
    </tr>
  </table>
</div>`;
    }
  }
  return sig;
}

function buildEmailsFromSheet(
  rows2D,
  rowNumbers,
  campaignConfig,
  accountConfig,
) {
  const colMap = campaignConfig.columnMap || {};
  const signatureHtml = resolveSignatureHtml(accountConfig);

  if (campaignConfig.mode === "multi_row_reviews") {
    const groups = [];
    const groupByKey = new Map();

    for (const excelRowNum of rowNumbers) {
      const rowArr = rows2D[excelRowNum - 1] || [];
      const businessName = getCellValue(rowArr, colMap.businessName);
      const email = getCellValue(rowArr, colMap.email);
      const reviewerName = getCellValue(rowArr, colMap.reviewerName);
      const ratingRaw = getCellValue(rowArr, colMap.rating);
      const dateRaw = rowArr[colLetterToIndex(colMap.reviewDate)];
      const reviewTextRaw = getCellValue(rowArr, colMap.reviewText);

      // Skip header row or completely empty rows
      if (!email || !email.includes("@")) continue;

      const key = `${email.toLowerCase()}||${businessName.toLowerCase()}`;
      let group = groupByKey.get(key);
      if (!group) {
        group = {
          businessName: businessName || "Practice",
          email: email.trim(),
          excelRows: [],
          reviews: [],
        };
        groupByKey.set(key, group);
        groups.push(group);
      }

      group.excelRows.push(excelRowNum);
      if (reviewerName || ratingRaw || reviewTextRaw) {
        const ratingNum = parseInt(ratingRaw, 10) || 1;
        const formattedDate = formatReviewDate(dateRaw);
        const cleanedText = cleanReviewText(reviewTextRaw);
        group.reviews.push({
          excelRow: excelRowNum,
          reviewerName: reviewerName || "Anonymous",
          rating: ratingNum,
          reviewDate: formattedDate,
          reviewText: cleanedText,
        });
      }
    }

    return groups.map((group, idx) => {
      const reviewsListHtml =
        `<ol style="margin: 12px 0 16px 24px; padding: 0;">\n` +
        group.reviews
          .map((rev) => {
            const headerPart = `${escapeHtml(rev.reviewerName)} — ${rev.rating}-star Google Review${rev.reviewDate ? " — " + escapeHtml(rev.reviewDate) : ""}`;
            const quotePart = `“${escapeHtml(rev.reviewText)}”`;
            return `    <li style="margin-bottom: 12px;">${headerPart} ${quotePart}</li>`;
          })
          .join("\n") +
        `\n  </ol>`;

      const subject = applyCustomTags(campaignConfig.subjectTemplate)
        .replace(/\{\{\s*businessName\s*\}\}/gi, group.businessName)
        .replace(/\{\{\s*recipientName\s*\}\}/gi, group.businessName);

      let bodyHtml = applyCustomTags(campaignConfig.bodyHtml)
        .replace(/\{\{\s*businessName\s*\}\}/gi, escapeHtml(group.businessName))
        .replace(
          /\{\{\s*recipientName\s*\}\}/gi,
          escapeHtml(group.businessName),
        )
        .replace(/\{\{\s*reviewsList\s*\}\}/gi, reviewsListHtml)
        .replace(/\{\{\s*email\s*\}\}/gi, escapeHtml(group.email));

      const fullHtml = `<div class="email-body-part">${bodyHtml}</div>\n<div class="email-signature-part">${applyCustomTags(signatureHtml)}</div>`;

      return {
        id: `item_${idx + 1}`,
        enabled: true,
        excelRows: group.excelRows,
        excelRowsLabel:
          group.excelRows.length > 1
            ? `${group.excelRows[0]}–${group.excelRows[group.excelRows.length - 1]} (${group.excelRows.length} rows)`
            : `${group.excelRows[0]}`,
        to: group.email,
        recipientName: group.businessName,
        reviewCount: group.reviews.length,
        subject,
        html: fullHtml,
      };
    });
  } else {
    // single_row mode (SUP and CHURCH)
    const items = [];
    for (const excelRowNum of rowNumbers) {
      const rowArr = rows2D[excelRowNum - 1] || [];
      const email = getCellValue(rowArr, colMap.email);
      if (!email || !email.includes("@")) continue;

      const rawName = getCellValue(rowArr, colMap.recipientName) || "there";
      const firstName = rawName.split(/\s+/)[0] || rawName;
      const displayName = campaignConfig.useFirstNameOnly ? firstName : rawName;
      const organization = getCellValue(rowArr, colMap.organization || "I");

      const subject = applyCustomTags(campaignConfig.subjectTemplate)
        .replace(/\{\{\s*recipientName\s*\}\}/gi, displayName)
        .replace(/\{\{\s*firstName\s*\}\}/gi, firstName)
        .replace(/\{\{\s*fullName\s*\}\}/gi, rawName)
        .replace(/\{\{\s*businessName\s*\}\}/gi, displayName)
        .replace(/\[Name\]/gi, displayName)
        .replace(/\[First Name\]/gi, displayName);

      let bodyHtml = applyCustomTags(campaignConfig.bodyHtml)
        .replace(/\{\{\s*recipientName\s*\}\}/gi, escapeHtml(displayName))
        .replace(/\{\{\s*firstName\s*\}\}/gi, escapeHtml(firstName))
        .replace(/\{\{\s*fullName\s*\}\}/gi, escapeHtml(rawName))
        .replace(/\{\{\s*businessName\s*\}\}/gi, escapeHtml(displayName))
        .replace(/\{\{\s*organization\s*\}\}/gi, escapeHtml(organization))
        .replace(/\{\{\s*email\s*\}\}/gi, escapeHtml(email))
        .replace(/\[Name\]/gi, escapeHtml(displayName))
        .replace(/\[First Name\]/gi, escapeHtml(displayName));

      const fullHtml = `<div class="email-body-part">${bodyHtml}</div>\n<div class="email-signature-part">${applyCustomTags(signatureHtml)}</div>`;

      items.push({
        id: `item_${items.length + 1}`,
        enabled: true,
        excelRows: [excelRowNum],
        excelRowsLabel: `${excelRowNum}`,
        to: email.trim(),
        recipientName: displayName,
        reviewCount: 0,
        subject,
        html: fullHtml,
      });
    }
    return items;
  }
}

// Keep last uploaded workbook in memory for quick re-parsing when user changes row range or sheet
let cachedWorkbook = null;
let cachedFilename = "";

// Active send job state
let sendJob = {
  status: "idle", // idle | running | paused | completed | cancelled | error
  campaignId: "",
  accountEmail: "",
  total: 0,
  sent: 0,
  failed: 0,
  currentIndex: 0,
  delaySecondsMin: 5,
  delaySecondsMax: 10,
  logs: [],
  startedAt: null,
  finishedAt: null,
};

// API: Get configuration
app.get("/api/config", (req, res) => {
  res.json(loadConfig());
});

// API: Save configuration
app.post("/api/config", (req, res) => {
  try {
    const current = loadConfig();
    const updated = {
      accounts: req.body.accounts || current.accounts,
      campaigns: req.body.campaigns || current.campaigns,
      settings: req.body.settings || current.settings,
    };
    saveConfig(updated);
    res.json({ ok: true, config: updated });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// API: Reset templates to defaults (preserving saved account emails & passwords)
app.post("/api/config/reset-templates", (req, res) => {
  try {
    const current = loadConfig();
    const updated = {
      accounts: current.accounts,
      campaigns: JSON.parse(JSON.stringify(defaultConfig.campaigns)),
      settings: current.settings,
    };
    saveConfig(updated);
    res.json({ ok: true, config: updated });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// API: Verify Gmail SMTP credentials
app.post("/api/verify-smtp", async (req, res) => {
  const { email, appPassword } = req.body;
  if (!email || !appPassword) {
    return res
      .status(400)
      .json({ ok: false, error: "Email and Gmail App Password are required." });
  }
  try {
    const cleanPass = String(appPassword).replace(/\s+/g, "");
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: email.trim(),
        pass: cleanPass,
      },
    });
    await transporter.verify();
    res.json({
      ok: true,
      message: `Successfully authenticated ${email} with Gmail SMTP!`,
    });
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: `SMTP Authentication Failed: ${err.message}`,
    });
  }
});

// API: Upload Excel file and inspect sheets + sample rows
app.post("/api/upload-excel", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ ok: false, error: "No Excel file uploaded." });
    }
    const workbook = xlsx.readFile(req.file.path, { cellDates: false });
    cachedWorkbook = workbook;
    cachedFilename = req.file.originalname;

    // Clean up temporary file
    fs.unlink(req.file.path, () => {});

    const sheetSummaries = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      const rows = xlsx.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
        raw: true,
      });
      const maxCols = rows.reduce(
        (m, r) => Math.max(m, Array.isArray(r) ? r.length : 0),
        0,
      );
      const sampleColumns = [];
      for (let c = 0; c < maxCols; c++) {
        const colLetter = indexToColLetter(c);
        const firstNonEmpty = rows.find(
          (r) => r && r[c] !== undefined && String(r[c]).trim() !== "",
        );
        const previewVal = firstNonEmpty
          ? String(firstNonEmpty[c]).slice(0, 40)
          : "";
        sampleColumns.push({ letter: colLetter, preview: previewVal });
      }
      return {
        name,
        totalRows: rows.length,
        columns: sampleColumns,
      };
    });

    res.json({
      ok: true,
      filename: cachedFilename,
      sheets: sheetSummaries,
    });
  } catch (err) {
    res
      .status(500)
      .json({ ok: false, error: `Failed to read Excel file: ${err.message}` });
  }
});

// API: Parse selected sheet & row range into previewable emails
app.post("/api/preview-campaign", (req, res) => {
  try {
    if (!cachedWorkbook) {
      return res
        .status(400)
        .json({ ok: false, error: "Please upload an Excel file first." });
    }
    const {
      sheetName,
      campaignId,
      startRow,
      endRow,
      rangeSpec,
      customCampaign,
      customAccount,
    } = req.body;
    const config = loadConfig();

    const campaignConfig = customCampaign || config.campaigns[campaignId];
    if (!campaignConfig) {
      return res
        .status(400)
        .json({ ok: false, error: `Unknown campaign: ${campaignId}` });
    }
    const accountConfig =
      customAccount || config.accounts[campaignConfig.accountId];

    const targetSheetName = sheetName || cachedWorkbook.SheetNames[0];
    const sheet = cachedWorkbook.Sheets[targetSheetName];
    if (!sheet) {
      return res
        .status(400)
        .json({ ok: false, error: `Sheet "${targetSheetName}" not found.` });
    }

    const rows2D = xlsx.utils.sheet_to_json(sheet, {
      header: 1,
      defval: "",
      raw: true,
    });
    const rowNumbers = parseRowRangeSpec(
      rangeSpec,
      startRow,
      endRow,
      rows2D.length,
    );
    const emails = buildEmailsFromSheet(
      rows2D,
      rowNumbers,
      campaignConfig,
      accountConfig,
    );

    // Also return raw rows in range so user can inspect the exact Excel rows if needed
    const rawPreviewRows = rowNumbers.slice(0, 100).map((rNum) => {
      const rowArr = rows2D[rNum - 1] || [];
      const cells = {};
      rowArr.forEach((val, idx) => {
        if (val !== "" && val !== null && val !== undefined) {
          cells[indexToColLetter(idx)] = String(val).slice(0, 80);
        }
      });
      return { excelRow: rNum, cells };
    });

    res.json({
      ok: true,
      sheetName: targetSheetName,
      totalSheetRows: rows2D.length,
      selectedRowCount: rowNumbers.length,
      emails,
      rawPreviewRows,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureAccountLogoInjected(htmlString, account) {
  let html = String(htmlString || "");
  if (!account) return html;
  const latestSig = resolveSignatureHtml(account);
  if (
    /<div class=["']email-signature-part["']>[\s\S]*?<\/div>\s*$/i.test(html)
  ) {
    html = html.replace(
      /<div class=["']email-signature-part["']>[\s\S]*?<\/div>\s*$/i,
      `<div class="email-signature-part">${applyCustomTags(latestSig)}</div>`,
    );
  } else if (account.logoDataUrl && !html.includes("data:image/")) {
    const w = parseInt(account.logoWidth, 10) || 165;
    if (/<img\b[^>]*class=["'][^"']*sig-logo-img[^"']*["'][^>]*>/i.test(html)) {
      html = html.replace(
        /<img\b[^>]*class=["'][^"']*sig-logo-img[^"']*["'][^>]*>/i,
        `<img class="sig-logo-img" src="${account.logoDataUrl}" alt="Logo" width="${w}" style="display: block; width: ${w}px; height: auto; border: 0;" />`,
      );
    }
  }
  return html;
}

function extractInlineCidAttachments(htmlString, account) {
  const attachments = [];
  let counter = 1;
  const hydratedHtml = ensureAccountLogoInjected(htmlString, account);
  const processedHtml = hydratedHtml.replace(
    /(<img\b[^>]*?\bsrc=["'])(data:image\/([a-zA-Z0-9+.-]+);base64,([^"']+))(["'][^>]*>)/gi,
    (fullMatch, prefix, dataUri, imgSubtype, base64Data, suffix) => {
      const ext =
        imgSubtype === "jpeg" ? "jpg" : imgSubtype.replace(/[^a-z0-9]/gi, "");
      const cid = `sig_logo_${counter++}@campaign.mailer`;
      const cleanBase64 = base64Data.replace(/\s+/g, "");
      attachments.push({
        filename: `logo-${counter}.${ext || "png"}`,
        content: Buffer.from(cleanBase64, "base64"),
        contentType: `image/${imgSubtype}`,
        contentDisposition: "inline",
        cid,
      });
      return `${prefix}cid:${cid}${suffix}`;
    },
  );
  return { html: processedHtml, attachments };
}

function stripSignaturePart(htmlString) {
  return String(htmlString || "").replace(
    /<div class=["']email-signature-part["']>[\s\S]*?<\/div>\s*$/i,
    "",
  );
}

function buildRawMimeBuffer(mailOptions) {
  return new Promise((resolve, reject) => {
    const composer = new MailComposer(mailOptions);
    composer.compile().build((err, messageBuffer) => {
      if (err) return reject(err);
      resolve(messageBuffer);
    });
  });
}

async function resolveGmailDraftsFolder(imapClient) {
  const list = await imapClient.list();
  const draftsBox = list.find(
    (box) =>
      box.specialUse === "\\Drafts" ||
      (box.flags && box.flags.has && box.flags.has("\\Drafts")) ||
      /drafts/i.test(box.path),
  );
  return draftsBox ? draftsBox.path : "[Gmail]/Drafts";
}

async function processSendQueue(
  emailsToSend,
  account,
  delayMin,
  delayMax,
  dryRun,
  deliveryMode = "smtp",
  includeAppSignatureInDrafts = true,
) {
  let transporter = null;
  let imapClient = null;
  let draftsPath = "[Gmail]/Drafts";

  const isDraftMode = deliveryMode === "gmail_drafts";
  const cleanPass = account
    ? String(account.appPassword || "").replace(/\s+/g, "")
    : "";

  if (!dryRun) {
    if (isDraftMode) {
      imapClient = new ImapFlow({
        host: "imap.gmail.com",
        port: 993,
        secure: true,
        logger: false,
        auth: {
          user: account.email.trim(),
          pass: cleanPass,
        },
      });
      try {
        await imapClient.connect();
        draftsPath = await resolveGmailDraftsFolder(imapClient);
      } catch (connErr) {
        sendJob.failed = emailsToSend.length;
        sendJob.status = "completed";
        sendJob.finishedAt = new Date().toISOString();
        sendJob.logs.push({
          index: 1,
          excelRows: "ALL",
          to: account.email,
          recipientName: "IMAP Connection",
          subject: "Gmail Drafts Connection",
          status: "FAILED",
          error: `Gmail IMAP Connect Failed: ${connErr.responseText || connErr.message || connErr.code || String(connErr)}`,
          timestamp: new Date().toISOString(),
        });
        return;
      }
    } else {
      transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: account.email.trim(),
          pass: cleanPass,
        },
      });
    }
  }

  for (let i = 0; i < emailsToSend.length; i++) {
    while (sendJob.status === "paused") {
      await sleep(500);
    }
    if (sendJob.status === "cancelled") {
      break;
    }

    sendJob.currentIndex = i + 1;
    const item = emailsToSend[i];

    try {
      if (dryRun) {
        await sleep(250);
      } else {
        const fromHeader = account.senderName
          ? `"${account.senderName.replace(/"/g, "")}" <${account.email.trim()}>`
          : account.email.trim();

        const rawHtmlToUse =
          isDraftMode && !includeAppSignatureInDrafts
            ? stripSignaturePart(item.html)
            : item.html;

        const { html: finalHtml, attachments } = extractInlineCidAttachments(
          rawHtmlToUse,
          isDraftMode && !includeAppSignatureInDrafts ? null : account,
        );

        const mailOptions = {
          from: fromHeader,
          to: item.to,
          subject: item.subject,
          html: finalHtml,
          text: htmlToPlainText(rawHtmlToUse),
          attachments,
        };

        if (isDraftMode) {
          const rawMime = await buildRawMimeBuffer(mailOptions);
          await imapClient.append(draftsPath, rawMime, ["\\Draft", "\\Seen"]);
        } else {
          await transporter.sendMail(mailOptions);
        }
      }

      sendJob.sent++;
      sendJob.logs.push({
        index: i + 1,
        excelRows: item.excelRowsLabel,
        to: item.to,
        recipientName: item.recipientName,
        subject: item.subject,
        status: dryRun
          ? isDraftMode
            ? "DRY-RUN DRAFT OK"
            : "DRY-RUN SENT OK"
          : isDraftMode
            ? "SAVED TO GMAIL DRAFTS"
            : "SENT VIA SMTP",
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      sendJob.failed++;
      sendJob.logs.push({
        index: i + 1,
        excelRows: item.excelRowsLabel,
        to: item.to,
        recipientName: item.recipientName,
        subject: item.subject,
        status: "FAILED",
        error: err.message,
        timestamp: new Date().toISOString(),
      });
    }

    // Throttle before next email (draft mode only needs a tiny 300ms pause; SMTP uses full delay)
    if (i < emailsToSend.length - 1 && sendJob.status === "running") {
      const minMs = Math.max(0, (Number(delayMin) || 0) * 1000);
      const maxMs = Math.max(minMs, (Number(delayMax) || 0) * 1000);
      const waitMs =
        dryRun || isDraftMode
          ? 250
          : Math.floor(minMs + Math.random() * (maxMs - minMs));
      const step = 250;
      let waited = 0;
      while (waited < waitMs && sendJob.status === "running") {
        await sleep(Math.min(step, waitMs - waited));
        waited += step;
      }
    }
  }

  if (imapClient) {
    try {
      await imapClient.logout();
    } catch (_) {
      // ignore close errors
    }
  }

  if (sendJob.status !== "cancelled") {
    sendJob.status = "completed";
  }
  sendJob.finishedAt = new Date().toISOString();
}

// API: Start sending queued emails or pushing to Gmail Drafts
app.post("/api/send-campaign", async (req, res) => {
  try {
    if (sendJob.status === "running" || sendJob.status === "paused") {
      return res
        .status(400)
        .json({ ok: false, error: "A campaign is already in progress." });
    }

    const {
      campaignId,
      accountId,
      emails,
      delaySecondsMin,
      delaySecondsMax,
      dryRun,
      deliveryMode,
      includeAppSignatureInDrafts,
    } = req.body;
    const config = loadConfig();
    const campaign = config.campaigns[campaignId] || {};
    const account = config.accounts[accountId || campaign.accountId];
    const mode = deliveryMode === "gmail_drafts" ? "gmail_drafts" : "smtp";

    if (!Array.isArray(emails) || emails.length === 0) {
      return res
        .status(400)
        .json({ ok: false, error: "No emails selected to send." });
    }

    if (!dryRun) {
      if (!account || !account.email || !account.appPassword) {
        return res.status(400).json({
          ok: false,
          error: `Missing Gmail address or App Password for "${account ? account.label : accountId}". Please configure it in the Accounts & Signatures tab.`,
        });
      }
    }

    sendJob = {
      status: "running",
      campaignId: campaignId || "CUSTOM",
      accountEmail: account ? account.email : "dry-run@example.com",
      deliveryMode: mode,
      dryRun: Boolean(dryRun),
      total: emails.length,
      sent: 0,
      failed: 0,
      currentIndex: 0,
      delaySecondsMin: Number(
        delaySecondsMin ?? config.settings.delaySecondsMin ?? 5,
      ),
      delaySecondsMax: Number(
        delaySecondsMax ?? config.settings.delaySecondsMax ?? 10,
      ),
      logs: [],
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };

    processSendQueue(
      emails,
      account,
      sendJob.delaySecondsMin,
      sendJob.delaySecondsMax,
      Boolean(dryRun),
      mode,
      includeAppSignatureInDrafts !== false,
    );

    res.json({ ok: true, job: sendJob });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// API: Get send job status
app.get("/api/send-status", (req, res) => {
  res.json({ ok: true, job: sendJob });
});

// API: Control running job (pause / resume / cancel)
app.post("/api/send-control", (req, res) => {
  const { action } = req.body;
  if (action === "pause" && sendJob.status === "running") {
    sendJob.status = "paused";
  } else if (action === "resume" && sendJob.status === "paused") {
    sendJob.status = "running";
  } else if (
    action === "cancel" &&
    (sendJob.status === "running" || sendJob.status === "paused")
  ) {
    sendJob.status = "cancelled";
  }
  res.json({ ok: true, job: sendJob });
});

app.listen(PORT, () => {
  console.log(`Bulk Email Campaign Server running on http://localhost:${PORT}`);
});
