document.addEventListener("DOMContentLoaded", () => {
  // State
  let currentSample = "original.jpg";
  let currentFile = null;
  let activeDetections = [];
  let viewMode = "split"; // split, detected, original
  let enabledClasses = [0, 1, 2, 3, 4, 5];
  let isDraggingSplit = false;
  let splitPercent = 50;

  // DOM Elements
  const splitStage = document.getElementById("splitStage");
  const splitAfter = document.getElementById("splitAfter");
  const splitHandle = document.getElementById("splitHandle");
  const imgBefore = document.getElementById("imgBefore");
  const imgAfter = document.getElementById("imgAfter");
  const loadingOverlay = document.getElementById("loadingOverlay");
  const stageBadge = document.getElementById("stageBadge");
  
  const verdictBanner = document.getElementById("verdictBanner");
  const verdictTitle = document.getElementById("verdictTitle");
  const verdictDesc = document.getElementById("verdictDesc");
  const verdictScore = document.getElementById("verdictScore");
  
  const detectionsList = document.getElementById("detectionsList");
  const defectCountBadge = document.getElementById("defectCountBadge");
  const inferenceTimeLabel = document.getElementById("inferenceTimeLabel");
  
  const confSlider = document.getElementById("confSlider");
  const confValueLabel = document.getElementById("confValueLabel");
  const fileInput = document.getElementById("fileInput");
  const navUploadBtn = document.getElementById("navUploadBtn");
  const heroUploadBtn = document.getElementById("heroUploadBtn");
  const samplesContainer = document.getElementById("samplesContainer");
  const classFilterChips = document.getElementById("classFilterChips");
  
  const zoomModal = document.getElementById("zoomModal");
  const modalImg = document.getElementById("modalImg");
  const modalClose = document.getElementById("modalClose");

  // Initialize
  initSplitSlider();
  initViewModes();
  initClassFilters();
  initSlidersAndUpload();
  initSamples();
  initDiagnosticsTabs();
  initBlueprintModals();
  loadMetricsAndCharts();
  
  // Trigger initial detection on standard benchmark board
  runDetection({ sample: "original.jpg" });

  // 1. Split Slider Logic (Aerospace Hairline Divider)
  function initSplitSlider() {
    if (!splitStage || !splitHandle) return;

    const onPointerMove = (e) => {
      if (!isDraggingSplit) return;
      const rect = splitStage.getBoundingClientRect();
      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      if (!clientX) return;
      
      let x = clientX - rect.left;
      let pct = (x / rect.width) * 100;
      pct = Math.max(0, Math.min(100, pct));
      setSplitPosition(pct);
    };

    const stopDragging = () => {
      isDraggingSplit = false;
      document.removeEventListener("mousemove", onPointerMove);
      document.removeEventListener("mouseup", stopDragging);
      document.removeEventListener("touchmove", onPointerMove);
      document.removeEventListener("touchend", stopDragging);
    };

    const startDragging = (e) => {
      isDraggingSplit = true;
      document.addEventListener("mousemove", onPointerMove);
      document.addEventListener("mouseup", stopDragging);
      document.addEventListener("touchmove", onPointerMove);
      document.addEventListener("touchend", stopDragging);
      e.preventDefault();
    };

    splitHandle.addEventListener("mousedown", startDragging);
    splitHandle.addEventListener("touchstart", startDragging);
  }

  function setSplitPosition(pct) {
    splitPercent = pct;
    splitAfter.style.width = `${pct}%`;
    splitHandle.style.left = `${pct}%`;
    if (stageBadge && viewMode === "split") {
      stageBadge.textContent = `OPTICAL FEED // SPLIT ${Math.round(pct)}%`;
    }
  }

  // 2. View Mode Toggles
  function initViewModes() {
    const viewBtns = document.querySelectorAll(".view-btn");
    viewBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        viewBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        viewMode = btn.dataset.mode;
        
        if (viewMode === "split") {
          splitHandle.style.display = "flex";
          setSplitPosition(50);
          stageBadge.textContent = "OPTICAL FEED // SPLIT 50%";
        } else if (viewMode === "detected") {
          splitHandle.style.display = "none";
          setSplitPosition(100);
          stageBadge.textContent = "OPTICAL FEED // ANNOTATED 100%";
        } else if (viewMode === "original") {
          splitHandle.style.display = "none";
          setSplitPosition(0);
          stageBadge.textContent = "OPTICAL FEED // RAW INPUT 100%";
        }
      });
    });
  }

  // 3. Class Filter Matrix Toggles
  function initClassFilters() {
    const chips = classFilterChips.querySelectorAll(".matrix-chip");
    chips.forEach(chip => {
      chip.addEventListener("click", () => {
        const classId = parseInt(chip.dataset.classId);
        if (chip.classList.contains("active")) {
          chip.classList.remove("active");
          enabledClasses = enabledClasses.filter(id => id !== classId);
        } else {
          chip.classList.add("active");
          if (!enabledClasses.includes(classId)) {
            enabledClasses.push(classId);
          }
        }
        retriggerCurrentDetection();
      });
    });
  }

  // 4. Sliders and Upload Triggers
  function initSlidersAndUpload() {
    const confWarning = document.getElementById("confWarning");

    // Position recommended tick precisely based on slider range
    const minVal = parseFloat(confSlider.min || "0.10");
    const maxVal = parseFloat(confSlider.max || "0.75");
    const recPct = ((0.25 - minVal) / (maxVal - minVal)) * 100;
    const tickRec = document.querySelector(".tick-rec");
    if (tickRec) {
      tickRec.style.left = `${recPct}%`;
    }

    confSlider.addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      confValueLabel.textContent = `${Math.round(val * 100)}%`;

      if (confWarning) {
        if (val > 0.60) {
          confWarning.style.display = "block";
        } else {
          confWarning.style.display = "none";
        }
      }
    });

    confSlider.addEventListener("change", () => {
      retriggerCurrentDetection();
    });

    const triggerUpload = () => fileInput.click();
    if (navUploadBtn) navUploadBtn.addEventListener("click", triggerUpload);
    if (heroUploadBtn) heroUploadBtn.addEventListener("click", triggerUpload);

    fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        currentFile = e.target.files[0];
        currentSample = null;
        document.querySelectorAll(".target-btn").forEach(b => b.classList.remove("active"));
        runDetection({ file: currentFile });
      }
    });

    // Drag and Drop
    splitStage.addEventListener("dragover", (e) => {
      e.preventDefault();
      splitStage.style.borderColor = "#ffffff";
    });

    splitStage.addEventListener("dragleave", () => {
      splitStage.style.borderColor = "var(--border-hairline)";
    });

    splitStage.addEventListener("drop", (e) => {
      e.preventDefault();
      splitStage.style.borderColor = "var(--border-hairline)";
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        currentFile = e.dataTransfer.files[0];
        currentSample = null;
        document.querySelectorAll(".target-btn").forEach(b => b.classList.remove("active"));
        runDetection({ file: currentFile });
      }
    });
  }

  // 5. Target Specimen Switcher (SpaceX Style)
  function initSamples() {
    fetch("/api/samples")
      .then(res => res.json())
      .then(data => {
        if (!data.success) return;
        samplesContainer.innerHTML = "";
        
        const labels = ["BENCHMARK", "VAL-01", "VAL-02", "VAL-03"];
        
        data.samples.forEach((sample, idx) => {
          const btn = document.createElement("button");
          btn.className = `target-btn ${idx === 0 ? "active" : ""}`;
          btn.textContent = labels[idx] || `SAMPLE-${idx+1}`;
          btn.title = sample.name;
          
          btn.addEventListener("click", () => {
            document.querySelectorAll(".target-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentSample = sample.filename;
            currentFile = null;
            runDetection({ sample: sample.filename });
          });
          samplesContainer.appendChild(btn);
        });
      })
      .catch(err => console.error("Could not fetch samples:", err));
  }

  function retriggerCurrentDetection() {
    if (currentFile) {
      runDetection({ file: currentFile });
    } else if (currentSample) {
      runDetection({ sample: currentSample });
    }
  }

  // 6. Neural Network Inference Run
  function runDetection({ sample, file }) {
    loadingOverlay.classList.add("active");

    const formData = new FormData();
    formData.append("conf", confSlider.value);
    formData.append("iou", "0.45");
    formData.append("classes", enabledClasses.join(","));

    if (file) {
      formData.append("image", file);
    } else if (sample) {
      formData.append("sample", sample);
    }

    fetch("/api/detect", {
      method: "POST",
      body: formData
    })
      .then(res => res.json())
      .then(data => {
        loadingOverlay.classList.remove("active");
        if (!data.success) {
          alert("Telemetry Error: " + (data.error || "Inference failed"));
          return;
        }

        renderDetectionResults(data);
      })
      .catch(err => {
        loadingOverlay.classList.remove("active");
        console.error("Telemetry request error:", err);
      });
  }

  // 7. Render Telemetry to Aerospace UI
  function renderDetectionResults(data) {
    activeDetections = data.detections;

    // Update images
    imgBefore.src = data.original_image;
    imgAfter.src = data.annotated_image;

    if (viewMode === "split") {
      setSplitPosition(50);
    }

    // Update Latency Readout
    inferenceTimeLabel.textContent = `${data.inference_time_ms} ms`;

    // Update Telemetry Status Banner
    if (data.status === "PASS") {
      verdictBanner.className = "status-block pass";
      verdictTitle.textContent = "STATUS: NOMINAL";
      verdictDesc.textContent = "ZERO ANOMALIES // CIRCUIT MEETS FLIGHT SPEC";
      verdictScore.querySelector(".status-metric-val").textContent = "100%";
      verdictScore.querySelector(".status-metric-val").style.color = "var(--telemetry-green)";
    } else {
      verdictBanner.className = "status-block fail";
      verdictTitle.textContent = `ANOMALY DETECTED // ${data.total_defects} FAULTS`;
      verdictDesc.textContent = "CIRCUIT FAILS ACCEPTANCE TOLERANCE";
      verdictScore.querySelector(".status-metric-val").textContent = `${data.quality_score}%`;
      verdictScore.querySelector(".status-metric-val").style.color = data.quality_score < 60 ? "var(--telemetry-red)" : "var(--telemetry-amber)";
    }

    defectCountBadge.textContent = `${data.total_defects} ANOMALIES RECORDED`;

    // Render Anomaly Log Table
    detectionsList.innerHTML = "";
    if (data.detections.length === 0) {
      detectionsList.innerHTML = `
        <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted); font-family: var(--font-mono); font-size: 0.72rem; letter-spacing: 0.12em;">
          [ SYSTEM ALL CLEAR ] NO ANOMALIES DETECTED WITHIN OPTICAL SENSOR FIELD
        </div>
      `;
      return;
    }

    data.detections.forEach((det, idx) => {
      const row = document.createElement("div");
      row.className = "anomaly-row";
      row.innerHTML = `
        <span class="row-idx">#0${idx + 1}</span>
        <span class="row-class" style="color: ${det.color};">${det.class_name}</span>
        <span class="row-coords">[${Math.round(det.bbox[0])}, ${Math.round(det.bbox[1])}]</span>
        <span class="row-conf">${Math.round(det.confidence * 100)}%</span>
      `;

      row.addEventListener("mouseenter", () => {
        if (viewMode === "split" && splitPercent < 80) {
          setSplitPosition(95);
        }
      });

      detectionsList.appendChild(row);
    });
  }

  // 8. Diagnostics Tabs Switching
  function initDiagnosticsTabs() {
    const diagTabs = document.querySelectorAll(".diag-tab");
    const diagContents = document.querySelectorAll(".diag-content");

    diagTabs.forEach(tab => {
      tab.addEventListener("click", () => {
        const targetId = tab.dataset.tab;
        diagTabs.forEach(t => t.classList.remove("active"));
        diagContents.forEach(c => c.style.display = "none");

        tab.classList.add("active");
        const activeBlock = document.getElementById(targetId);
        if (activeBlock) {
          activeBlock.style.display = "block";
        }
      });
    });
  }

  // 9. Blueprint Zoom Modal
  function initBlueprintModals() {
    const cards = document.querySelectorAll(".blueprint-card");
    cards.forEach(card => {
      card.addEventListener("click", () => {
        const imgUrl = card.dataset.img || (card.querySelector("img") && card.querySelector("img").src);
        if (imgUrl) {
          modalImg.src = imgUrl;
          zoomModal.classList.add("active");
        }
      });
    });

    modalClose.addEventListener("click", () => {
      zoomModal.classList.remove("active");
    });

    zoomModal.addEventListener("click", (e) => {
      if (e.target === zoomModal) {
        zoomModal.classList.remove("active");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && zoomModal.classList.contains("active")) {
        zoomModal.classList.remove("active");
      }
    });
  }

  // 10. Load Metrics and Plot Minimalist Dark Charts
  function loadMetricsAndCharts() {
    fetch("/api/metrics")
      .then(res => res.json())
      .then(data => {
        if (!data.success || !data.epochs.length) return;
        renderCharts(data.epochs);
      })
      .catch(err => console.error("Could not load metrics:", err));
  }

  function renderCharts(epochs) {
    if (typeof Chart === "undefined") return;

    const labels = epochs.map(e => `C-${Math.round(e.epoch)}`);

    // Chart 1: Loss Decay (Minimalist SpaceX Style)
    const lossCtx = document.getElementById("lossChart");
    if (lossCtx) {
      new Chart(lossCtx, {
        type: "line",
        data: {
          labels: labels,
          datasets: [
            {
              label: "TRAIN BOX LOSS",
              data: epochs.map(e => e["train/box_loss"]),
              borderColor: "#ffffff",
              borderWidth: 1.5,
              pointRadius: 0,
              tension: 0.2,
              fill: false
            },
            {
              label: "TRAIN CLS LOSS",
              data: epochs.map(e => e["train/cls_loss"]),
              borderColor: "#71717a",
              borderWidth: 1.5,
              pointRadius: 0,
              tension: 0.2,
              fill: false
            },
            {
              label: "VAL BOX LOSS",
              data: epochs.map(e => e["val/box_loss"]),
              borderColor: "#38bdf8",
              borderWidth: 1.5,
              borderDash: [4, 4],
              pointRadius: 0,
              tension: 0.2,
              fill: false
            },
            {
              label: "VAL CLS LOSS",
              data: epochs.map(e => e["val/cls_loss"]),
              borderColor: "#22c55e",
              borderWidth: 1.5,
              borderDash: [4, 4],
              pointRadius: 0,
              tension: 0.2,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { 
              position: "top",
              labels: { 
                color: "#71717a", 
                font: { family: "'JetBrains Mono', monospace", size: 9 },
                boxWidth: 12
              } 
            }
          },
          scales: {
            x: { 
              grid: { color: "rgba(255, 255, 255, 0.04)" }, 
              ticks: { color: "#52525b", font: { family: "'JetBrains Mono', monospace", size: 9 } } 
            },
            y: { 
              grid: { color: "rgba(255, 255, 255, 0.04)" }, 
              ticks: { color: "#52525b", font: { family: "'JetBrains Mono', monospace", size: 9 } } 
            }
          }
        }
      });
    }

    // Chart 2: mAP, Precision, Recall
    const mapCtx = document.getElementById("mapChart");
    if (mapCtx) {
      new Chart(mapCtx, {
        type: "line",
        data: {
          labels: labels,
          datasets: [
            {
              label: "mAP@0.50 (98.0%)",
              data: epochs.map(e => e["metrics/mAP50(B)"]),
              borderColor: "#22c55e",
              backgroundColor: "rgba(34, 197, 94, 0.05)",
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.2,
              fill: true
            },
            {
              label: "PRECISION (95.9%)",
              data: epochs.map(e => e["metrics/precision(B)"]),
              borderColor: "#ffffff",
              borderWidth: 1.2,
              pointRadius: 0,
              tension: 0.2,
              fill: false
            },
            {
              label: "RECALL (94.3%)",
              data: epochs.map(e => e["metrics/recall(B)"]),
              borderColor: "#a1a1aa",
              borderWidth: 1.2,
              pointRadius: 0,
              tension: 0.2,
              fill: false
            },
            {
              label: "mAP@0.5:0.95 (69.3%)",
              data: epochs.map(e => e["metrics/mAP50-95(B)"]),
              borderColor: "#71717a",
              borderDash: [3, 3],
              borderWidth: 1.2,
              pointRadius: 0,
              tension: 0.2,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { 
              position: "top",
              labels: { 
                color: "#71717a", 
                font: { family: "'JetBrains Mono', monospace", size: 9 },
                boxWidth: 12
              } 
            }
          },
          scales: {
            x: { 
              grid: { color: "rgba(255, 255, 255, 0.04)" }, 
              ticks: { color: "#52525b", font: { family: "'JetBrains Mono', monospace", size: 9 } } 
            },
            y: { 
              min: 0, 
              max: 1, 
              grid: { color: "rgba(255, 255, 255, 0.04)" }, 
              ticks: { color: "#52525b", font: { family: "'JetBrains Mono', monospace", size: 9 } } 
            }
          }
        }
      });
    }
  }

  // 11. Export Telemetry JSON
  const exportBtn = document.getElementById("exportReportBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const timestamp = new Date().toISOString();
      const telemetryRecord = {
        mission_id: "AOI-FLIGHT-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        timestamp: timestamp,
        optical_engine: "YOLOv8-Nano // DeepPCB Fine-Tuned",
        target: currentSample || (currentFile ? currentFile.name : "CUSTOM_SPECIMEN"),
        status: verdictTitle.textContent,
        quality_index: verdictScore.querySelector(".status-metric-val").textContent,
        total_anomalies: activeDetections.length,
        anomalies: activeDetections.map(d => ({
          fault_mode: d.label,
          confidence_score: `${Math.round(d.confidence * 100)}%`,
          severity_grade: d.severity,
          bounding_vector_xyxy: d.bbox,
          failure_mechanism: d.cause
        }))
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(telemetryRecord, null, 2));
      const a = document.createElement("a");
      a.setAttribute("href", dataStr);
      a.setAttribute("download", `pcb_telemetry_audit_${Date.now()}.json`);
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  // 12. Print Audit Log
  const printBtn = document.getElementById("printReportBtn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }
});
