let appConfig = null;
let uploadedSheets = [];
let preparedEmails = [];
let currentModalEmailId = null;
let isSourceView = false;
let pollTimer = null;
let lastJobLogs = [];

function showToast(msg, isError = false) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.style.background = isError ? "#dc2626" : "#0f172a";
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3800);
}

// Tab switching
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Load initial configuration
async function fetchConfig() {
  try {
    const res = await fetch("/api/config");
    appConfig = await res.json();
    if (appConfig.settings) {
      document.getElementById("delayMinInput").value =
        appConfig.settings.delaySecondsMin ?? 5;
      document.getElementById("delayMaxInput").value =
        appConfig.settings.delaySecondsMax ?? 10;
    }
    updateRunnerCampaignUI();
    loadEditorCampaignUI();
    renderAccountsTab();
  } catch (err) {
    showToast("Failed to load configuration: " + err.message, true);
  }
}

function updateRunnerCampaignUI() {
  if (!appConfig) return;
  const campaignId = document.getElementById("runnerCampaignSelect").value;
  const camp = appConfig.campaigns[campaignId];
  if (!camp) return;

  const acc = appConfig.accounts[camp.accountId];
  const badge = document.getElementById("runnerSenderBadge");
  if (acc) {
    const statusText =
      acc.email && acc.appPassword
        ? `Ready (${acc.email})`
        : `Needs App Password in Tab 3 (${acc.email || "no email set"})`;
    badge.textContent = `Sender Account: ${acc.label} — ${statusText}`;
  }

  // Render quick column mapping inputs
  const container = document.getElementById("runnerColMapContainer");
  container.innerHTML = "";
  const colMap = camp.columnMap || {};
  Object.keys(colMap).forEach((fieldKey) => {
    const div = document.createElement("div");
    div.className = "col-map-item";
    div.innerHTML = `
      <label>${fieldKey} Column</label>
      <input type="text" data-col-field="${fieldKey}" value="${colMap[fieldKey] || ""}" placeholder="e.g. A, D, F" />
    `;
    container.appendChild(div);
  });
}

document
  .getElementById("runnerCampaignSelect")
  .addEventListener("change", () => {
    updateRunnerCampaignUI();
  });

// Upload Excel file
document
  .getElementById("uploadExcelBtn")
  .addEventListener("click", async () => {
    const fileInput = document.getElementById("excelFileInput");
    if (!fileInput.files || fileInput.files.length === 0) {
      showToast("Please select an Excel (.xlsx/.xls/.csv) file first.", true);
      return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    const btn = document.getElementById("uploadExcelBtn");
    btn.disabled = true;
    btn.textContent = "Loading...";

    try {
      const res = await fetch("/api/upload-excel", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);

      uploadedSheets = data.sheets || [];
      const sheetSelect = document.getElementById("sheetSelect");
      sheetSelect.innerHTML = "";
      uploadedSheets.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.name;
        opt.textContent = `${s.name} (${s.totalRows} rows)`;
        sheetSelect.appendChild(opt);
      });

      document.getElementById("sheetPickerGroup").style.display =
        uploadedSheets.length > 0 ? "block" : "none";
      if (uploadedSheets.length > 0) {
        document.getElementById("endRowInput").value =
          uploadedSheets[0].totalRows || 50;
      }

      document.getElementById("uploadedFileStatus").innerHTML =
        `<strong style="color:#16a34a;">Loaded:</strong> ${data.filename} (${uploadedSheets.length} sheet${uploadedSheets.length === 1 ? "" : "s"})`;
      showToast(`Loaded "${data.filename}" successfully!`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = "Load File";
    }
  });

// Automatically upload when user selects a file
document.getElementById("excelFileInput").addEventListener("change", () => {
  const fileInput = document.getElementById("excelFileInput");
  if (fileInput.files && fileInput.files.length > 0) {
    document.getElementById("uploadExcelBtn").click();
  }
});

document.getElementById("sheetSelect").addEventListener("change", (e) => {
  const sheetInfo = uploadedSheets.find((s) => s.name === e.target.value);
  if (sheetInfo) {
    document.getElementById("endRowInput").value = sheetInfo.totalRows;
  }
});

