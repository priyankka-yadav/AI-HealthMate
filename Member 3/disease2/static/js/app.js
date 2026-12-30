/** Standalone two-mode disease prediction interface. */

document.addEventListener("DOMContentLoaded", () => {
    const state = {
        mode: "common",
        symptoms: [],
        selectedSymptoms: new Set(),
        searchQuery: "",
        symptomRequestId: 0,
        predictionRequestId: 0,
    };

    const symptomPills = document.getElementById("symptom-pills");
    const symptomLoading = document.getElementById("symptom-loading");
    const categoryTabs = document.getElementById("category-tabs");
    const searchInput = document.getElementById("symptom-search");
    const clearSearch = document.getElementById("btn-clear-search");
    const selectedTags = document.getElementById("selected-tags");
    const symptomCounter = document.getElementById("symptom-counter");
    const trayCount = document.getElementById("tray-count");
    const clearAll = document.getElementById("btn-clear-all");
    const predictButton = document.getElementById("btn-predict");
    const predictButtonMarkup = predictButton.innerHTML;
    const validationMessage = document.getElementById("predict-validation");
    const modeDescription = document.getElementById("mode-description");
    const emptyStateMessage = document.getElementById("empty-state-message");
    const resultMethodNote = document.getElementById("result-method-note");

    const emptyState = document.getElementById("empty-state");
    const resultsContent = document.getElementById("results-content");
    const resultsHeading = document.getElementById("results-heading");
    const predictionMessage = document.getElementById("prediction-message");
    const predictionsList = document.getElementById("predictions-list");
    const analyzedCount = document.getElementById("res-analyzed-count");
    const statusBadge = document.getElementById("status-badge");

    const metricsModal = document.getElementById("metrics-modal");
    const viewMetrics = document.getElementById("btn-view-metrics");
    const closeMetrics = document.getElementById("btn-close-modal");
    const metricsBody = document.getElementById("modal-metrics-body");

    const modeCopy = {
        common: {
            description: "Select common symptoms. This mode uses reviewed symptom-pattern rules, not the machine-learning model.",
            empty: "Select common symptoms from the left panel, then click Analyze Symptoms.",
            loading: "Loading common symptoms...",
            placeholder: "Search common symptoms...",
            heading: "Possible common condition patterns",
        },
        detailed: {
            description: "Select at least 5 symptoms from the full model vocabulary. This mode uses the saved One-vs-Rest Logistic Regression model.",
            empty: "Select at least 5 symptoms from the full model vocabulary, then click Analyze Symptoms.",
            loading: "Loading all detailed model symptoms...",
            placeholder: "Search all detailed model symptoms...",
            heading: "Top 3 possible diseases from the detailed model",
        },
    };

    initialize();

    function initialize() {
        setupEventListeners();
        setMode("common");
    }

    function setupEventListeners() {
        document.querySelectorAll(".mode-option").forEach((button) => {
            button.addEventListener("click", () => setMode(button.dataset.mode));
        });

        searchInput.addEventListener("input", (event) => {
            state.searchQuery = event.target.value;
            clearSearch.style.display = state.searchQuery ? "block" : "none";
            renderSymptoms();
        });

        clearSearch.addEventListener("click", () => {
            searchInput.value = "";
            state.searchQuery = "";
            clearSearch.style.display = "none";
            renderSymptoms();
        });

        clearAll.addEventListener("click", () => {
            state.selectedSymptoms.clear();
            resetResults();
            updateSelectedUI();
        });

        predictButton.addEventListener("click", submitPrediction);

        viewMetrics.addEventListener("click", openMetricsModal);
        closeMetrics.addEventListener("click", () => {
            metricsModal.style.display = "none";
        });
        metricsModal.addEventListener("click", (event) => {
            if (event.target === metricsModal) metricsModal.style.display = "none";
        });
    }

    function setMode(mode) {
        if (!Object.prototype.hasOwnProperty.call(modeCopy, mode)) return;

        state.mode = mode;
        state.selectedSymptoms.clear();
        state.searchQuery = "";
        searchInput.value = "";
        clearSearch.style.display = "none";
        document.querySelectorAll(".mode-option").forEach((button) => {
            const active = button.dataset.mode === mode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });
        modeDescription.textContent = modeCopy[mode].description;
        emptyStateMessage.textContent = modeCopy[mode].empty;
        resultMethodNote.textContent = mode === "common"
            ? "Common mode requires reviewed combinations of symptoms and does not run the detailed ML model."
            : "Detailed mode requires 5 recognized symptoms and returns the saved model’s three highest-ranked classes.";
        searchInput.placeholder = modeCopy[mode].placeholder;
        symptomLoading.textContent = modeCopy[mode].loading;
        resultsHeading.textContent = modeCopy[mode].heading;
        statusBadge.textContent = mode === "common" ? "Common Mode" : "Detailed Mode";
        statusBadge.className = "badge";
        resetResults();
        updateSelectedUI();

        loadSymptoms(mode);
    }

    async function loadSymptoms(mode) {
        const requestId = ++state.symptomRequestId;
        state.symptoms = [];
        symptomLoading.style.display = "block";
        symptomPills.innerHTML = "";
        renderCategoryTabs();

        try {
            const response = await fetch(`/api/symptoms?mode=${encodeURIComponent(mode)}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const payload = await response.json();
            if (requestId !== state.symptomRequestId || state.mode !== mode) return;

            if (payload.mode !== mode || !Array.isArray(payload.symptoms)) {
                throw new Error("The service returned a symptom list for the wrong mode.");
            }

            state.symptoms = payload.symptoms;
            symptomLoading.style.display = "none";
            renderCategoryTabs();
            renderSymptoms();
        } catch (error) {
            if (requestId !== state.symptomRequestId) return;
            symptomLoading.textContent = `Could not load ${mode} symptoms. ${error.message}`;
        }
    }

    function renderCategoryTabs() {
        categoryTabs.innerHTML = `<button class="cat-tab active" data-category="all">All (${state.symptoms.length})</button>`;
    }

    function renderSymptoms() {
        const query = state.searchQuery.trim().toLocaleLowerCase();
        const filtered = state.symptoms.filter((symptom) =>
            !query || symptom.toLocaleLowerCase().includes(query)
        );

        symptomPills.innerHTML = "";
        if (!filtered.length) {
            symptomPills.innerHTML = '<p class="empty-hint">No matching symptoms found.</p>';
            return;
        }

        const fragment = document.createDocumentFragment();
        filtered.forEach((symptom) => {
            const pill = document.createElement("button");
            pill.type = "button";
            pill.className = `symptom-pill${state.selectedSymptoms.has(symptom) ? " selected" : ""}`;
            pill.textContent = symptom;
            pill.setAttribute("aria-pressed", String(state.selectedSymptoms.has(symptom)));
            pill.addEventListener("click", () => toggleSymptom(symptom));
            fragment.appendChild(pill);
        });
        symptomPills.appendChild(fragment);
    }

    function toggleSymptom(symptom) {
        if (state.selectedSymptoms.has(symptom)) state.selectedSymptoms.delete(symptom);
        else state.selectedSymptoms.add(symptom);
        resetResults();
        updateSelectedUI();
    }

    function updateSelectedUI() {
        const count = state.selectedSymptoms.size;
        const minimum = state.mode === "detailed" ? 5 : 1;
        symptomCounter.textContent = `${count} Selected`;
        trayCount.textContent = String(count);
        predictButton.disabled = count < minimum;

        if (state.mode === "detailed" && count < 5) {
            validationMessage.textContent = `Select ${5 - count} more distinct symptom${5 - count === 1 ? "" : "s"} to enable detailed prediction.`;
        } else {
            validationMessage.textContent = "";
        }

        if (!count) {
            selectedTags.innerHTML = '<p class="empty-hint">No symptoms selected yet. Click symptoms above to add them.</p>';
        } else {
            selectedTags.innerHTML = "";
            state.selectedSymptoms.forEach((symptom) => {
                const tag = document.createElement("span");
                tag.className = "active-tag";
                const label = document.createElement("span");
                label.textContent = symptom;
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "active-tag-remove";
                remove.title = "Remove symptom";
                remove.setAttribute("aria-label", `Remove ${symptom}`);
                remove.textContent = "×";
                remove.addEventListener("click", () => toggleSymptom(symptom));
                tag.append(label, remove);
                selectedTags.appendChild(tag);
            });
        }
        renderSymptoms();
    }

    function resetResults() {
        state.predictionRequestId += 1;
        emptyState.style.display = "flex";
        resultsContent.style.display = "none";
        predictionMessage.hidden = true;
        predictionMessage.textContent = "";
        predictionsList.innerHTML = "";
        predictButton.innerHTML = predictButtonMarkup;
        statusBadge.textContent = state.mode === "common" ? "Common Mode" : "Detailed Mode";
        statusBadge.className = "badge";
    }

    async function submitPrediction() {
        const symptoms = Array.from(state.selectedSymptoms);
        const requestMode = state.mode;
        const requestId = ++state.predictionRequestId;
        if (state.mode === "detailed" && symptoms.length < 5) {
            validationMessage.textContent = "Select at least 5 different symptoms before submitting.";
            return;
        }
        if (!symptoms.length) return;

        predictButton.disabled = true;
        predictButton.textContent = "Analyzing symptoms...";
        statusBadge.textContent = "Analyzing";
        statusBadge.className = "badge badge-pulse";

        try {
            const response = await fetch("/api/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mode: state.mode, symptoms, top_k: 3 }),
            });
            const payload = await response.json();
            if (!response.ok) {
                throw new Error(payload.detail || `The service returned HTTP ${response.status}.`);
            }
            if (requestId !== state.predictionRequestId || requestMode !== state.mode) return;
            renderPredictionResults(payload);
        } catch (error) {
            if (requestId === state.predictionRequestId && requestMode === state.mode) {
                showMessage(`Prediction service unavailable: ${error.message}`, false);
            }
        } finally {
            if (requestId === state.predictionRequestId && requestMode === state.mode) {
                updateSelectedUI();
                predictButton.innerHTML = predictButtonMarkup;
                statusBadge.textContent = state.mode === "common" ? "Common Mode" : "Detailed Mode";
                statusBadge.className = "badge";
            }
        }
    }

    function showMessage(message, isResult) {
        emptyState.style.display = "none";
        resultsContent.style.display = "block";
        predictionMessage.hidden = false;
        predictionMessage.textContent = message;
        predictionsList.innerHTML = "";
        if (isResult) resultsHeading.textContent = modeCopy[state.mode].heading;
    }

    function renderPredictionResults(payload) {
        const commonMode = state.mode === "common";
        const predictions = commonMode ? (payload.matches || []) : (payload.top_predictions || []);
        const recognized = payload.recognized_symptoms || [];
        analyzedCount.textContent = `${recognized.length || state.selectedSymptoms.size} symptoms evaluated`;
        resultsHeading.textContent = commonMode
            ? "Possible common condition patterns"
            : "Top 3 possible diseases from the detailed model";

        if (payload.status !== "success" || !predictions.length) {
            showMessage(payload.message || "No matching symptom pattern was found.", true);
            analyzedCount.textContent = `${recognized.length || state.selectedSymptoms.size} symptoms evaluated`;
            return;
        }

        emptyState.style.display = "none";
        resultsContent.style.display = "block";
        predictionMessage.hidden = false;
        predictionMessage.textContent = payload.message || "Review these results with a qualified doctor.";
        predictionsList.innerHTML = "";

        predictions.slice(0, 3).forEach((prediction, index) => {
            const card = document.createElement("article");
            const rank = prediction.rank || index + 1;
            card.className = `disease-card rank-${rank}`;

            const top = document.createElement("div");
            top.className = "card-top";
            const titleGroup = document.createElement("div");
            titleGroup.className = "card-title-group";
            const rankBadge = document.createElement("div");
            rankBadge.className = "rank-badge";
            rankBadge.textContent = String(rank);
            const diseaseName = document.createElement("h4");
            diseaseName.className = "disease-name";
            diseaseName.textContent = commonMode ? prediction.condition : prediction.disease;
            titleGroup.append(rankBadge, diseaseName);

            const score = commonMode
                ? prediction.pattern_coverage_percent
                : prediction.model_confidence;
            const scoreLabel = document.createElement("span");
            scoreLabel.className = "confidence-badge";
            scoreLabel.textContent = commonMode
                ? `${score}% pattern coverage`
                : `${Number(score || 0).toFixed(2)}% model score`;
            top.append(titleGroup, scoreLabel);
            card.appendChild(top);

            if (commonMode) {
                const summary = document.createElement("p");
                summary.className = "common-condition-summary";
                summary.textContent = prediction.summary;
                card.appendChild(summary);
            }

            const progressBackground = document.createElement("div");
            progressBackground.className = "progress-bar-bg";
            const progress = document.createElement("div");
            progress.className = "progress-bar-fill";
            progress.style.width = `${Math.min(100, Math.max(0, Number(score) || 0))}%`;
            progressBackground.appendChild(progress);
            card.appendChild(progressBackground);

            const note = document.createElement("p");
            note.className = "prediction-score-note";
            note.textContent = commonMode
                ? `Matched symptom groups: ${(prediction.matched_groups || []).join("; ")}. Pattern coverage is not a probability.`
                : "Model score; it is not a calibrated medical probability.";
            card.appendChild(note);

            if (prediction.recommended_specialist) {
                const specialist = document.createElement("p");
                specialist.className = "model-specialist";
                specialist.textContent = `Recommended first contact: ${prediction.recommended_specialist}`;
                card.appendChild(specialist);
            }

            if (commonMode && prediction.sources?.length) {
                const sourceList = document.createElement("p");
                sourceList.className = "prediction-sources";
                sourceList.append("References: ");
                prediction.sources.forEach((source, sourceIndex) => {
                    if (sourceIndex) sourceList.append(" · ");
                    const link = document.createElement("a");
                    link.href = source.url;
                    link.target = "_blank";
                    link.rel = "noreferrer";
                    link.textContent = source.organization;
                    sourceList.appendChild(link);
                });
                card.appendChild(sourceList);
            }

            predictionsList.appendChild(card);
        });
    }

    async function openMetricsModal() {
        metricsModal.style.display = "flex";
        try {
            const response = await fetch("/api/metrics");
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            const evaluation = data.evaluation || {};
            const metadata = data.split_metadata || {};
            const metric = (value) => typeof value === "number" && Number.isFinite(value)
                ? `${(value * 100).toFixed(2)}%`
                : "Not evaluated";

            metricsBody.innerHTML = `
                <div class="metrics-grid">
                    <div class="metric-card"><div class="metric-val">${metric(evaluation.accuracy_top1)}</div><div class="metric-lbl">Top-1 Accuracy</div></div>
                    <div class="metric-card"><div class="metric-val">${metric(evaluation.macro_f1)}</div><div class="metric-lbl">Macro F1 (${evaluation.num_classes ?? "—"} Classes)</div></div>
                    <div class="metric-card"><div class="metric-val">${metric(evaluation.accuracy_top3)}</div><div class="metric-lbl">Top-3 Accuracy</div></div>
                    <div class="metric-card"><div class="metric-val">${metric(evaluation.accuracy_top5)}</div><div class="metric-lbl">Top-5 Accuracy</div></div>
                </div>
                <p class="metrics-scope-note">Verified training metadata for Detailed Diseases mode only. Common Diseases uses independent rules and has no accuracy metric.</p>
                <div class="metrics-details">
                    <p><strong>Training Samples:</strong> ${metadata.train_samples?.toLocaleString() || "Unavailable"}</p>
                    <p><strong>Held-out Test Samples:</strong> ${evaluation.test_samples_count?.toLocaleString() || "Unavailable"}</p>
                    <p><strong>Disease Classes:</strong> ${evaluation.num_classes ?? "Unavailable"}</p>
                    <p><strong>Input Features:</strong> ${metadata.num_features ?? "Unavailable"} Binary Symptoms</p>
                    <p><strong>Classifier:</strong> ${metadata.model_type || "One-vs-Rest Logistic Regression"}</p>
                </div>`;
        } catch (error) {
            metricsBody.textContent = `Could not load detailed model metadata: ${error.message}`;
        }
    }
});
