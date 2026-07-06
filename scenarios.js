// scenarios.js - Incident definitions and mitigation models

export const SCENARIOS = [
  {
    id: "ddos_attack",
    title: "Cybersecurity Incident: API Gateway DDoS Flood",
    severity: "CRITICAL",
    category: "Security",
    icon: "shield-alert",
    baseRisk: 88,
    metricName: "HTTP Request Rate",
    metricUnit: "req/sec",
    metricNormal: 800,
    metricPeak: 14200,
    aiAnalysis: {
      summary: "Sudden distributed HTTP request flood targeting /api/v1/auth/login. Originating from 3,450 rotating IP addresses. Traffic distribution fits signature of Mirai botnet variant exploiting public endpoints.",
      confidence: 97.4,
      indicators: [
        { name: "Global Request Spike", value: "+1,675% above baseline", status: "critical" },
        { name: "IP Entropy", value: "High (3,400+ unique addresses)", status: "critical" },
        { name: "User-Agent Pattern", value: "Spoofed Chrome/Edge headers", status: "warning" },
        { name: "Auth Error Rate", value: "92% failed login attempts", status: "critical" }
      ]
    },
    remediations: [
      {
        id: "plan_a",
        name: "Plan A: Strict Global Rate-Limiting",
        type: "CONSERVATIVE",
        impact: "Imposes strict limit of 5 req/sec per IP address across all endpoints.",
        riskReduction: 55, // Reduces risk by 55%
        cost: 20, // Low cost
        userImpact: 75, // Severe impact on legitimate users (75/100)
        logs: [
          "[SYSTEM] Initializing rate-limiting policies...",
          "[SYSTEM] Applying global IP rate limiter: 5 req/s.",
          "[WAF] Rate-limit rules propagated across edge network.",
          "[METRICS] Request volume dropped from 14,200 to 4,500 req/sec.",
          "[WARNING] Legitimate user requests are being throttled. HTTP 429 errors spiking globally."
        ]
      },
      {
        id: "plan_b",
        name: "Plan B: Smart Edge Shielding (AI Recommended)",
        type: "OPTIMAL",
        recommended: true,
        impact: "Deploys Cloudflare Under-Attack JS challenge and dynamically blocks malicious ASNs.",
        riskReduction: 92, // Reduces risk by 92%
        cost: 35, // Medium cost
        userImpact: 10, // Minimal user impact (10/100)
        logs: [
          "[AI] Analyzing subnet request fingerprints...",
          "[AI] Isolated 4 primary malicious Autonomous System Numbers (ASNs).",
          "[WAF] Instantiating challenge challenge-page challenges at DNS level.",
          "[WAF] Blocking identified botnet subnets (ASN-12049, ASN-44390).",
          "[METRICS] Attack traffic drop-off: 98% efficiency.",
          "[SYSTEM] Real-time request volumes normalized to 950 req/sec.",
          "[SUCCESS] Security boundary established. Legitimate users bypass checks."
        ]
      },
      {
        id: "plan_c",
        name: "Plan C: Total Authentication Lockdown",
        type: "AGGRESSIVE",
        impact: "Temporarily disables /api/v1/auth endpoints at the API gateway layer.",
        riskReduction: 100, // Eliminates security risk
        cost: 85, // High operational cost
        userImpact: 100, // Total blockage of all user authentication
        logs: [
          "[GATEWAY] Invoking emergency circuit breaker...",
          "[GATEWAY] API route '/api/v1/auth/*' returning HTTP 503 (Service Unavailable).",
          "[METRICS] Auth endpoints request volume: 0 req/sec.",
          "[SECURITY] Malicious auth flood eliminated. Core servers protected.",
          "[CRITICAL] All user logins disabled. Revenue loss estimated at $8,200/minute."
        ]
      }
    ]
  },
  {
    id: "db_exhaustion",
    title: "Infrastructure Incident: DB Connection Pool Exhaustion",
    severity: "HIGH",
    category: "Infrastructure",
    icon: "database",
    baseRisk: 74,
    metricName: "DB Connection Queue",
    metricUnit: "connections",
    metricNormal: 45,
    metricPeak: 500,
    aiAnalysis: {
      summary: "Database connection pool utilization has reached 100% (500/500). Write-ahead log latency is elevated at 4.2s. Slow queries detected on 'orders' checkout transaction table due to lock contention.",
      confidence: 91.8,
      indicators: [
        { name: "Pool Exhaustion", value: "500 connections active (Max)", status: "critical" },
        { name: "Query Lock Contention", value: "Deadlock on table: orders", status: "critical" },
        { name: "Disk Write Latency", value: "240ms (Normally <10ms)", status: "warning" },
        { name: "API Gateway Timeout", value: "8.4% failed checkout requests", status: "warning" }
      ]
    },
    remediations: [
      {
        id: "plan_a",
        name: "Plan A: Horizontal Replica Autoscaling",
        type: "CONSERVATIVE",
        impact: "Provisions 3 additional read replicas in AWS region. Reroutes select read traffic.",
        riskReduction: 50,
        cost: 80, // High cloud bill cost
        userImpact: 15,
        logs: [
          "[CLOUDWATCH] Initializing database replica provisioning...",
          "[AWS] Spinning up db.r6g.xlarge instances in subnet-a, subnet-b...",
          "[SYSTEM] Wait-time for database spin-up: ~240s.",
          "[REPLICA] Read-replicas online. Sycning binlog state...",
          "[ROUTER] Redirecting non-transactional GET traffic to replicas.",
          "[METRICS] Disk write latency persists, but read pressure is mitigated."
        ]
      },
      {
        id: "plan_b",
        name: "Plan B: Transaction Lock Cleansing & Cache Force (AI Rec)",
        type: "OPTIMAL",
        recommended: true,
        impact: "Kills uncommitted transaction locks, enables query cache, and overrides max pool size.",
        riskReduction: 85,
        cost: 25,
        userImpact: 5,
        logs: [
          "[AI] Scanning active pg_catalog locks...",
          "[AI] Identified rogue query: transaction PID 9924 locked orders for 14.5 minutes.",
          "[DATABASE] Killing connection PID 9924.",
          "[REDIS] Forcing cache hits for global product catalog queries (TTL 300s).",
          "[DATABASE] Dynamic reconfiguration: max_connections bumped from 500 to 750.",
          "[METRICS] DB Connection Queue dropped to 62. Disk latency back to 8ms.",
          "[SUCCESS] DB locks resolved. Queue normalized."
        ]
      },
      {
        id: "plan_c",
        name: "Plan C: Cold Cluster Reboot",
        type: "AGGRESSIVE",
        impact: "Performs immediate force restart of primary PostgreSQL cluster.",
        riskReduction: 95,
        cost: 60,
        userImpact: 90,
        logs: [
          "[OPERATIONS] Triggering hard restart on db-primary cluster...",
          "[DATABASE] Server terminating active TCP connections...",
          "[CRITICAL] Database offline. App displaying 500 error page.",
          "[DATABASE] Initiating crash recovery process (WAL scanning)...",
          "[DATABASE] Database available again. Pool connections: 0/500.",
          "[WARNING] Temp files cleared. Risk of unwritten transaction loss: HIGH."
        ]
      }
    ]
  },
  {
    id: "payment_timeout",
    title: "Operational Incident: Third-Party Payment Gateway Latency",
    severity: "HIGH",
    category: "Operational",
    icon: "credit-card",
    baseRisk: 68,
    metricName: "Gateway Response Latency",
    metricUnit: "ms",
    metricNormal: 180,
    metricPeak: 12500,
    aiAnalysis: {
      summary: "Primary Payment API (Stripe) response times have surged to 12.5 seconds, triggering request timeouts. App transaction abandonment rates have escalated to 72% globally.",
      confidence: 95.2,
      indicators: [
        { name: "Endpoint Response Time", value: "12,500ms (Normally 180ms)", status: "critical" },
        { name: "Transaction Abandonment", value: "72% basket dropoff", status: "critical" },
        { name: "Webhook Delivery Rate", value: "22% success rate", status: "warning" }
      ]
    },
    remediations: [
      {
        id: "plan_a",
        name: "Plan A: Exponential Retry & Alert Mode",
        type: "CONSERVATIVE",
        impact: "Enable 3x retry policy with exponential backoff on client checkout forms.",
        riskReduction: 30,
        cost: 15,
        userImpact: 50, // User experiences slow spinning wheels
        logs: [
          "[GATEWAY] Reconfiguring client retry headers...",
          "[CLIENT] Retry rule set: retry interval = 2^n seconds.",
          "[METRICS] Total checkout wait times increased to 30+ seconds for users.",
          "[SYSTEM] Server connection table filling up due to holding open connection sockets.",
          "[WARNING] High customer complaints. System risk remains elevated."
        ]
      },
      {
        id: "plan_b",
        name: "Plan B: Intelligent Gateway Routing (AI Recommended)",
        type: "OPTIMAL",
        recommended: true,
        impact: "Dynamic failover routing: switches primary transaction endpoint from Stripe to Adyen.",
        riskReduction: 98,
        cost: 20,
        userImpact: 2, // Completely seamless to customers
        logs: [
          "[AI] Analyzing alternative payment gateway API status...",
          "[AI] Verified Adyen Gateway status: HEALTHY (Latency 145ms).",
          "[ROUTER] Changing payment destination config to backup provider.",
          "[SYSTEM] Swapped active API keys and endpoints in middleware container.",
          "[METRICS] Transaction success rate: 99.4%.",
          "[SUCCESS] Gateway latency dropped from 12,500ms to 155ms. Zero downtime."
        ]
      },
      {
        id: "plan_c",
        name: "Plan C: Cash-Only / Offline Purchase Queue",
        type: "AGGRESSIVE",
        impact: "Disables live credit card validation and queues orders to a processing database.",
        riskReduction: 45,
        cost: 90, // Massive risk of fraud / unpaid cards
        userImpact: 40,
        logs: [
          "[CHECKOUT] Entering offline queue mode. Card tokenization skipped.",
          "[DATABASE] Orders saved with status: 'PENDING_OFFLINE_VERIFICATION'.",
          "[METRICS] Latency resolved to 12ms. Users complete checkouts immediately.",
          "[SECURITY] Warning: Orders will be processed when Stripe is online. Fraud exposure is maximum.",
          "[CRITICAL] Risk of financial chargebacks and invalid card losses: VERY HIGH."
        ]
      }
    ]
  }
];