// Generate Preview from Selected Rows
document
  .getElementById("generatePreviewBtn")
  .addEventListener("click", async () => {
    if (!appConfig) return;
    const campaignId = document.getElementById("runnerCampaignSelect").value;
    const camp = JSON.parse(JSON.stringify(appConfig.campaigns[campaignId]));

    // Read any column mapping overrides from UI
    document
      .querySelectorAll("#runnerColMapContainer input[data-col-field]")
      .forEach((inp) => {
        camp.columnMap[inp.dataset.colField] = inp.value.trim().toUpperCase();
      });

    // Also save updated columnMap into appConfig
    appConfig.campaigns[campaignId].columnMap = camp.columnMap;

    const sheetName = document.getElementById("sheetSelect").value;
    const startRow =
      parseInt(document.getElementById("startRowInput").value, 10) || 1;
    const endRow =
      parseInt(document.getElementById("endRowInput").value, 10) || 50;
    const rangeSpec = document.getElementById("rangeSpecInput").value.trim();

    try {
      const res = await fetch("/api/preview-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName,
          campaignId,
          startRow,
          endRow,
          rangeSpec,
          customCampaign: camp,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);

      preparedEmails = data.emails || [];
      renderPreviewTable();

      document.getElementById("previewSummaryBar").innerHTML =
        `Parsed <strong>${data.selectedRowCount}</strong> Excel row(s) from sheet <strong>"${data.sheetName}"</strong> &rarr; Prepared <strong>${preparedEmails.length}</strong> email(s) for campaign <strong>${campaignId}</strong>.`;

      showToast(`Prepared ${preparedEmails.length} email(s) ready for review!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

function renderPreviewTable() {
  const tbody = document.getElementById("previewTableBody");
  tbody.innerHTML = "";

  if (preparedEmails.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No valid recipient emails found in the selected row range. Check your row numbers or column mapping.</td></tr>`;
    updateSendButtonCount();
    return;
  }

  preparedEmails.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="checkbox" class="row-enable-cb" data-id="${item.id}" ${item.enabled ? "checked" : ""} /></td>
      <td><span class="helper-badge">Row ${item.excelRowsLabel}</span></td>
      <td><strong>${escapeText(item.to)}</strong></td>
      <td>${escapeText(item.recipientName)}</td>
      <td>${item.reviewCount > 0 ? `${item.reviewCount} review(s)` : "Single row"}</td>
      <td>${escapeText(item.subject)}</td>
      <td>
        <button type="button" class="btn btn-outline btn-sm preview-item-btn" data-id="${item.id}">
          Preview / Edit
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".row-enable-cb").forEach((cb) => {
    cb.addEventListener("change", () => {
      const target = preparedEmails.find((e) => e.id === cb.dataset.id);
      if (target) target.enabled = cb.checked;
      updateSendButtonCount();
    });
  });

  tbody.querySelectorAll(".preview-item-btn").forEach((btn) => {
    btn.addEventListener("click", () => openEmailModal(btn.dataset.id));
  });

  updateSendButtonCount();
}

function escapeText(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function updateSendButtonCount() {
  const enabledCount = preparedEmails.filter((e) => e.enabled).length;
  const sendBtn = document.getElementById("sendSelectedBtn");
  const draftsBtn = document.getElementById("pushDraftsBtn");
  const isDryRun = document.getElementById("dryRunCheckbox").checked;
  sendBtn.disabled = enabledCount === 0;
  draftsBtn.disabled = enabledCount === 0;
  sendBtn.textContent = isDryRun
    ? `Dry-Run SMTP (${enabledCount})`
    : `🚀 Send Directly via SMTP (${enabledCount})`;
  draftsBtn.textContent = isDryRun
    ? `Dry-Run Gmail Drafts (${enabledCount})`
    : `📥 Push to Gmail Drafts for Mailsuite (${enabledCount})`;
}

document
  .getElementById("dryRunCheckbox")
  .addEventListener("change", updateSendButtonCount);

document.getElementById("selectAllCheckbox").addEventListener("change", (e) => {
  const checked = e.target.checked;
  preparedEmails.forEach((item) => {
    item.enabled = checked;
  });
  renderPreviewTable();
});

// Single Email Preview / Edit Modal
function openEmailModal(itemId) {
  const item = preparedEmails.find((e) => e.id === itemId);
  if (!item) return;
  currentModalEmailId = itemId;

  document.getElementById("modalToInput").value = item.to;
  document.getElementById("modalRowsInput").value =
    `Excel Row(s): ${item.excelRowsLabel}`;
  document.getElementById("modalSubjectInput").value = item.subject;
  document.getElementById("modalHtmlEditor").innerHTML = item.html;
  document.getElementById("emailModal").classList.remove("hidden");
}

document.getElementById("closeModalBtn").addEventListener("click", () => {
  document.getElementById("emailModal").classList.add("hidden");
});

document.getElementById("saveModalEmailBtn").addEventListener("click", () => {
  const item = preparedEmails.find((e) => e.id === currentModalEmailId);
  if (item) {
    item.to = document.getElementById("modalToInput").value.trim();
    item.subject = document.getElementById("modalSubjectInput").value.trim();
    item.html = document.getElementById("modalHtmlEditor").innerHTML;
    renderPreviewTable();
    showToast("Updated individual email.");
  }
  document.getElementById("emailModal").classList.add("hidden");
});

document.querySelectorAll("[data-modal-cmd]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.execCommand(btn.dataset.modalCmd, false, null);
  });
});

