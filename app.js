// app.js - Main dashboard manager and execution engine
import { SCENARIOS } from './scenarios.js';
import { PipelineBuilder } from './pipeline-builder.js';

class AegisFlowApp {
  constructor() {
    this.scenarios = SCENARIOS;
    this.activeIncident = null;
    this.selectedPlan = null;
    this.isMuted = false;
    this.uptimeSeconds = 0;
    this.globalRisk = 12;
    this.audioCtx = null;
    this.logThroughput = 850;
    this.liveLogsInterval = null;
    this.throughputChart = null;
    this.radarChart = null;
    this.pipeline = null;
    this.terminalInterval = null;

    // Dom elements
    this.dom = {
      uptimeClock: document.getElementById('uptime-clock'),
      globalRiskIndex: document.getElementById('global-risk-index'),
      systemStatusPill: document.getElementById('system-status-pill'),
      systemStatusText: document.getElementById('system-status-text'),
      soundToggleBtn: document.getElementById('sound-toggle-btn'),
      scenarioTriggerBtn: document.getElementById('scenario-selector-trigger'),
      throughputBadge: document.getElementById('throughput-badge'),
      liveLogStream: document.getElementById('live-log-stream'),
      incidentList: document.getElementById('incident-list'),
      incidentEmptyState: document.getElementById('incident-empty-state'),
      incidentCountBadge: document.getElementById('incident-count-badge'),
      ccEmptyState: document.getElementById('cc-empty-state'),
      ccActiveIncident: document.getElementById('cc-active-incident'),
      incidentCategoryTag: document.getElementById('incident-category-tag'),
      incidentTitle: document.getElementById('incident-title'),
      incidentSeverityBadge: document.getElementById('incident-severity-badge'),
      aiConfidenceScore: document.getElementById('ai-confidence-score'),
      aiSummaryText: document.getElementById('ai-summary-text'),
      aiIndicatorsGrid: document.getElementById('ai-indicators-grid'),
      remediationPlansContainer: document.getElementById('remediation-plans-container'),
      sliderSensitivity: document.getElementById('slider-sensitivity'),
      sliderThrottle: document.getElementById('slider-throttle'),
      valSensitivity: document.getElementById('val-slider-sensitivity'),
      valThrottle: document.getElementById('val-slider-throttle'),
      predRiskReduc: document.getElementById('pred-risk-reduc'),
      predCostImpact: document.getElementById('pred-cost-impact'),
      executeRunbookBtn: document.getElementById('execute-runbook-btn'),
      runbookTerminal: document.getElementById('runbook-terminal'),
      terminalStatusBadge: document.getElementById('terminal-status-badge'),
      inspectorContent: document.getElementById('inspector-content'),
      triggerFirstScenarioBtn: document.getElementById('trigger-first-scenario-btn'),
      scenarioModal: document.getElementById('scenario-modal'),
      closeModalBtn: document.getElementById('close-modal-btn'),
      modalScenariosList: document.getElementById('modal-scenarios-list')
    };

    this.init();
  }

  init() {
    this.initAudio();
    this.initUptimeClock();
    this.initLogsStream();
    this.initCharts();
    this.initPipeline();
    this.setupEventListeners();
    
    // Trigger Lucide icons replacing
    setTimeout(() => {
      if (window.lucide) {
        window.lucide.createIcons();
      }
    }, 100);

    // Prompt user on click to unlock AudioContext
    document.body.addEventListener('click', () => {
      this.resumeAudioContext();
    }, { once: true });
  }

  // --- AUDIO SYNTHESIS SYSTEM (Web Audio API) ---
  initAudio() {
    // Listens to sound events dispatched by canvas/pipeline builder
    window.addEventListener('play-sound', (e) => {
      this.playSound(e.detail.type);
    });
  }

