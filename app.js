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

function formatPercentFromRatio(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${formatNumber(Number(value) * 100, digits)}%`;
}

function formatPercent(value, digits = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${formatNumber(Number(value), digits)}%`;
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

function plotChart(id, data, layout) {
  const node = document.getElementById(id);
  if (!node) return;
  Plotly.newPlot(node, data, layout, PLOT_CONFIG);
}

function createOptionList(selectEl, options, selectedValue) {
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

function scrollToSection(sectionId) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function bindSectionNav() {
  const buttons = Array.from(document.querySelectorAll(".nav-chip"));
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      scrollToSection(button.dataset.section);
    });
  });
}

function renderHero(meta) {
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
}

function renderSummaryCards(meta) {
  const summary = meta.summary || {};
  const cards = [
    {
      label: "Jumlah desa",
      value: formatNumber(summary.jumlah_desa),
      hint: "Total desa atau kelurahan yang masuk hasil olah.",
    },
    {
      label: "RT valid",
      value: formatNumber(summary.jumlah_rt_valid),
      hint: "Rumah tangga yang lolos perhitungan indeks.",
    },
    {
      label: "Jumlah KK",
      value: formatNumber(summary.jumlah_kk),
      hint: "Akumulasi rumah tangga pada seluruh desa.",
    },
    {
      label: "Jumlah warga",
      value: formatNumber(summary.jumlah_warga),
      hint: "Total individu pada sumber data terolah.",
    },
    {
      label: "Rata-rata IID desa",
      value: formatNumber(summary.rata_rata_iid_desa, 3),
      hint: "Semakin tinggi, semakin baik capaian inklusi digital desa.",
    },
    {
      label: "Rata-rata IKD desa",
      value: formatNumber(summary.rata_rata_ikd_desa, 3),
      hint: "Komplemen dari IID, sehingga turun saat IID naik.",
    },
  ];

  renderHtml(
    "summary-cards",
    cards
      .map(
        (card) => `
          <article class="stat-card">
            <span class="label">${card.label}</span>
            <span class="value">${card.value}</span>
            <span class="hint">${card.hint}</span>
          </article>
        `
      )
      .join("")
  );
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
        hole: 0.46,
        marker: { colors: ordered.map((row) => CATEGORY_COLORS[row.kategori_iid_rt] || "#64748b") },
        texttemplate: "%{label}<br>%{percent}",
      },
    ],
    {
      margin: { l: 10, r: 10, t: 20, b: 10 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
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
      margin: { l: 130, r: 30, t: 20, b: 30 },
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
      margin: { l: 130, r: 30, t: 20, b: 30 },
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
      margin: { l: 30, r: 20, t: 20, b: 80 },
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
      margin: { l: 30, r: 20, t: 20, b: 40 },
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
    const yValues = topDesa.map((desaName) => {
      const found = filtered.find((row) => row.deskel === desaName && row.kategori_iid_rt === category);
      return found ? Number(found.persentase_kk || 0) * 100 : 0;
    });
    return {
      type: "bar",
      name: category,
      x: topDesa,
      y: yValues,
      marker: { color: CATEGORY_COLORS[category] || "#64748b" },
    };
  });

  plotChart("chart-desa-distribution", traces, {
    barmode: "stack",
    margin: { l: 50, r: 20, t: 20, b: 110 },
    yaxis: { title: "Persentase rumah tangga", ticksuffix: "%" },
    xaxis: { automargin: true },
    legend: { orientation: "h", y: -0.22 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
  });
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
      margin: { l: 40, r: 20, t: 20, b: 80 },
      yaxis: { title: "R2", range: [0, 1] },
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
      margin: { l: 40, r: 20, t: 20, b: 130 },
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
      margin: { l: 40, r: 20, t: 20, b: 80 },
      yaxis: { title: "Perubahan rata-rata (%)" },
      xaxis: { automargin: true },
      legend: { orientation: "h", y: -0.22 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderShapleyChart(rows, selectedDimension, metric) {
  const filtered = selectedDimension === "Semua dimensi" ? rows : rows.filter((row) => row.Dimensi === selectedDimension);
  const sorted = [...filtered].sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0));
  const isRatioMetric = metric === "Proporsi Shapley IID";

  plotChart(
    "chart-shapley",
    [
      {
        type: "bar",
        x: sorted.map((row) => row.Variabel),
        y: sorted.map((row) => Number(row[metric] || 0)),
        marker: { color: "#d97706" },
        text: sorted.map((row) => (isRatioMetric ? formatPercentFromRatio(row[metric], 2) : formatNumber(row[metric], 3))),
        textposition: "outside",
      },
    ],
    {
      margin: { l: 40, r: 20, t: 20, b: 130 },
      yaxis: { title: metric, ticksuffix: isRatioMetric ? "" : "" },
      xaxis: { automargin: true },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
    }
  );
}