document.getElementById("modalHighlightBtn").addEventListener("click", () => {
  document.execCommand("hiliteColor", false, "#fff2a8");
});

document.getElementById("modalLinkBtn").addEventListener("click", () => {
  const url = prompt("Enter URL (e.g. https://...):", "https://");
  if (url) document.execCommand("createLink", false, url);
});

async function startDispatch(deliveryMode) {
  const selected = preparedEmails.filter((e) => e.enabled);
  if (selected.length === 0) return;

  const campaignId = document.getElementById("runnerCampaignSelect").value;
  const camp = appConfig.campaigns[campaignId];
  const dryRun = document.getElementById("dryRunCheckbox").checked;
  const includeAppSignatureInDrafts = document.getElementById(
    "includeSigInDraftsCheckbox",
  ).checked;
  const delaySecondsMin =
    parseFloat(document.getElementById("delayMinInput").value) || 0;
  const delaySecondsMax =
    parseFloat(document.getElementById("delayMaxInput").value) || 0;

  if (!dryRun) {
    const acc = appConfig.accounts[camp.accountId];
    const promptMsg =
      deliveryMode === "gmail_drafts"
        ? `Push ${selected.length} prepared email(s) directly into the Gmail Drafts folder of ${acc ? acc.email : "configured account"} so you can send them with Mailsuite?`
        : `Ready to send ${selected.length} real email(s) immediately via SMTP for campaign "${campaignId}" from ${acc ? acc.email : "configured account"}?`;
    if (!confirm(promptMsg)) return;
  }

  try {
    const res = await fetch("/api/send-campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId,
        accountId: camp.accountId,
        emails: selected,
        delaySecondsMin,
        delaySecondsMax,
        dryRun,
        deliveryMode,
        includeAppSignatureInDrafts,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);

    document.getElementById("sendProgressPanel").classList.remove("hidden");
    startStatusPolling();
  } catch (err) {
    showToast(err.message, true);
  }
}

document
  .getElementById("sendSelectedBtn")
  .addEventListener("click", () => startDispatch("smtp"));

document
  .getElementById("pushDraftsBtn")
  .addEventListener("click", () => startDispatch("gmail_drafts"));

function startStatusPolling() {
  clearInterval(pollTimer);
  pollJobStatus();
  pollTimer = setInterval(pollJobStatus, 1000);
}

