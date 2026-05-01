const CATEGORY_ORDER = ["sangat rendah", "rendah", "sedang", "tinggi", "sangat tinggi"];
const CATEGORY_COLORS = {
  "sangat rendah": "#9f1239",
  rendah: "#ea580c",
  sedang: "#eab308",
  tinggi: "#14b8a6",
  "sangat tinggi": "#2563eb",
};

const IKD_QUARTILE_ORDER = ["Q1", "Q2", "Q3", "Q4"];
const IKD_QUARTILE_COLORS = {
  Q1: "#0f766e",
  Q2: "#14b8a6",
  Q3: "#f59e0b",
  Q4: "#b91c1c",
};

const TABLE_SPECS = {
  ringkasan_pengolahan: {
    label: "Ringkasan pengolahan",
    description: "Ringkasan proses olah data, termasuk jumlah rumah tangga valid dan catatan imputasi jika tersedia.",
  },
  sebaran_warga_iid_rt: {
    label: "Sebaran warga menurut IID-RT",
    description: "Distribusi jumlah dan persentase warga menurut kategori IID-RT.",
  },
  indeks_desa: {
    label: "Indeks desa",
    description: "Ringkasan skor indikator, dimensi, IID desa, IKD desa, dan ketimpangan per desa/kelurahan.",
  },
  sebaran_iid_rt_desa: {
    label: "Sebaran IID-RT per desa",
    description: "Distribusi kategori IID-RT pada setiap desa atau kelurahan.",
  },
  ringkasan_ketimpangan: {
    label: "Ringkasan ketimpangan",
    description: "Ringkasan Gini keseluruhan dan per desa, termasuk rumah tangga kontributor utama.",
  },
  penjelasan_variabel: {
    label: "Penjelasan variabel",
    description: "Kamus variabel, sumber nilai, aturan skoring, dan keterangan setiap indikator maupun dimensi.",
  },
  analisis_determinasi_dimensi: {
    label: "Determinasi dimensi",
    description: "Koefisien determinasi tiap dimensi terhadap IID desa.",
  },
  analisis_determinasi_variabel: {
    label: "Determinasi variabel",
    description: "Koefisien determinasi tiap indikator terhadap dimensinya dan IID desa.",
  },
  analisis_sensitivitas_oat: {
    label: "Sensitivitas OAT",
    description: "Simulasi kenaikan satu poin pada dimensi untuk melihat perubahan relatif IID dan IKD.",
  },
  analisis_shapley_variabel: {
    label: "Kontribusi Shapley variabel",
    description: "Kontribusi Shapley indikator dalam menjelaskan IID desa.",
  },
};

const PLOT_CONFIG = {
  displayModeBar: false,
  responsive: true,
};

function formatNumber(value, digits = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value));
}

function formatPercent(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${formatNumber(Number(value), digits)}%`;
}

function formatPercentFromRatio(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${formatNumber(Number(value) * 100, digits)}%`;
}

function formatDateLabel(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

function renderHtml(id, html) {
  const node = document.getElementById(id);
  if (node) node.innerHTML = html;
}

function createOptionList(selectEl, options, selectedValue) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  options.forEach((option) => {
    const optionEl = document.createElement("option");
    optionEl.value = option.value;
    optionEl.textContent = option.label;
    if (option.value === selectedValue) optionEl.selected = true;
    selectEl.appendChild(optionEl);
  });
}