  resumeAudioContext() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playSound(type) {
    if (this.isMuted) return;
    this.resumeAudioContext();
    if (!this.audioCtx) return;

    const t = this.audioCtx.currentTime;
    
    switch (type) {
      case 'click-low': {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.1);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      }
      case 'click-high': {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.exponentialRampToValueAtTime(300, t + 0.08);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.08);
        osc.start(t);
        osc.stop(t + 0.08);
        break;
      }
      case 'siren': {
        // Sweeping alarm for critical threat
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.linearRampToValueAtTime(440, t + 0.3);
        osc.frequency.linearRampToValueAtTime(220, t + 0.6);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.5);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.6);
        osc.start(t);
        osc.stop(t + 0.6);
        break;
      }
      case 'success': {
        // Double notification ascending scale
        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        notes.forEach((freq, index) => {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.connect(gain);
          gain.connect(this.audioCtx.destination);
          osc.frequency.setValueAtTime(freq, t + index * 0.1);
          gain.gain.setValueAtTime(0.1, t + index * 0.1);
          gain.gain.linearRampToValueAtTime(0.01, t + index * 0.1 + 0.15);
          osc.start(t + index * 0.1);
          osc.stop(t + index * 0.1 + 0.15);
        });
        break;
      }
      case 'terminal-beep': {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'triangle';
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.frequency.setValueAtTime(800, t);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;
      }
    }
  }

  // --- UPTIME CLOCK ---
  initUptimeClock() {
    setInterval(() => {
      this.uptimeSeconds++;
      const hrs = String(Math.floor(this.uptimeSeconds / 3600)).padStart(2, '0');
      const mins = String(Math.floor((this.uptimeSeconds % 3600) / 60)).padStart(2, '0');
      const secs = String(this.uptimeSeconds % 60).padStart(2, '0');
      this.dom.uptimeClock.textContent = `${hrs}:${mins}:${secs}`;
    }, 1000);
  }

  // --- REAL-TIME SCROLLING LOG STREAM ---
  initLogsStream() {
    const logPool = [
      "GET /static/bundles/vendor-a8d9b2.js - Status 200 - Latency 14ms",
      "POST /api/v1/telemetry/event - Status 204 - Latency 38ms",
      "GET /api/v1/catalog/products/featured - Status 200 - Latency 92ms",
      "GET /api/v1/users/me/profile - Status 200 - Latency 22ms",
      "POST /api/v1/analytics/click - Status 201 - Latency 44ms",
      "GET /healthz - LoadBalancer ping - Status 200 - Latency 4ms",
      "DATABASE connection checkout successful. Active pools: 42/500",
      "REDIS cache hit for route '/featured-products' (TTL 280s)",
      "KAFKA cluster heartbeat acknowledged. Consumer groups: healthy",
      "NATIVE gateway route routing traffic to cluster-us-east-1"
    ];

    this.liveLogsInterval = setInterval(() => {
      if (this.activeIncident) {
        // Occasionally inject threat logs
        if (Math.random() < 0.4) {
          this.injectThreatLog();
          return;
        }
      }

      // Standard Log injection
      const text = logPool[Math.floor(Math.random() * logPool.length)];
      this.addLogLine(`[${new Date().toLocaleTimeString()}] ${text}`, 'system');
    }, 350);
  }

  injectThreatLog() {
    if (!this.activeIncident) return;
    
    let text = "";
    if (this.activeIncident.id === 'ddos_attack') {
      const spoofedIP = `185.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
      text = `[WAF ALERT] Critical login volume from ${spoofedIP}: POST /api/v1/auth/login [THROTTLED/ALERT]`;
      this.addLogLine(`[${new Date().toLocaleTimeString()}] ${text}`, 'alert');
    } else if (this.activeIncident.id === 'db_exhaustion') {
      text = `[DB EXHAUSTION] Slow query lock detected. SELECT count(*) FROM orders WHERE status = 'PENDING' locks tables;`;
      this.addLogLine(`[${new Date().toLocaleTimeString()}] ${text}`, 'alert');
    } else if (this.activeIncident.id === 'payment_timeout') {
      text = `[GATEWAY TIMEOUT] Stripe Endpoint responding with 504 Gateway Timeout. HTTP Latency: 12.8s`;
      this.addLogLine(`[${new Date().toLocaleTimeString()}] ${text}`, 'alert');
    }
  }

  addLogLine(message, type = 'system') {
    const el = document.createElement('div');
    el.className = `log-line ${type}`;
    el.textContent = message;
    this.dom.liveLogStream.appendChild(el);

    // Keep max 60 logs to prevent memory leaks
    if (this.dom.liveLogStream.childNodes.length > 60) {
      this.dom.liveLogStream.removeChild(this.dom.liveLogStream.firstChild);
    }
    
    // Auto-scroll
    this.dom.liveLogStream.scrollTop = this.dom.liveLogStream.scrollHeight;
  }

  // --- CHARTS SYSTEM (Chart.js) ---
  initCharts() {
    // Throughput mini chart
    const throughputCtx = document.getElementById('throughput-mini-chart').getContext('2d');
    const throughputData = Array.from({ length: 15 }, () => 800 + Math.floor(Math.random() * 100));
    
    this.throughputChart = new Chart(throughputCtx, {
      type: 'line',
      data: {
        labels: Array.from({ length: 15 }, (_, i) => i),
        datasets: [{
          data: throughputData,
          borderColor: '#06b6d4',
          borderWidth: 1.5,
          pointRadius: 0,
          fill: true,
          backgroundColor: 'rgba(6, 182, 212, 0.05)',
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { display: false },
          y: { 
            grid: { color: 'rgba(255, 255, 255, 0.03)' },
            ticks: { color: '#475569', font: { size: 8 } }
          }
        }
      }
    });

    // Update throughput data dynamically
    setInterval(() => {
      let base = 800;
      if (this.activeIncident) {
        if (this.activeIncident.id === 'ddos_attack') base = 13500 + Math.floor(Math.random() * 1200);
        else if (this.activeIncident.id === 'db_exhaustion') base = 480 + Math.floor(Math.random() * 50);
        else base = 750 + Math.floor(Math.random() * 100);
      } else {
        base = 800 + Math.floor(Math.random() * 80);
      }
      
      this.logThroughput = base;
      this.dom.throughputBadge.textContent = `${this.logThroughput} req/s`;

      this.throughputChart.data.datasets[0].data.push(base);
      this.throughputChart.data.datasets[0].data.shift();
      
      // Update color based on incident state
      if (this.activeIncident) {
        this.throughputChart.data.datasets[0].borderColor = '#ef4444';
        this.throughputChart.data.datasets[0].backgroundColor = 'rgba(239, 68, 68, 0.05)';
      } else {
        this.throughputChart.data.datasets[0].borderColor = '#06b6d4';
        this.throughputChart.data.datasets[0].backgroundColor = 'rgba(6, 182, 212, 0.05)';
      }

      this.throughputChart.update('none');
    }, 1000);

    // Predictive Radar Chart
    const radarCtx = document.getElementById('prediction-radar-chart').getContext('2d');
    this.radarChart = new Chart(radarCtx, {
      type: 'radar',
      data: {
        labels: ['Risk Mitigation', 'Low Cost', 'Traffic Integrity', 'Resolution Speed'],
        datasets: [{
          label: 'Plan Impact',
          data: [0, 0, 0, 0],
          backgroundColor: 'rgba(168, 85, 247, 0.2)',
          borderColor: '#a855f7',
          borderWidth: 2,
          pointBackgroundColor: '#a855f7',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: '#a855f7'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          r: {
            angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
            grid: { color: 'rgba(255, 255, 255, 0.08)' },
            pointLabels: { color: '#94a3b8', font: { size: 9, family: 'Inter' } },
            ticks: { display: false },
            suggestedMin: 0,
            suggestedMax: 100
          }
        }
      }
    });
  }

  // --- VISUAL FLOW BUILDER PIPELINE INTEGRATION ---
  initPipeline() {
    this.pipeline = new PipelineBuilder('pipeline-canvas', (node) => {
      this.handleNodeSelected(node);
    });
  }

  handleNodeSelected(node) {
    if (!node) {
      this.dom.inspectorContent.innerHTML = `<span class="text-slate-500">Click a node on the canvas to inspect AI properties, override states, or modify threshold values.</span>`;
      return;
    }

    let details = "";
    if (node.type === "source") {
      details = `
        <div><strong>Type:</strong> Ingestion Node</div>
        <div><strong>Source IP:</strong> 0.0.0.0/0 (Global WAN)</div>
        <div><strong>Status:</strong> ${node.active ? '<span class="text-green">ONLINE</span>' : '<span class="text-red">BYPASSED</span>'}</div>
        <div><strong>Throughput:</strong> ${this.logThroughput} pkts/s</div>
      `;
    } else if (node.type === "filter") {
      details = `
        <div><strong>Type:</strong> Rule-based Filter</div>
        <div><strong>Latency:</strong> 0.22ms</div>
        <div><strong>Status:</strong> ${node.active ? '<span class="text-green">ACTIVE</span>' : '<span class="text-red">BYPASSED</span>'}</div>
        <div><strong>Discard Rate:</strong> 0.02%</div>
      `;
    } else if (node.type === "ai") {
      details = `
        <div><strong>Type:</strong> LLM Cognitive Evaluator</div>
        <div><strong>Confidence Floor:</strong> 85%</div>
        <div><strong>Status:</strong> ${node.active ? '<span class="text-purple">AI THINKING</span>' : '<span class="text-red">BYPASSED</span>'}</div>
        <div><strong>Reasoning Model:</strong> Sentinel-X Core</div>
      `;
    } else if (node.id === "slack_alert") {
      details = `
        <div><strong>Type:</strong> Outbound webhook</div>
        <div><strong>Channel:</strong> #ops-severity-1</div>
        <div><strong>Status:</strong> ${node.active ? '<span class="text-green">ARMED</span>' : '<span class="text-red">MUTED</span>'}</div>
      `;
    } else if (node.id === "auto_action") {
      details = `
        <div><strong>Type:</strong> Auto-Mitigate Router</div>
        <div><strong>Integrations:</strong> AWS, Cloudflare, Terraform</div>
        <div><strong>Status:</strong> ${node.active ? '<span class="text-green">ARMED</span>' : '<span class="text-red">DISABLED</span>'}</div>
      `;
    }

    this.dom.inspectorContent.innerHTML = `
      <div class="flex-col gap-1">
        <div class="flex justify-between items-center">
          <strong>Node ID: ${node.id.toUpperCase()}</strong>
          <span class="badge ${node.active ? 'badge-cyan' : 'badge-red'} font-mono">${node.active ? 'ACTIVE' : 'MUTED'}</span>
        </div>
        <div class="grid grid-cols-2 gap-2 mt-2" style="display: grid; grid-template-columns: 1fr 1fr; font-size: 0.65rem;">
          ${details}
        </div>
      </div>
    `;
  }

  // --- DASHBOARD ACTIONS & EVENTS ---
  setupEventListeners() {
    // Sound FX Toggle
    this.dom.soundToggleBtn.addEventListener('click', () => {
      this.isMuted = !this.isMuted;
      this.playSound('click-high');
      
      const icon = this.dom.soundToggleBtn.querySelector('i');
      if (this.isMuted) {
        icon.setAttribute('data-lucide', 'volume-x');
        this.dom.soundToggleBtn.classList.add('muted');
        this.dom.soundToggleBtn.title = "Unmute Sound Effects";
      } else {
        icon.setAttribute('data-lucide', 'volume-2');
        this.dom.soundToggleBtn.classList.remove('muted');
        this.dom.soundToggleBtn.title = "Mute Sound Effects";
      }
      window.lucide.createIcons();
    });

    // Scenario modal controls
    this.dom.scenarioTriggerBtn.addEventListener('click', () => {
      this.playSound('click-low');
      this.openScenarioModal();
    });

    this.dom.closeModalBtn.addEventListener('click', () => {
      this.playSound('click-low');
      this.dom.scenarioModal.classList.add('hidden');
    });

    this.dom.triggerFirstScenarioBtn.addEventListener('click', () => {
      this.triggerScenario('ddos_attack');
    });

    // Sliders input
    this.dom.sliderSensitivity.addEventListener('input', (e) => {
      this.dom.valSensitivity.textContent = `${e.target.value}%`;
      this.updateSimulationImpact();
    });

    this.dom.sliderThrottle.addEventListener('input', (e) => {
      this.dom.valThrottle.textContent = `${e.target.value} req/s`;
      this.updateSimulationImpact();
    });

    // Execute button click
    this.dom.executeRunbookBtn.addEventListener('click', () => {
      this.executeRunbook();
    });
  }

  openScenarioModal() {
    this.dom.modalScenariosList.innerHTML = "";
    this.scenarios.forEach(scen => {
      const div = document.createElement('div');
      div.className = "modal-scenario-card";
      div.innerHTML = `
        <div class="modal-scenario-details">
          <span class="modal-scenario-title">${scen.title}</span>
          <span class="modal-scenario-desc">Severity: ${scen.severity} | Category: ${scen.category}</span>
        </div>
        <span class="badge ${scen.severity === 'CRITICAL' ? 'badge-red' : 'badge-yellow'}">${scen.severity}</span>
      `;
      
      div.addEventListener('click', () => {
        this.triggerScenario(scen.id);
        this.dom.scenarioModal.classList.add('hidden');
      });
      this.dom.modalScenariosList.appendChild(div);
    });

    this.dom.scenarioModal.classList.remove('hidden');
  }

  // --- TRIGGER SCENARIO ENGINE ---
  triggerScenario(scenarioId) {
    const scen = this.scenarios.find(s => s.id === scenarioId);
    if (!scen) return;

    this.playSound('siren');
    this.activeIncident = JSON.parse(JSON.stringify(scen)); // Deep clone
    this.selectedPlan = this.activeIncident.remediations.find(p => p.recommended) || this.activeIncident.remediations[0];

    // Change System state
    this.dom.systemStatusPill.className = "system-status-indicator hazard";
    this.dom.systemStatusText.textContent = "HAZARD DETECTED";
    
    // Update global risk indicator
    this.globalRisk = scen.baseRisk;
    this.dom.globalRiskIndex.textContent = `${this.globalRisk}%`;
    this.dom.globalRiskIndex.className = "metric-value font-mono highlight-red";

    // Setup incident in left queue
    this.renderIncidentQueue();
    
    // Open in Center command panel
    this.openIncidentCommand();
  }

  renderIncidentQueue() {
    this.dom.incidentEmptyState.classList.add('hidden');
    this.dom.incidentCountBadge.textContent = "1";
    this.dom.incidentList.innerHTML = "";

    const div = document.createElement('div');
    div.className = `incident-item selected ${this.activeIncident.severity.toLowerCase()}`;
    div.innerHTML = `
      <div class="incident-item-header">
        <span class="incident-title-text">${this.activeIncident.title}</span>
        <span class="badge ${this.activeIncident.severity === 'CRITICAL' ? 'badge-red' : 'badge-yellow'} font-mono">${this.activeIncident.severity}</span>
      </div>
      <div class="flex justify-between items-center mt-2" style="font-size: 0.65rem; color: var(--text-secondary);">
        <span>Category: ${this.activeIncident.category}</span>
        <span class="highlight-red font-mono">RISK: ${this.globalRisk}%</span>
      </div>
    `;

    div.addEventListener('click', () => {
      this.playSound('click-low');
      this.openIncidentCommand();
    });

    this.dom.incidentList.appendChild(div);
  }

  openIncidentCommand() {
    this.dom.ccEmptyState.classList.add('hidden');
    this.dom.ccActiveIncident.classList.remove('hidden');

    this.dom.incidentCategoryTag.textContent = this.activeIncident.category.toUpperCase();
    this.dom.incidentTitle.textContent = this.activeIncident.title;
    
    const severityBadge = this.dom.incidentSeverityBadge;
    severityBadge.textContent = this.activeIncident.severity;
    severityBadge.className = this.activeIncident.severity === 'CRITICAL' ? 'badge badge-red-lg' : 'badge badge-yellow-lg';

    this.dom.aiConfidenceScore.textContent = `${this.activeIncident.aiAnalysis.confidence}%`;
    this.dom.aiSummaryText.textContent = this.activeIncident.aiAnalysis.summary;

    // AI Indicators
    this.dom.aiIndicatorsGrid.innerHTML = "";
    this.activeIncident.aiAnalysis.indicators.forEach(ind => {
      const div = document.createElement('div');
      div.className = `indicator-pill ${ind.status}`;
      div.innerHTML = `
        <span class="indicator-pill-name">${ind.name}</span>
        <span class="indicator-pill-val">${ind.value}</span>
      `;
      this.dom.aiIndicatorsGrid.appendChild(div);
    });

    // Remediation Plans
    this.renderRemediationPlans();
    this.updateSimulationImpact();
  }

  renderRemediationPlans() {
    this.dom.remediationPlansContainer.innerHTML = "";
    this.activeIncident.remediations.forEach(plan => {
      const div = document.createElement('div');
      div.className = `plan-card ${plan.recommended ? 'recommended' : ''} ${this.selectedPlan.id === plan.id ? 'selected' : ''}`;
      
      div.innerHTML = `
        <span class="plan-title">${plan.name}</span>
        <span class="plan-type ${plan.type === 'OPTIMAL' ? 'highlight-purple' : ''}">${plan.type}</span>
      `;

      div.addEventListener('click', () => {
        this.playSound('click-low');
        this.selectedPlan = plan;
        
        // Update selected class
        document.querySelectorAll('.plan-card').forEach(c => c.classList.remove('selected'));
        div.classList.add('selected');
        
        this.updateSimulationImpact();
      });

      this.dom.remediationPlansContainer.appendChild(div);
    });
  }

  updateSimulationImpact() {
    if (!this.selectedPlan) return;

    // Sliders adjustment factors
    const sensVal = parseInt(this.dom.sliderSensitivity.value); // 0-100
    const throttleVal = parseInt(this.dom.sliderThrottle.value); // 50-5000

    // Compute simulation metrics:
    // Risk Reduction (higher is better)
    const sensModifier = (sensVal - 75) * 0.15; // tuning adds minor offsets
    const simulatedRiskReduction = Math.max(10, Math.min(100, Math.round(this.selectedPlan.riskReduction + sensModifier)));
    const finalRisk = Math.max(0, this.activeIncident.baseRisk - (this.activeIncident.baseRisk * (simulatedRiskReduction / 100)));

    // Cost (lower is better, represented as percentage index, e.g. 0 is free, 100 is high cost)
    const throttleModifier = (1000 - throttleVal) * 0.005; // tighter throttle increases operational cost/user impact
    const simulatedCost = Math.max(5, Math.min(100, Math.round(this.selectedPlan.cost + (sensVal - 75)*0.2)));

    // Traffic Integrity (higher is better, represents how normal traffic bypasses firewall)
    const simulatedTrafficIntegrity = Math.max(0, Math.min(100, Math.round(100 - this.selectedPlan.userImpact - throttleModifier)));

    // Resolution Speed (higher is better)
    const simulatedSpeed = Math.max(10, Math.min(100, Math.round(100 - (simulatedCost * 0.3))));

    // Update bottom sand box label values
    this.dom.predRiskReduc.textContent = `-${simulatedRiskReduction}%`;
    this.dom.predRiskReduc.className = simulatedRiskReduction > 80 ? "text-green" : "text-yellow";
    
    const costText = this.selectedPlan.cost > 50 ? `+$${this.selectedPlan.cost * 2}/hr (HIGH)` : `+$${this.selectedPlan.cost}/hr`;
    this.dom.predCostImpact.textContent = costText;
    this.dom.predCostImpact.className = this.selectedPlan.cost > 50 ? "text-yellow" : "text-green";

    // Update radar chart dataset
    // We map: Risk Mitigation (simulatedRiskReduction), Low Cost (100 - simulatedCost), Traffic Integrity, Resolution Speed
    this.radarChart.data.datasets[0].data = [
      simulatedRiskReduction,
      100 - simulatedCost,
      simulatedTrafficIntegrity,
      simulatedSpeed
    ];
    this.radarChart.update();
  }

  // --- RESPOND / RUNBOOK EXECUTION ---
  executeRunbook() {
    if (!this.selectedPlan || this.terminalInterval) return;

    this.playSound('click-high');
    this.dom.executeRunbookBtn.disabled = true;
    this.dom.executeRunbookBtn.innerHTML = `<i data-lucide="loader" class="animate-spin"></i> EXECUTING RUNBOOK...`;
    if (window.lucide) window.lucide.createIcons();

    this.dom.terminalStatusBadge.textContent = "EXECUTING";
    this.dom.terminalStatusBadge.className = "badge badge-yellow";
    
    // Clear terminal screen
    this.dom.runbookTerminal.innerHTML = "";
    this.addTerminalLine(`[AEGIS-CMD] Spawning runbook automation node...`, 'info');

    let logIndex = 0;
    const playLogs = this.selectedPlan.logs;

    this.terminalInterval = setInterval(() => {
      if (logIndex < playLogs.length) {
        const line = playLogs[logIndex];
        let type = 'cmd';
        if (line.includes('[SUCCESS]') || line.includes('normalized')) type = 'success';
        else if (line.includes('[WARNING]') || line.includes('[CRITICAL]')) type = 'error';
        else if (line.includes('[AI]') || line.includes('[WAF]')) type = 'info';

        this.playSound('terminal-beep');
        this.addTerminalLine(line, type);
        logIndex++;
      } else {
        // Runbook execution complete
        clearInterval(this.terminalInterval);
        this.terminalInterval = null;
        this.finalizeMitigation();
      }
    }, 750);
  }

  addTerminalLine(text, type = 'cmd') {
    const el = document.createElement('div');
    el.className = `terminal-line ${type}`;
    el.textContent = text;
    this.dom.runbookTerminal.appendChild(el);
    this.dom.runbookTerminal.scrollTop = this.dom.runbookTerminal.scrollHeight;
  }

  finalizeMitigation() {
    this.playSound('success');
    
    // Reset buttons and statuses
    this.dom.executeRunbookBtn.disabled = false;
    this.dom.executeRunbookBtn.innerHTML = `<i data-lucide="check"></i> DECISION COMPLETE`;
    if (window.lucide) window.lucide.createIcons();

    this.dom.terminalStatusBadge.textContent = "COMPLETED";
    this.dom.terminalStatusBadge.className = "badge badge-green";

    // System normalized state
    this.dom.systemStatusPill.className = "system-status-indicator";
    this.dom.systemStatusText.textContent = "SYSTEM SECURE";
    
    this.globalRisk = 12; // back to normal risk index
    this.dom.globalRiskIndex.textContent = `12%`;
    this.dom.globalRiskIndex.className = "metric-value font-mono highlight-cyan";

    // Mark incident as resolved in queue
    const incidentItem = this.dom.incidentList.querySelector('.incident-item');
    if (incidentItem) {
      incidentItem.className = "incident-item resolved";
      const riskPill = incidentItem.querySelector('.highlight-red');
      if (riskPill) {
        riskPill.textContent = "RESOLVED";
        riskPill.className = "highlight-cyan font-mono";
      }
    }

    // Alert system log
    this.addLogLine(`[${new Date().toLocaleTimeString()}] SUCCESS: Incident ${this.activeIncident.id} successfully resolved via ${this.selectedPlan.name}.`, 'success');
    
    // Trigger dynamic particles flow pipeline burst
    for (let i = 0; i < 15; i++) {
      this.pipeline.spawnParticle();
    }

    // Keep command details open but change execution button state back to active after a delay
    setTimeout(() => {
      this.activeIncident = null;
      this.selectedPlan = null;
      
      // Update counts
      this.dom.incidentCountBadge.textContent = "0";
      this.dom.incidentList.innerHTML = `
        <div class="empty-state" id="incident-empty-state">
          <i data-lucide="check-circle" class="icon-green lg-icon"></i>
          <p>Zero active high-risk incidents detected</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();

      // Clear Command console state
      this.dom.ccActiveIncident.classList.add('hidden');
      this.dom.ccEmptyState.classList.remove('hidden');
      this.dom.executeRunbookBtn.innerHTML = `<i data-lucide="play"></i> RESPOND: EXECUTE AI DECISION`;
      if (window.lucide) window.lucide.createIcons();
    }, 4000);
  }
}

// Instantiate App
window.addEventListener('DOMContentLoaded', () => {
  window.AegisApp = new AegisFlowApp();
});