async function pollJobStatus() {
  try {
    const res = await fetch("/api/send-status");
    const data = await res.json();
    if (!data.ok) return;

    const job = data.job;
    lastJobLogs = job.logs || [];
    const doneCount = job.sent + job.failed;
    const pct = job.total > 0 ? Math.round((doneCount / job.total) * 100) : 0;

    document.getElementById("progressBarInner").style.width = `${pct}%`;
    document.getElementById("progressCountsText").textContent =
      `Sent: ${job.sent} | Failed: ${job.failed} | Total: ${job.total}`;

    const isDrafts = job.deliveryMode === "gmail_drafts";
    const statusLabelMap = {
      running: job.dryRun
        ? "Running Dry-Run Simulation..."
        : isDrafts
          ? `Pushing to Gmail Drafts (${job.accountEmail})...`
          : `Sending via ${job.accountEmail}...`,
      paused: "Paused",
      completed: isDrafts
        ? "All Drafts Saved! Open Gmail -> Drafts to click Send with Mailsuite."
        : "Completed!",
      cancelled: "Cancelled",
    };
    document.getElementById("progressStatusText").textContent =
      statusLabelMap[job.status] || job.status;

    document
      .getElementById("pauseJobBtn")
      .classList.toggle("hidden", job.status !== "running");
    document
      .getElementById("resumeJobBtn")
      .classList.toggle("hidden", job.status !== "paused");

    const logsEl = document.getElementById("sendLogsList");
    logsEl.innerHTML = lastJobLogs
      .slice()
      .reverse()
      .map((l) => {
        const errPart = l.error ? ` — Error: ${escapeText(l.error)}` : "";
        return `<div class="log-line ${l.status === "FAILED" ? "failed" : ""}">[${l.status}] Row ${escapeText(l.excelRows)} &rarr; ${escapeText(l.to)} (${escapeText(l.recipientName)})${errPart}</div>`;
      })
      .join("");

    if (job.status === "completed" || job.status === "cancelled") {
      clearInterval(pollTimer);
    }
  } catch (err) {
    // ignore transient poll error
  }
}

document
  .getElementById("pauseJobBtn")
  .addEventListener("click", () => controlJob("pause"));
document
  .getElementById("resumeJobBtn")
  .addEventListener("click", () => controlJob("resume"));
document
  .getElementById("cancelJobBtn")
  .addEventListener("click", () => controlJob("cancel"));

async function controlJob(action) {
  await fetch("/api/send-control", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  pollJobStatus();
}

document.getElementById("downloadLogBtn").addEventListener("click", () => {
  if (!lastJobLogs.length) {
    showToast("No send logs available yet.", true);
    return;
  }
  const headers = [
    "Index",
    "ExcelRows",
    "To",
    "RecipientName",
    "Subject",
    "Status",
    "Error",
    "Timestamp",
  ];
  const csvRows = [
    headers.join(","),
    ...lastJobLogs.map((l) =>
      [
        l.index,
        l.excelRows,
        l.to,
        l.recipientName,
        l.subject,
        l.status,
        l.error || "",
        l.timestamp,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    ),
  ];
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `campaign-send-log-${Date.now()}.csv`;
  a.click();
});

// ============================================================================
// TAB 2: TEMPLATE & HIGHLIGHT EDITOR
// ============================================================================
function loadEditorCampaignUI() {
  if (!appConfig) return;
  const campId = document.getElementById("editorCampaignSelect").value;
  const camp = appConfig.campaigns[campId];
  if (!camp) return;

  document.getElementById("editorAccountSelect").value = camp.accountId;
  document.getElementById("editorSubjectInput").value =
    camp.subjectTemplate || "";
  document.getElementById("editorVisualBox").innerHTML = camp.bodyHtml || "";
  document.getElementById("editorSourceBox").value = camp.bodyHtml || "";

  const singleRowWrap = document.getElementById("firstNameToggleWrap");
  singleRowWrap.style.display = camp.mode === "single_row" ? "block" : "none";
  document.getElementById("editorUseFirstNameOnly").checked = Boolean(
    camp.useFirstNameOnly,
  );
}

document
  .getElementById("editorCampaignSelect")
  .addEventListener("change", loadEditorCampaignUI);

// Rich Text Commands
document.querySelectorAll(".rte-toolbar [data-cmd]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("editorVisualBox").focus();
    document.execCommand(btn.dataset.cmd, false, null);
    syncVisualToSource();
  });
});

document
  .getElementById("rteHighlightYellowBtn")
  .addEventListener("click", () => {
    const color =
      document.getElementById("rteHighlightColorPicker").value || "#fff2a8";
    document.getElementById("editorVisualBox").focus();
    document.execCommand("hiliteColor", false, color);
    syncVisualToSource();
  });

document
  .getElementById("rteHighlightColorPicker")
  .addEventListener("input", (e) => {
    document.getElementById("editorVisualBox").focus();
    document.execCommand("hiliteColor", false, e.target.value);
    syncVisualToSource();
  });