function renderDownloadCards(downloads) {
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
    "download-links",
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

function setupDesaTable(rows) {
  const searchInput = document.getElementById("desa-search");
  const render = () => {
    const keyword = (searchInput.value || "").trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (!keyword) return true;
      return [row.kode_deskel, row.deskel]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(keyword);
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

function setupAdvancedAnalysis(bundle) {
  const variableRows = bundle.analisis_lanjutan.determinasi_variabel || [];
  const shapleyRows = bundle.analisis_lanjutan.shapley || [];
  const oatRows = bundle.analisis_lanjutan.sensitivitas_oat || [];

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

  const shapleyDimensions = ["Semua dimensi", ...new Set(shapleyRows.map((row) => row.Dimensi).filter(Boolean))];
  createOptionList(
    shapleyDimensionFilter,
    shapleyDimensions.map((value) => ({ value, label: value })),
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

  const rerenderVariable = () => {
    renderVariableDeterminantChart(variableRows, variableDimensionFilter.value, variableMetricFilter.value);
  };
  const rerenderShapley = () => {
    renderShapleyChart(shapleyRows, shapleyDimensionFilter.value, shapleyMetricFilter.value);
  };

  variableDimensionFilter.addEventListener("change", rerenderVariable);
  variableMetricFilter.addEventListener("change", rerenderVariable);
  shapleyDimensionFilter.addEventListener("change", rerenderShapley);
  shapleyMetricFilter.addEventListener("change", rerenderShapley);

  rerenderVariable();
  rerenderShapley();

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

  renderTable(
    "table-shapley",
    shapleyRows,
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
    30
  );
}

function setupDesaDistributionControl(rows) {
  const select = document.getElementById("top-desa-count");
  const rerender = () => renderDesaDistributionChart(rows, Number(select.value || 10));
  select.addEventListener("change", rerender);
  rerender();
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
    25
  );
}

async function bootstrap() {
  bindSectionNav();
  const response = await fetch("./data/dashboard-data.json", { cache: "no-store" });
  if (!response.ok) {
    renderHtml("ringkasan", `<div class="empty-state">Gagal memuat data dashboard.</div>`);
    return;
  }

  const bundle = await response.json();
  const meta = bundle.meta || {};
  const desaBundle = bundle.desa || {};
  const advancedBundle = bundle.analisis_lanjutan || {};

  renderHero(meta);
  renderSummaryCards(meta);
  renderPersonDistributionChart(bundle.sebaran_warga_iid_rt || []);
  renderProcessingSummaryTable(bundle.ringkasan_pengolahan || []);

  renderTopBottomCharts(desaBundle.top_iid || [], desaBundle.bottom_iid || []);
  renderDimensionProfileChart(desaBundle.profil_dimensi || []);
  renderIkdQuartileChart(desaBundle.ikd_kuartil || []);
  setupDesaDistributionControl(desaBundle.sebaran_iid_rt || []);
  setupDesaTable(desaBundle.indeks || []);

  renderDownloadCards(bundle.downloads || {});
  renderDimensionDeterminantChart(advancedBundle.determinasi_dimensi || []);
  renderOatChart(advancedBundle.sensitivitas_oat || []);
  setupAdvancedAnalysis(bundle);
  setupVariableGlossaryTable(bundle.penjelasan_variabel || []);
}

document.addEventListener("DOMContentLoaded", () => {
  bootstrap().catch((error) => {
    console.error(error);
    renderHtml("ringkasan", `<div class="empty-state">Terjadi kendala saat memuat dashboard statis.</div>`);
  });
});