function renderTable(containerId, rows, columns, formatters = {}, maxRows = null) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!rows || !rows.length) {
    container.innerHTML = `<div class="empty-state">Data belum tersedia.</div>`;
    return;
  }

  const visibleRows = maxRows ? rows.slice(0, maxRows) : rows;
  const headerHtml = columns.map((column) => `<th>${column.label}</th>`).join("");
  const bodyHtml = visibleRows
    .map((row) => {
      const cells = columns
        .map((column) => {
          const formatter = formatters[column.key];
          const rawValue = row[column.key];
          const displayValue = formatter ? formatter(rawValue, row) : rawValue ?? "-";
          return `<td>${displayValue ?? "-"}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  container.innerHTML = `
    <table class="data-table">
      <thead><tr>${headerHtml}</tr></thead>
      <tbody>${bodyHtml}</tbody>
    </table>
  `;
}

function plotChart(id, data, layout) {
  const node = document.getElementById(id);
  if (!node) return;
  Plotly.newPlot(node, data, layout, PLOT_CONFIG);
}

function buildMetricTile(card) {
  return `
    <article class="metric-tile">
      <div class="metric-label">${card.label}</div>
      <span class="metric-value">${card.value}</span>
      <span class="metric-caption">${card.caption}</span>
    </article>
  `;
}

function bindSectionNavigation() {
  const buttons = Array.from(document.querySelectorAll("[data-section]"));
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const sectionId = button.dataset.section;
      const section = document.getElementById(sectionId);
      if (!section) return;

      buttons.forEach((item) => item.classList.remove("is-active"));
      document
        .querySelectorAll(`[data-section="${sectionId}"]`)
        .forEach((item) => item.classList.add("is-active"));
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderSidebar(meta, downloads) {
  const summary = meta.summary || {};
  renderHtml(
    "sidebar-source-meta",
    `
      <h2>Sumber data</h2>
      <div class="sidebar-meta">
        <div><strong>Mode</strong><br />Publikasi statis Vercel</div>
        <div><strong>Folder hasil</strong><br />${meta.source_folder || "-"}</div>
        <div><strong>Dibuat</strong><br />${formatDateLabel(meta.generated_at_utc)}</div>
        <div><strong>Jumlah desa</strong><br />${formatNumber(summary.jumlah_desa)}</div>
        <div><strong>RT valid</strong><br />${formatNumber(summary.jumlah_rt_valid)}</div>
      </div>
    `
  );

  const items = [
    {
      label: "Excel analisis lanjutan",
      href: downloads.excel_analisis_lanjutan,
      note: "Empat sheet analisis lanjutan.",
    },
    {
      label: "CSV Shapley",
      href: downloads.analisis_shapley_variabel,
      note: "Kontribusi indikator ke IID desa.",
    },
  ];
  renderHtml(
    "sidebar-downloads",
    items
      .map(
        (item) => `
          <a href="./${item.href}" download>
            <strong>${item.label}</strong>
            <span>${item.note}</span>
          </a>
        `
      )
      .join("")
  );
}

function renderHero(meta, downloads) {
  setText("hero-title", meta.title || "Dashboard Inklusi Digital Desa");
  setText("hero-subtitle", meta.subtitle || "");
  const summary = meta.summary || {};
  const dominantLabel = summary.kategori_warga_dominan
    ? `${summary.kategori_warga_dominan.kategori} (${formatPercentFromRatio(summary.kategori_warga_dominan.persentase_warga)})`
    : "-";

  renderHtml(
    "hero-meta",
    `
      <span>Sumber: ${meta.source_folder || "-"}</span>
      <span>Dibuat: ${formatDateLabel(meta.generated_at_utc)}</span>
      <span>Kategori warga dominan: ${dominantLabel}</span>
    `
  );

  renderHtml(
    "hero-workbook-note",
    `Workbook analisis lanjutan tersedia di <a href="./${downloads.excel_analisis_lanjutan}" download>analisis_lanjutan_iid_desa.xlsx</a>.`
  );
}

function renderSummaryCards(meta) {
  const summary = meta.summary || {};
  const cards = [
    {
      label: "RT valid",
      value: formatNumber(summary.jumlah_rt_valid),
      caption: "Rumah tangga yang masuk ke perhitungan indeks.",
    },
    {
      label: "Jumlah desa",
      value: formatNumber(summary.jumlah_desa),
      caption: "Total desa atau kelurahan pada hasil publikasi.",
    },
    {
      label: "Jumlah KK",
      value: formatNumber(summary.jumlah_kk),
      caption: "Akumulasi rumah tangga pada seluruh desa.",
    },
    {
      label: "Rata-rata IID desa",
      value: formatNumber(summary.rata_rata_iid_desa, 3),
      caption: "Semakin tinggi, semakin baik capaian inklusi digital desa.",
    },
    {
      label: "Rata-rata IKD desa",
      value: formatNumber(summary.rata_rata_ikd_desa, 3),
      caption: "Komplemen dari IID, sehingga turun saat IID naik.",
    },
  ];
  renderHtml("summary-cards", cards.map(buildMetricTile).join(""));
}

function renderPersonDistributionChart(rows) {
  const ordered = CATEGORY_ORDER.map((category) => rows.find((row) => row.kategori_iid_rt === category)).filter(Boolean);
  plotChart(
    "chart-person-distribution",
    [
      {
        type: "pie",
        labels: ordered.map((row) => row.kategori_iid_rt),
        values: ordered.map((row) => Number(row.jumlah_warga || 0)),
        hole: 0.45,
        marker: { colors: ordered.map((row) => CATEGORY_COLORS[row.kategori_iid_rt] || "#64748b") },
        texttemplate: "%{label}<br>%{percent}",
      },
    ],
    {
      margin: { l: 10, r: 10, t: 18, b: 10 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderProcessingSummaryTable(rows) {
  const compactRows = rows.filter((row) => row.metrik && row.nilai !== null && row.nilai !== undefined);
  renderTable(
    "table-processing-summary",
    compactRows,
    [
      { key: "metrik", label: "Metrik" },
      { key: "nilai", label: "Nilai" },
    ],
    {
      nilai: (value) => {
        const numeric = Number(value);
        return Number.isFinite(numeric) ? formatNumber(numeric, Number.isInteger(numeric) ? 0 : 3) : value;
      },
    },
    24
  );
}

function renderHouseholdSection(bundle) {
  const summary = bundle.meta.summary || {};
  const overallRow = (bundle.ringkasan_ketimpangan || []).find((row) => row.cakupan_analisis === "keseluruhan") || {};
  const dominantLabel = summary.kategori_warga_dominan
    ? `${summary.kategori_warga_dominan.kategori} (${formatPercentFromRatio(summary.kategori_warga_dominan.persentase_warga)})`
    : "-";
  const cards = [
    {
      label: "Jumlah warga",
      value: formatNumber(summary.jumlah_warga),
      caption: "Total individu pada sumber data terolah.",
    },
    {
      label: "Kategori warga dominan",
      value: dominantLabel,
      caption: "Kategori IID-RT dengan porsi warga terbesar.",
    },
    {
      label: "Gini keseluruhan",
      value: formatNumber(overallRow.gini_iid_rumah_tangga, 3),
      caption: "Ringkasan ketimpangan pada seluruh cakupan data.",
    },
    {
      label: "Kontributor utama",
      value: overallRow.family_id_kontributor_utama || "-",
      caption: "Rumah tangga dengan porsi kontribusi ketimpangan tertinggi.",
    },
  ];
  renderHtml("household-metrics", cards.map(buildMetricTile).join(""));

  renderTable(
    "table-person-distribution",
    bundle.sebaran_warga_iid_rt || [],
    [
      { key: "kategori_iid_rt", label: "Kategori" },
      { key: "rentang_iid_rt", label: "Rentang IID-RT" },
      { key: "jumlah_warga", label: "Jumlah warga" },
      { key: "persentase_warga", label: "% warga" },
    ],
    {
      jumlah_warga: (value) => formatNumber(value),
      persentase_warga: (value) => formatPercentFromRatio(value, 2),
    }
  );

  const overallRows = overallRow && Object.keys(overallRow).length ? [overallRow] : [];
  renderTable(
    "table-overall-inequality",
    overallRows,
    [
      { key: "cakupan_analisis", label: "Cakupan" },
      { key: "jumlah_kk", label: "Jumlah KK" },
      { key: "gini_iid_rumah_tangga", label: "Gini" },
      { key: "interpretasi_gini", label: "Kategori relatif" },
      { key: "family_id_kontributor_utama", label: "Kontributor utama" },
      { key: "porsi_kontributor_utama", label: "Porsi kontribusi" },
    ],
    {
      jumlah_kk: (value) => formatNumber(value),
      gini_iid_rumah_tangga: (value) => formatNumber(value, 3),
      porsi_kontributor_utama: (value) => formatPercentFromRatio(value, 2),
    }
  );
}

function renderTopBottomCharts(topRows, bottomRows) {
  plotChart(
    "chart-top-desa",
    [
      {
        type: "bar",
        orientation: "h",
        y: topRows.map((row) => row.deskel),
        x: topRows.map((row) => Number(row.iid_desa || 0)),
        marker: { color: "#0f766e" },
        text: topRows.map((row) => formatNumber(row.iid_desa, 3)),
        textposition: "outside",
        cliponaxis: false,
      },
    ],
    {
      margin: { l: 135, r: 30, t: 16, b: 30 },
      xaxis: { title: "IID desa", range: [0, 1] },
      yaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );

  plotChart(
    "chart-bottom-desa",
    [
      {
        type: "bar",
        orientation: "h",
        y: bottomRows.map((row) => row.deskel),
        x: bottomRows.map((row) => Number(row.iid_desa || 0)),
        marker: { color: "#b91c1c" },
        text: bottomRows.map((row) => formatNumber(row.iid_desa, 3)),
        textposition: "outside",
        cliponaxis: false,
      },
    ],
    {
      margin: { l: 135, r: 30, t: 16, b: 30 },
      xaxis: { title: "IID desa", range: [0, 1] },
      yaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderDimensionProfileChart(rows) {
  plotChart(
    "chart-dimension-profile",
    [
      {
        type: "bar",
        x: rows.map((row) => row.dimensi),
        y: rows.map((row) => Number(row.skor || 0)),
        marker: {
          color: rows.map((row) => Number(row.skor || 0)),
          colorscale: [
            [0, "#d8f3eb"],
            [0.6, "#0f766e"],
            [1, "#163249"],
          ],
        },
        text: rows.map((row) => formatNumber(row.skor, 3)),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 30, r: 20, t: 16, b: 80 },
      yaxis: { title: "Skor rata-rata", range: [0, 1] },
      xaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderIkdQuartileChart(rows) {
  const counts = IKD_QUARTILE_ORDER.map((quartile) => rows.filter((row) => row.ikd_kuartil === quartile).length);
  plotChart(
    "chart-ikd-quartile",
    [
      {
        type: "bar",
        x: IKD_QUARTILE_ORDER,
        y: counts,
        marker: { color: IKD_QUARTILE_ORDER.map((quartile) => IKD_QUARTILE_COLORS[quartile]) },
        text: counts.map((count) => String(count)),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 30, r: 20, t: 16, b: 30 },
      yaxis: { title: "Jumlah desa" },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderDesaDistributionChart(rows, topCount) {
  const totals = new Map();
  rows.forEach((row) => {
    totals.set(row.deskel, Number(row.total_kk_desa || 0));
  });
  const topDesa = Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topCount)
    .map(([name]) => name);

  const filtered = rows.filter((row) => topDesa.includes(row.deskel));
  const traces = CATEGORY_ORDER.map((category) => {
    const values = topDesa.map((desaName) => {
      const found = filtered.find((row) => row.deskel === desaName && row.kategori_iid_rt === category);
      return found ? Number(found.persentase_kk || 0) * 100 : 0;
    });
    return {
      type: "bar",
      name: category,
      x: topDesa,
      y: values,
      marker: { color: CATEGORY_COLORS[category] || "#64748b" },
    };
  });

  plotChart("chart-desa-distribution", traces, {
    barmode: "stack",
    margin: { l: 45, r: 20, t: 16, b: 115 },
    yaxis: { title: "Persentase rumah tangga", ticksuffix: "%" },
    xaxis: { automargin: true },
    legend: { orientation: "h", y: -0.24 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
  });
}

function setupDesaDistributionControl(rows) {
  const select = document.getElementById("top-desa-count");
  const rerender = () => renderDesaDistributionChart(rows, Number(select.value || 10));
  select.addEventListener("change", rerender);
  rerender();
}

function setupDesaTable(rows) {
  const searchInput = document.getElementById("desa-search");
  const render = () => {
    const keyword = (searchInput.value || "").trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (!keyword) return true;
      return [row.kode_deskel, row.deskel].filter(Boolean).join(" ").toLowerCase().includes(keyword);
    });
    renderTable(
      "table-desa-index",
      filtered,
      [
        { key: "kode_deskel", label: "Kode" },
        { key: "deskel", label: "Desa" },
        { key: "jumlah_kk", label: "Jumlah KK" },
        { key: "iid_desa", label: "IID desa" },
        { key: "ikd_desa", label: "IKD desa" },
        { key: "dimensi_A", label: "Akses perangkat" },
        { key: "dimensi_B", label: "Konektivitas" },
        { key: "dimensi_C", label: "Kapasitas" },
        { key: "dimensi_D", label: "Penggunaan" },
        { key: "dimensi_E", label: "Lingkungan sosial" },
      ],
      {
        jumlah_kk: (value) => formatNumber(value),
        iid_desa: (value) => formatNumber(value, 3),
        ikd_desa: (value) => formatNumber(value, 3),
        dimensi_A: (value) => formatNumber(value, 3),
        dimensi_B: (value) => formatNumber(value, 3),
        dimensi_C: (value) => formatNumber(value, 3),
        dimensi_D: (value) => formatNumber(value, 3),
        dimensi_E: (value) => formatNumber(value, 3),
      },
      80
    );
  };
  searchInput.addEventListener("input", render);
  render();
}

function renderDimensionDeterminantChart(rows) {
  plotChart(
    "chart-dimension-determinant",
    [
      {
        type: "bar",
        x: rows.map((row) => row.Dimensi),
        y: rows.map((row) => Number(row["R2 IID Desa"] || 0)),
        marker: { color: "#0f766e" },
        text: rows.map((row) => formatNumber(row["R2 IID Desa"], 3)),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 40, r: 20, t: 16, b: 85 },
      yaxis: { title: "Nilai R2", range: [0, 1] },
      xaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderVariableDeterminantChart(rows, selectedDimension, metric) {
  const filtered = selectedDimension === "Semua dimensi" ? rows : rows.filter((row) => row.Dimensi === selectedDimension);
  const sorted = [...filtered].sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));
  plotChart(
    "chart-variable-determinant",
    [
      {
        type: "bar",
        x: sorted.map((row) => row.Variabel),
        y: sorted.map((row) => Number(row[metric] || 0)),
        marker: { color: "#163249" },
        text: sorted.map((row) => formatNumber(row[metric], 3)),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 40, r: 20, t: 16, b: 130 },
      yaxis: { title: metric, range: [0, 1] },
      xaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderOatChart(rows) {
  const dimensions = rows.map((row) => row.Dimensi);
  plotChart(
    "chart-oat",
    [
      {
        type: "bar",
        name: "Kenaikan IID (%)",
        x: dimensions,
        y: rows.map((row) => Number(row["Rata-rata Kenaikan IID (%)"] || 0)),
        marker: { color: "#0f766e" },
        text: rows.map((row) => formatPercent(row["Rata-rata Kenaikan IID (%)"], 2)),
        textposition: "outside",
      },
      {
        type: "bar",
        name: "Penurunan IKD (%)",
        x: dimensions,
        y: rows.map((row) => Number(row["Rata-rata Penurunan IKD (%)"] || 0)),
        marker: { color: "#b91c1c" },
        text: rows.map((row) => formatPercent(row["Rata-rata Penurunan IKD (%)"], 2)),
        textposition: "outside",
      },
    ],
    {
      barmode: "group",
      margin: { l: 40, r: 20, t: 16, b: 90 },
      yaxis: { title: "Perubahan rata-rata (%)" },
      xaxis: { automargin: true },
      legend: { orientation: "h", y: -0.24 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderShapleyChart(rows, selectedDimension, metric) {
  const filtered = selectedDimension === "Semua dimensi" ? rows : rows.filter((row) => row.Dimensi === selectedDimension);
  const sorted = [...filtered].sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));
  const ratioMetric = metric === "Proporsi Shapley IID";
  plotChart(
    "chart-shapley",
    [
      {
        type: "bar",
        x: sorted.map((row) => row.Variabel),
        y: sorted.map((row) => Number(row[metric] || 0)),
        marker: { color: "#d97706" },
        text: sorted.map((row) => (ratioMetric ? formatPercentFromRatio(row[metric], 2) : formatNumber(row[metric], 3))),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 40, r: 20, t: 16, b: 130 },
      yaxis: { title: metric },
      xaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderDownloadCards(downloads, containerId) {
  const items = [
    {
      label: "Excel analisis lanjutan",
      href: downloads.excel_analisis_lanjutan,
      note: "Empat sheet analisis lanjutan dalam satu file Excel.",
    },
    {
      label: "Determinasi dimensi",
      href: downloads.analisis_determinasi_dimensi,
      note: "CSV koefisien determinasi tiap dimensi ke IID desa.",
    },
    {
      label: "Determinasi variabel",
      href: downloads.analisis_determinasi_variabel,
      note: "CSV koefisien determinasi indikator ke dimensi dan IID desa.",
    },
    {
      label: "Sensitivitas OAT",
      href: downloads.analisis_sensitivitas_oat,
      note: "CSV perubahan relatif IID dan IKD setelah skenario +1 poin.",
    },
    {
      label: "Shapley variabel",
      href: downloads.analisis_shapley_variabel,
      note: "CSV kontribusi Shapley indikator terhadap IID desa.",
    },
  ];

  renderHtml(
    containerId,
    items
      .map(
        (item) => `
          <a class="download-card" href="./${item.href}" download>
            <strong>${item.label}</strong>
            <span>${item.note}</span>
          </a>
        `
      )
      .join("")
  );
}

function setupAdvancedAnalysis(bundle) {
  const dimensionRows = bundle.analisis_lanjutan.determinasi_dimensi || [];
  const variableRows = bundle.analisis_lanjutan.determinasi_variabel || [];
  const oatRows = bundle.analisis_lanjutan.sensitivitas_oat || [];
  const shapleyRows = bundle.analisis_lanjutan.shapley || [];

  const variableDimensionFilter = document.getElementById("variable-dimension-filter");
  const variableMetricFilter = document.getElementById("variable-metric-filter");
  const shapleyDimensionFilter = document.getElementById("shapley-dimension-filter");
  const shapleyMetricFilter = document.getElementById("shapley-metric-filter");

  const dimensionOptions = ["Semua dimensi", ...new Set(variableRows.map((row) => row.Dimensi).filter(Boolean))];
  createOptionList(
    variableDimensionFilter,
    dimensionOptions.map((value) => ({ value, label: value })),
    "Semua dimensi"
  );
  createOptionList(
    variableMetricFilter,
    [
      { value: "R2 Dimensi", label: "R2 Dimensi" },
      { value: "R2 IID Desa", label: "R2 IID Desa" },
    ],
    "R2 IID Desa"
  );
  createOptionList(
    shapleyDimensionFilter,
    ["Semua dimensi", ...new Set(shapleyRows.map((row) => row.Dimensi).filter(Boolean))].map((value) => ({
      value,
      label: value,
    })),
    "Semua dimensi"
  );
  createOptionList(
    shapleyMetricFilter,
    [
      { value: "Shapley R2 IID Desa", label: "Shapley R2 IID Desa" },
      { value: "Proporsi Shapley IID", label: "Proporsi Shapley IID" },
    ],
    "Proporsi Shapley IID"
  );

  const renderDimensiPanel = () => {
    renderDimensionDeterminantChart(dimensionRows);
    renderTable(
      "table-dimension-determinant",
      dimensionRows,
      [
        { key: "Dimensi", label: "Dimensi" },
        { key: "R2 IID Desa", label: "R2 IID Desa" },
      ],
      {
        "R2 IID Desa": (value) => formatNumber(value, 3),
      }
    );
  };

  const renderVariabelPanel = () => {
    const selectedDimension = variableDimensionFilter.value;
    const metric = variableMetricFilter.value;
    const filtered = selectedDimension === "Semua dimensi" ? variableRows : variableRows.filter((row) => row.Dimensi === selectedDimension);
    renderVariableDeterminantChart(variableRows, selectedDimension, metric);
    renderTable(
      "table-variable-determinant",
      filtered,
      [
        { key: "Dimensi", label: "Dimensi" },
        { key: "Variabel", label: "Variabel" },
        { key: "R2 Dimensi", label: "R2 Dimensi" },
        { key: "R2 IID Desa", label: "R2 IID Desa" },
      ],
      {
        "R2 Dimensi": (value) => formatNumber(value, 3),
        "R2 IID Desa": (value) => formatNumber(value, 3),
      },
      40
    );
  };

  const renderOatPanel = () => {
    renderOatChart(oatRows);
    renderTable(
      "table-oat",
      oatRows,
      [
        { key: "Dimensi", label: "Dimensi" },
        { key: "Rata-rata Kenaikan IID (%)", label: "Kenaikan IID (%)" },
        { key: "Rata-rata Penurunan IKD (%)", label: "Penurunan IKD (%)" },
        { key: "Skenario OAT", label: "Skenario" },
      ],
      {
        "Rata-rata Kenaikan IID (%)": (value) => formatPercent(value, 2),
        "Rata-rata Penurunan IKD (%)": (value) => formatPercent(value, 2),
      }
    );
  };

  const renderShapleyPanel = () => {
    const selectedDimension = shapleyDimensionFilter.value;
    const metric = shapleyMetricFilter.value;
    const filtered = selectedDimension === "Semua dimensi" ? shapleyRows : shapleyRows.filter((row) => row.Dimensi === selectedDimension);
    renderShapleyChart(shapleyRows, selectedDimension, metric);
    renderTable(
      "table-shapley",
      filtered,
      [
        { key: "Dimensi", label: "Dimensi" },
        { key: "Variabel", label: "Variabel" },
        { key: "Shapley R2 IID Desa", label: "Shapley R2 IID Desa" },
        { key: "Proporsi Shapley IID", label: "Proporsi Shapley IID" },
      ],
      {
        "Shapley R2 IID Desa": (value) => formatNumber(value, 3),
        "Proporsi Shapley IID": (value) => formatPercentFromRatio(value, 2),
      },
      40
    );
  };

  const panelRenderers = {
    dimensi: renderDimensiPanel,
    variabel: renderVariabelPanel,
    oat: renderOatPanel,
    shapley: renderShapleyPanel,
  };

  variableDimensionFilter.addEventListener("change", renderVariabelPanel);
  variableMetricFilter.addEventListener("change", renderVariabelPanel);
  shapleyDimensionFilter.addEventListener("change", renderShapleyPanel);
  shapleyMetricFilter.addEventListener("change", renderShapleyPanel);

  const tabButtons = Array.from(document.querySelectorAll("[data-analysis-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-analysis-panel]"));
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tabKey = button.dataset.analysisTab;
      tabButtons.forEach((item) => item.classList.remove("is-active"));
      panels.forEach((panel) => panel.classList.remove("is-active"));
      button.classList.add("is-active");
      const activePanel = document.querySelector(`[data-analysis-panel="${tabKey}"]`);
      if (activePanel) activePanel.classList.add("is-active");
      if (panelRenderers[tabKey]) panelRenderers[tabKey]();
    });
  });

  renderDimensiPanel();
}

function setupVariableGlossaryTable(rows) {
  const dimensionSelect = document.getElementById("variable-glossary-dimension");
  const searchInput = document.getElementById("variable-glossary-search");
  const dimensions = ["Semua dimensi", ...new Set(rows.map((row) => row.dimensi).filter(Boolean))];
  createOptionList(
    dimensionSelect,
    dimensions.map((value) => ({ value, label: value })),
    "Semua dimensi"
  );

  const render = () => {
    const selectedDimension = dimensionSelect.value;
    const keyword = (searchInput.value || "").trim().toLowerCase();
    const filtered = rows.filter((row) => {
      const passDimension = selectedDimension === "Semua dimensi" || row.dimensi === selectedDimension;
      const haystack = Object.values(row).filter(Boolean).join(" ").toLowerCase();
      const passKeyword = !keyword || haystack.includes(keyword);
      return passDimension && passKeyword;
    });
    renderTable(
      "table-variable-glossary",
      filtered,
      [
        { key: "nama_variabel", label: "Nama variabel" },
        { key: "label_konsep", label: "Konsep" },
        { key: "dimensi", label: "Dimensi" },
        { key: "sumber_nilai", label: "Sumber nilai" },
        { key: "aturan_skoring", label: "Aturan skoring" },
      ],
      {},
      120
    );
  };

  dimensionSelect.addEventListener("change", render);
  searchInput.addEventListener("input", render);
  render();
}

function buildExplorerDatasets(bundle) {
  return {
    ringkasan_pengolahan: bundle.ringkasan_pengolahan || [],
    sebaran_warga_iid_rt: bundle.sebaran_warga_iid_rt || [],
    indeks_desa: bundle.desa.indeks || [],
    sebaran_iid_rt_desa: bundle.desa.sebaran_iid_rt || [],
    ringkasan_ketimpangan: bundle.ringkasan_ketimpangan || [],
    penjelasan_variabel: bundle.penjelasan_variabel || [],
    analisis_determinasi_dimensi: bundle.analisis_lanjutan.determinasi_dimensi || [],
    analisis_determinasi_variabel: bundle.analisis_lanjutan.determinasi_variabel || [],
    analisis_sensitivitas_oat: bundle.analisis_lanjutan.sensitivitas_oat || [],
    analisis_shapley_variabel: bundle.analisis_lanjutan.shapley || [],
  };
}

function buildOverviewRows(rows) {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  let missingCells = 0;
  rows.forEach((row) => {
    columns.forEach((column) => {
      if (row[column] === null || row[column] === undefined || row[column] === "") missingCells += 1;
    });
  });
  const totalCells = rows.length * columns.length;
  return [
    { metrik: "Jumlah baris", nilai: rows.length },
    { metrik: "Jumlah kolom", nilai: columns.length },
    { metrik: "Sel kosong", nilai: missingCells },
    { metrik: "Persentase sel kosong", nilai: totalCells ? `${formatNumber((missingCells / totalCells) * 100, 2)}%` : "0%" },
  ];
}

function buildColumnProfile(rows) {
  if (!rows.length) return [];
  const columns = Object.keys(rows[0]);
  return columns.map((column) => {
    const values = rows.map((row) => row[column]).filter((value) => value !== null && value !== undefined && value !== "");
    return {
      kolom: column,
      terisi: values.length,
      kosong: rows.length - values.length,
      unik: new Set(values.map((value) => String(value))).size,
      contoh: values.slice(0, 2).map((value) => String(value)).join(" | ") || "-",
    };
  });
}

function setupTableExplorer(bundle) {
  const select = document.getElementById("table-explorer-select");
  const datasetMap = buildExplorerDatasets(bundle);
  const keys = Object.keys(datasetMap);
  createOptionList(
    select,
    keys.map((key) => ({ value: key, label: TABLE_SPECS[key].label })),
    keys[0]
  );

  const render = () => {
    const key = select.value;
    const rows = datasetMap[key] || [];
    const spec = TABLE_SPECS[key];

    renderHtml(
      "table-explorer-description",
      `<strong>${spec.label}</strong><br />${spec.description}`
    );
    renderTable(
      "table-explorer-overview",
      buildOverviewRows(rows),
      [
        { key: "metrik", label: "Metrik" },
        { key: "nilai", label: "Nilai" },
      ]
    );
    renderTable(
      "table-explorer-columns",
      buildColumnProfile(rows),
      [
        { key: "kolom", label: "Kolom" },
        { key: "terisi", label: "Terisi" },
        { key: "kosong", label: "Kosong" },
        { key: "unik", label: "Unik" },
        { key: "contoh", label: "Contoh nilai" },
      ],
      {},
      12
    );
    const previewColumns = rows.length
      ? Object.keys(rows[0]).map((column) => ({ key: column, label: column }))
      : [];
    renderTable("table-explorer-preview", rows, previewColumns, {}, 24);
  };

  select.addEventListener("change", render);
  render();
}

async function bootstrap() {
  bindSectionNavigation();
  const response = await fetch("./data/dashboard-data.json", { cache: "no-store" });
  if (!response.ok) {
    renderHtml("ringkasan", `<div class="empty-state">Gagal memuat data dashboard.</div>`);
    return;
  }

  const bundle = await response.json();
  const meta = bundle.meta || {};
  const desaBundle = bundle.desa || {};
  const downloads = bundle.downloads || {};

  renderSidebar(meta, downloads);
  renderHero(meta, downloads);
  renderSummaryCards(meta);
  renderPersonDistributionChart(bundle.sebaran_warga_iid_rt || []);
  renderProcessingSummaryTable(bundle.ringkasan_pengolahan || []);
  renderHouseholdSection(bundle);

  renderTopBottomCharts(desaBundle.top_iid || [], desaBundle.bottom_iid || []);
  renderDimensionProfileChart(desaBundle.profil_dimensi || []);
  renderIkdQuartileChart(desaBundle.ikd_kuartil || []);
  setupDesaDistributionControl(desaBundle.sebaran_iid_rt || []);
  setupDesaTable(desaBundle.indeks || []);

  renderDownloadCards(downloads, "download-links");
  setupAdvancedAnalysis(bundle);
  setupVariableGlossaryTable(bundle.penjelasan_variabel || []);
  setupTableExplorer(bundle);
}

document.addEventListener("DOMContentLoaded", () => {
  bootstrap().catch((error) => {
    console.error(error);
    renderHtml("ringkasan", `<div class="empty-state">Terjadi kendala saat memuat dashboard statis.</div>`);
  });
});