document
  .getElementById("rteClearHighlightBtn")
  .addEventListener("click", () => {
    document.getElementById("editorVisualBox").focus();
    document.execCommand("hiliteColor", false, "transparent");
    syncVisualToSource();
  });

document.getElementById("rteInsertLinkBtn").addEventListener("click", () => {
  const url = prompt(
    "Enter hyperlink URL (e.g. https://parentvault.sportsupmarketing.com/):",
    "https://",
  );
  if (url) {
    document.getElementById("editorVisualBox").focus();
    document.execCommand("createLink", false, url);
    syncVisualToSource();
  }
});

document.querySelectorAll(".chip-btn").forEach((chip) => {
  chip.addEventListener("click", () => {
    const token = chip.dataset.insert;
    if (isSourceView) {
      const ta = document.getElementById("editorSourceBox");
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.slice(0, start) + token + ta.value.slice(end);
    } else {
      const box = document.getElementById("editorVisualBox");
      box.focus();
      document.execCommand("insertText", false, token);
      syncVisualToSource();
    }
  });
});

function syncVisualToSource() {
  document.getElementById("editorSourceBox").value =
    document.getElementById("editorVisualBox").innerHTML;
}

document
  .getElementById("editorVisualBox")
  .addEventListener("input", syncVisualToSource);
document.getElementById("editorSourceBox").addEventListener("input", () => {
  document.getElementById("editorVisualBox").innerHTML =
    document.getElementById("editorSourceBox").value;
});

document.getElementById("toggleHtmlSourceBtn").addEventListener("click", () => {
  isSourceView = !isSourceView;
  document
    .getElementById("editorVisualBox")
    .classList.toggle("hidden", isSourceView);
  document
    .getElementById("editorSourceBox")
    .classList.toggle("hidden", !isSourceView);
  document.getElementById("toggleHtmlSourceBtn").textContent = isSourceView
    ? "Switch to Visual Rich-Text Editor"
    : "View / Edit Raw HTML & Tags";
});

document
  .getElementById("saveTemplateBtn")
  .addEventListener("click", async () => {
    if (!appConfig) return;
    const campId = document.getElementById("editorCampaignSelect").value;
    const camp = appConfig.campaigns[campId];

    camp.accountId = document.getElementById("editorAccountSelect").value;
    camp.subjectTemplate = document.getElementById("editorSubjectInput").value;
    camp.useFirstNameOnly = document.getElementById(
      "editorUseFirstNameOnly",
    ).checked;
    camp.bodyHtml = isSourceView
      ? document.getElementById("editorSourceBox").value
      : document.getElementById("editorVisualBox").innerHTML;

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(appConfig),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      appConfig = data.config;
      updateRunnerCampaignUI();
      showToast(`Saved "${camp.name}" template!`);
    } catch (err) {
      showToast("Failed to save template: " + err.message, true);
    }
  });

document
  .getElementById("resetTemplatesBtn")
  .addEventListener("click", async () => {
    if (
      !confirm(
        "Reset all 4 campaign templates to their default wording? (Your saved Gmail accounts & App Passwords will be kept)",
      )
    ) {
      return;
    }
    try {
      const res = await fetch("/api/config/reset-templates", {
        method: "POST",
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      appConfig = data.config;
      loadEditorCampaignUI();
      updateRunnerCampaignUI();
      showToast("Templates reset to defaults.");
    } catch (err) {
      showToast(err.message, true);
    }
  });

// ============================================================================
// TAB 3: GMAIL ACCOUNTS & SIGNATURES (3 Accounts for 4 Campaigns)
// ============================================================================
function buildTwoColSignatureHtml(acc, logoDataUrl, logoWidth) {
  const widthPx = parseInt(logoWidth, 10) || 165;
  const hasLogo = Boolean(logoDataUrl);
  const imgDisplay = hasLogo ? "block" : "none";
  const nameLine = escapeText(acc.senderName || "Sales Representative");
  const emailLine = escapeText(acc.email || "email@example.com");

  return `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <div style="margin-bottom: 6px;">--</div>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="${logoDataUrl || ""}" alt="Logo" width="${widthPx}" style="display: ${imgDisplay}; width: ${widthPx}px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 18px;">${nameLine}</div>
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 6px;">Sales Representative</div>
        <div style="font-size: 14px;"><a href="mailto:${emailLine}" style="color: #1a56db; text-decoration: underline; font-weight: 700;">${emailLine}</a></div>
      </td>
    </tr>
  </table>
</div>`;
}

function updateSignatureLogoInEditor(sigEditorEl, dataUrl, widthPx) {
  const w = parseInt(widthPx, 10) || 165;
  let img =
    sigEditorEl.querySelector("img.sig-logo-img") ||
    sigEditorEl.querySelector("img");
  if (img) {
    if (dataUrl) {
      img.src = dataUrl;
      img.width = w;
      img.style.width = `${w}px`;
      img.style.display = "block";
    } else {
      img.src = "";
      img.style.display = "none";
    }
  } else if (dataUrl) {
    // Wrap existing signature text into the 2-column logo + vertical line layout
    const existingInner = sigEditorEl.innerHTML
      .replace(/<div>--<\/div>/i, "")
      .trim();
    sigEditorEl.innerHTML = `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <div style="margin-bottom: 6px;">--</div>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="${dataUrl}" alt="Logo" width="${w}" style="display: block; width: ${w}px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        ${existingInner}
      </td>
    </tr>
  </table>
</div>`;
  }
}

function renderAccountsTab() {
  if (!appConfig) return;
  const container = document.getElementById("accountsContainer");
  container.innerHTML = "";

  Object.values(appConfig.accounts).forEach((acc) => {
    const card = document.createElement("div");
    card.className = "account-card";
    card.dataset.accId = acc.id;
    const currentWidth = acc.logoWidth || 165;

    const publicUrlVal =
      acc.logoDataUrl && /^https?:\/\//i.test(acc.logoDataUrl)
        ? acc.logoDataUrl
        : "";

    card.innerHTML = `
      <h3>${escapeText(acc.label)}</h3>
      <div class="form-group">
        <label>Sender Display Name</label>
        <input type="text" class="acc-name" value="${escapeText(acc.senderName || "")}" placeholder="e.g. Oliver Brown" />
      </div>
      <div class="form-group">
        <label>Sender Email Address (Gmail / Google Workspace)</label>
        <input type="email" class="acc-email" value="${escapeText(acc.email || "")}" placeholder="e.g. oliver@blue-collar-marketing.com" />
      </div>
      <div class="form-group">
        <label>Gmail App Password (16 characters)</label>
        <input type="password" class="acc-pass" value="${escapeText(acc.appPassword || "")}" placeholder="xxxx xxxx xxxx xxxx" />
      </div>

      <div class="sig-image-controls">
        <div class="form-group" style="margin-bottom: 8px;">
          <label style="font-size:12px;">Public Logo Image URL (https:// — Recommended so Gmail Drafts &amp; SMTP never break)</label>
          <input type="text" class="sig-logo-url" value="${escapeText(publicUrlVal)}" placeholder="https://iili.io/..." />
        </div>
        <div class="sig-image-row">
          <label class="btn btn-outline btn-sm" style="cursor:pointer; margin:0;">
            🖼️ Or Upload File
            <input type="file" class="sig-logo-file" accept="image/*" style="display:none;" />
          </label>
          <label class="inline-label" style="font-size:12px;">
            Logo Size (px):
            <input type="number" class="sig-logo-width small-num" min="50" max="400" value="${currentWidth}" />
          </label>
          <button type="button" class="btn btn-outline btn-sm reset-sig-layout-btn" title="Rebuild 2-column Logo + Divider + Text layout">
            Reset 2-Column Layout
          </button>
          <button type="button" class="btn btn-outline btn-sm remove-sig-logo-btn" title="Remove logo image">
            Remove Logo
          </button>
        </div>
      </div>

      <div class="form-group" style="margin-top: 10px;">
        <label>Live Signature Editor (Click text to edit directly)</label>
        <div class="sig-editor" contenteditable="true">${acc.signatureHtml || ""}</div>
      </div>
      <div class="actions-row" style="display:flex; justify-content:space-between; align-items:center;">
        <button type="button" class="btn btn-outline btn-sm test-smtp-btn">Test Gmail SMTP Login</button>
        <span class="smtp-test-status" style="font-size:12px;"></span>
      </div>
    `;

    const sigEditor = card.querySelector(".sig-editor");
    const urlInput = card.querySelector(".sig-logo-url");
    const fileInput = card.querySelector(".sig-logo-file");
    const widthInput = card.querySelector(".sig-logo-width");

    // Ensure saved logoDataUrl is reflected in the editor
    if (acc.logoDataUrl) {
      updateSignatureLogoInEditor(sigEditor, acc.logoDataUrl, currentWidth);
    }

    urlInput.addEventListener("input", () => {
      const val = urlInput.value.trim();
      acc.logoDataUrl = val;
      updateSignatureLogoInEditor(sigEditor, val, widthInput.value);
    });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        acc.logoDataUrl = dataUrl;
        urlInput.value = "";
        updateSignatureLogoInEditor(sigEditor, dataUrl, widthInput.value);
        showToast(
          `Loaded signature image for ${acc.label}. Click "Save All Accounts & Signatures" to keep it.`,
        );
      };
      reader.readAsDataURL(file);
    });

    widthInput.addEventListener("input", () => {
      const w = parseInt(widthInput.value, 10) || 165;
      acc.logoWidth = w;
      const img =
        sigEditor.querySelector("img.sig-logo-img") ||
        sigEditor.querySelector("img");
      if (img && img.getAttribute("src")) {
        img.width = w;
        img.style.width = `${w}px`;
      }
    });

    card
      .querySelector(".reset-sig-layout-btn")
      .addEventListener("click", () => {
        acc.senderName = card.querySelector(".acc-name").value.trim();
        acc.email = card.querySelector(".acc-email").value.trim();
        sigEditor.innerHTML = buildTwoColSignatureHtml(
          acc,
          acc.logoDataUrl || "",
          widthInput.value,
        );
        showToast("Rebuilt 2-column signature layout (Logo | Divider | Info).");
      });

    card.querySelector(".remove-sig-logo-btn").addEventListener("click", () => {
      acc.logoDataUrl = "";
      urlInput.value = "";
      updateSignatureLogoInEditor(sigEditor, "", widthInput.value);
      fileInput.value = "";
      showToast("Removed logo image from signature.");
    });

    card.querySelector(".test-smtp-btn").addEventListener("click", async () => {
      const email = card.querySelector(".acc-email").value.trim();
      const appPassword = card.querySelector(".acc-pass").value.trim();
      const statusEl = card.querySelector(".smtp-test-status");
      statusEl.style.color = "#475569";
      statusEl.textContent = "Testing SMTP...";

      try {
        const res = await fetch("/api/verify-smtp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, appPassword }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error);
        statusEl.style.color = "#16a34a";
        statusEl.textContent = "✓ Verified!";
        showToast(data.message);
      } catch (err) {
        statusEl.style.color = "#dc2626";
        statusEl.textContent = "✗ Auth failed";
        showToast(err.message, true);
      }
    });

    container.appendChild(card);
  });
}

document
  .getElementById("saveAccountsBtn")
  .addEventListener("click", async () => {
    if (!appConfig) return;
    document.querySelectorAll(".account-card").forEach((card) => {
      const id = card.dataset.accId;
      if (appConfig.accounts[id]) {
        appConfig.accounts[id].senderName = card
          .querySelector(".acc-name")
          .value.trim();
        appConfig.accounts[id].email = card
          .querySelector(".acc-email")
          .value.trim();
        appConfig.accounts[id].appPassword = card
          .querySelector(".acc-pass")
          .value.trim();
        const typedUrl = card.querySelector(".sig-logo-url").value.trim();
        if (typedUrl) {
          appConfig.accounts[id].logoDataUrl = typedUrl;
        }
        appConfig.accounts[id].logoWidth =
          parseInt(card.querySelector(".sig-logo-width").value, 10) || 165;
        appConfig.accounts[id].signatureHtml =
          card.querySelector(".sig-editor").innerHTML;
      }
    });

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(appConfig),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      appConfig = data.config;
      updateRunnerCampaignUI();
      showToast("Saved all 3 Gmail accounts & image signatures!");
    } catch (err) {
      showToast("Failed to save accounts: " + err.message, true);
    }
  });

// Initialize on page load
fetchConfig();
