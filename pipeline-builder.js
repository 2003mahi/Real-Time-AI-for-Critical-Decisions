// pipeline-builder.js - Interactive HTML5 Canvas Flow Builder for AI Routing

export class PipelineBuilder {
  constructor(canvasId, onNodeSelected) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    this.onNodeSelected = onNodeSelected;

    this.nodes = [
      { id: "ingest", x: 60, y: 120, w: 100, h: 50, label: "Stream Ingest", type: "source", active: true },
      { id: "filter", x: 200, y: 120, w: 100, h: 50, label: "Anomaly Filter", type: "filter", active: true },
      { id: "ai_eval", x: 340, y: 120, w: 100, h: 50, label: "AI Core Eval", type: "ai", active: true },
      { id: "slack_alert", x: 480, y: 60, w: 100, h: 50, label: "Slack / PagerDuty", type: "action", active: true },
      { id: "auto_action", x: 480, y: 180, w: 100, h: 50, label: "Auto Mitigate", type: "action", active: true }
    ];

    this.connections = [
      { from: "ingest", to: "filter" },
      { from: "filter", to: "ai_eval" },
      { from: "ai_eval", to: "slack_alert" },
      { from: "ai_eval", to: "auto_action" }
    ];

    this.particles = [];
    this.selectedNode = null;
    this.draggedNode = null;
    this.dragOffset = { x: 0, y: 0 };
    
    // Set proper DPI scaling
    this.resize();
    window.addEventListener("resize", () => this.resize());

    // Mouse handlers
    this.canvas.addEventListener("mousedown", (e) => this.handleMouseDown(e));
    this.canvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
    this.canvas.addEventListener("mouseup", () => this.handleMouseUp());
    this.canvas.addEventListener("mouseleave", () => this.handleMouseUp());

    // Start loop
    this.animate();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    this.width = rect.width;
    this.height = rect.height;
  }

  getMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  handleMouseDown(e) {
    const pos = this.getMousePos(e);
    let hitNode = null;

    // Check hit test starting from top layers (reverse order)
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      if (pos.x >= node.x && pos.x <= node.x + node.w &&
          pos.y >= node.y && pos.y <= node.y + node.h) {
        hitNode = node;
        break;
      }
    }

    if (hitNode) {
      // Toggle button hit test (top right of node)
      const toggleMargin = 12;
      const toggleX = hitNode.x + hitNode.w - toggleMargin;
      const toggleY = hitNode.y + toggleMargin;
      const dist = Math.hypot(pos.x - toggleX, pos.y - toggleY);

      if (dist < 10) {
        hitNode.active = !hitNode.active;
        this.triggerSound("click-high");
      } else {
        this.selectedNode = hitNode;
        this.draggedNode = hitNode;
        this.dragOffset.x = pos.x - hitNode.x;
        this.dragOffset.y = pos.y - hitNode.y;
        this.triggerSound("click-low");
        if (this.onNodeSelected) {
          this.onNodeSelected(hitNode);
        }
      }
    } else {
      this.selectedNode = null;
      if (this.onNodeSelected) this.onNodeSelected(null);
    }
  }

  handleMouseMove(e) {
    const pos = this.getMousePos(e);

    if (this.draggedNode) {
      // Keep inside bounds
      this.draggedNode.x = Math.max(10, Math.min(this.width - this.draggedNode.w - 10, pos.x - this.dragOffset.x));
      this.draggedNode.y = Math.max(10, Math.min(this.height - this.draggedNode.h - 10, pos.y - this.dragOffset.y));
    }

    // Change cursor on hover
    let isHovering = false;
    for (const node of this.nodes) {
      if (pos.x >= node.x && pos.x <= node.x + node.w &&
          pos.y >= node.y && pos.y <= node.y + node.h) {
        isHovering = true;
        break;
      }
    }
    this.canvas.style.cursor = isHovering ? "pointer" : "default";
  }

  handleMouseUp() {
    this.draggedNode = null;
  }

  triggerSound(type) {
    // Custom audio event triggered from canvas
    const event = new CustomEvent("play-sound", { detail: { type } });
    window.dispatchEvent(event);
  }

  spawnParticle() {
    // Create new data pulse starting at ingest node
    const ingest = this.nodes.find(n => n.id === "ingest");
    if (ingest && ingest.active) {
      this.particles.push({
        nodeId: "ingest",
        connIndex: 0,
        progress: 0,
        speed: 0.015 + Math.random() * 0.01,
        size: 3 + Math.random() * 2
      });
    }
  }

  updateParticles() {
    // Periodically spawn
    if (Math.random() < 0.05 && this.particles.length < 25) {
      this.spawnParticle();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.progress += p.speed;

      if (p.progress >= 1.0) {
        // Complete current segment, find next routes
        const currentNode = this.nodes.find(n => n.id === p.nodeId);
        if (!currentNode || !currentNode.active) {
          this.particles.splice(i, 1);
          continue;
        }

        // Find connections leaving current node
        const nextConns = this.connections.filter(c => c.from === p.nodeId);
        
        if (nextConns.length > 0) {
          // branch or choose connection
          const selectConn = nextConns[Math.floor(Math.random() * nextConns.length)];
          const targetNode = this.nodes.find(n => n.id === selectConn.to);
          
          if (targetNode && targetNode.active) {
            p.nodeId = selectConn.to;
            p.progress = 0;
            p.speed = 0.015 + Math.random() * 0.01;
          } else {
            this.particles.splice(i, 1);
          }
        } else {
          // Terminal node reached
          this.particles.splice(i, 1);
        }
      }
    }
  }

  drawGrid() {
    this.ctx.strokeStyle = "#171d31";
    this.ctx.lineWidth = 1;
    const size = 20;

    for (let x = 0; x < this.width; x += size) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }

    for (let y = 0; y < this.height; y += size) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
  }

  drawConnections() {
    this.ctx.lineWidth = 2;

    for (const conn of this.connections) {
      const fromNode = this.nodes.find(n => n.id === conn.from);
      const toNode = this.nodes.find(n => n.id === conn.to);

      if (!fromNode || !toNode) continue;

      const activeColor = (fromNode.active && toNode.active) ? "#38bdf8" : "#334155";
      this.ctx.strokeStyle = activeColor;
      
      this.ctx.beginPath();
      const startX = fromNode.x + fromNode.w;
      const startY = fromNode.y + fromNode.h / 2;
      const endX = toNode.x;
      const endY = toNode.y + toNode.h / 2;
      
      // Draw bezier curve for smooth flowchart lines
      const controlX1 = startX + (endX - startX) / 2;
      const controlY1 = startY;
      const controlX2 = startX + (endX - startX) / 2;
      const controlY2 = endY;

      this.ctx.moveTo(startX, startY);
      this.ctx.bezierCurveTo(controlX1, controlY1, controlX2, controlY2, endX, endY);
      this.ctx.stroke();
    }
  }

  drawParticles() {
    this.ctx.fillStyle = "#34d399";
    for (const p of this.particles) {
      // Find current connection coordinate
      const currentNode = this.nodes.find(n => n.id === p.nodeId);
      if (!currentNode) continue;

      // Find connection path
      const activeConns = this.connections.filter(c => c.from === p.nodeId);
      if (activeConns.length === 0) continue;

      // Draw particle on the curve
      // For simplicity, we interpolate based on the first matches
      const conn = activeConns[0]; // standard link
      const toNode = this.nodes.find(n => n.id === conn.to);
      if (!toNode) continue;

      const startX = currentNode.x + currentNode.w;
      const startY = currentNode.y + currentNode.h / 2;
      const endX = toNode.x;
      const endY = toNode.y + toNode.h / 2;

      const cp1x = startX + (endX - startX) / 2;
      const cp1y = startY;
      const cp2x = startX + (endX - startX) / 2;
      const cp2y = endY;

      const t = p.progress;
      // Cubic bezier formula:
      // B(t) = (1-t)^3*P0 + 3(1-t)^2*t*P1 + 3(1-t)*t^2*P2 + t^3*P3
      const x = Math.pow(1 - t, 3) * startX + 
                3 * Math.pow(1 - t, 2) * t * cp1x + 
                3 * (1 - t) * Math.pow(t, 2) * cp2x + 
                Math.pow(t, 3) * endX;
                
      const y = Math.pow(1 - t, 3) * startY + 
                3 * Math.pow(1 - t, 2) * t * cp1y + 
                3 * (1 - t) * Math.pow(t, 2) * cp2y + 
                Math.pow(t, 3) * endY;

      this.ctx.shadowColor = "#34d399";
      this.ctx.shadowBlur = 8;
      this.ctx.beginPath();
      this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0; // reset
    }
  }

  drawNodes() {
    for (const node of this.nodes) {
      const isSelected = this.selectedNode && this.selectedNode.id === node.id;
      
      // Node Container Glow
      if (isSelected) {
        this.ctx.shadowColor = "#a78bfa";
        this.ctx.shadowBlur = 12;
      } else if (node.active) {
        this.ctx.shadowColor = node.type === "ai" ? "#c084fc" : "#38bdf8";
        this.ctx.shadowBlur = 4;
      } else {
        this.ctx.shadowBlur = 0;
      }

      // Background
      const gradient = this.ctx.createLinearGradient(node.x, node.y, node.x, node.y + node.h);
      if (!node.active) {
        gradient.addColorStop(0, "#111827");
        gradient.addColorStop(1, "#1f2937");
      } else if (node.type === "ai") {
        gradient.addColorStop(0, "#1e1b4b");
        gradient.addColorStop(1, "#311042");
      } else {
        gradient.addColorStop(0, "#0f172a");
        gradient.addColorStop(1, "#1e293b");
      }

      this.ctx.fillStyle = gradient;
      this.ctx.lineWidth = isSelected ? 2 : 1;
      this.ctx.strokeStyle = isSelected 
        ? "#c084fc" 
        : (node.active ? (node.type === "ai" ? "#818cf8" : "#38bdf8") : "#4b5563");

      // Draw rounded rectangle
      const radius = 6;
      this.ctx.beginPath();
      this.ctx.moveTo(node.x + radius, node.y);
      this.ctx.lineTo(node.x + node.w - radius, node.y);
      this.ctx.quadraticCurveTo(node.x + node.w, node.y, node.x + node.w, node.y + radius);
      this.ctx.lineTo(node.x + node.w, node.y + node.h - radius);
      this.ctx.quadraticCurveTo(node.x + node.w, node.y + node.h, node.x + node.w - radius, node.y + node.h);
      this.ctx.lineTo(node.x + radius, node.y + node.h);
      this.ctx.quadraticCurveTo(node.x, node.y + node.h, node.x, node.y + node.h - radius);
      this.ctx.lineTo(node.x, node.y + radius);
      this.ctx.quadraticCurveTo(node.x, node.y, node.x + radius, node.y);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.shadowBlur = 0; // reset

      // Draw Type Pill/Indicator
      this.ctx.fillStyle = node.active 
        ? (node.type === "ai" ? "#a855f7" : "#0ea5e9") 
        : "#6b7280";
      this.ctx.beginPath();
      this.ctx.arc(node.x + 12, node.y + 16, 4, 0, Math.PI * 2);
      this.ctx.fill();

      // Node Label text
      this.ctx.fillStyle = node.active ? "#f8fafc" : "#9ca3af";
      this.ctx.font = "bold 11px sans-serif";
      this.ctx.textAlign = "left";
      this.ctx.fillText(node.label, node.x + 22, node.y + 20);

      // Node Metadata/Subtext
      this.ctx.fillStyle = node.active ? "#94a3b8" : "#6b7280";
      this.ctx.font = "9px monospace";
      let statusText = node.active ? "STATUS: OK" : "BYPASSED";
      if (node.type === "ai" && node.active) statusText = "AI ACTIVE";
      this.ctx.fillText(statusText, node.x + 12, node.y + 38);

      // Active/Inactive Toggle Button (Draw circle with smaller dot inside)
      const toggleMargin = 12;
      const toggleX = node.x + node.w - toggleMargin;
      const toggleY = node.y + toggleMargin;

      this.ctx.strokeStyle = node.active ? "#10b981" : "#ef4444";
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.arc(toggleX, toggleY, 5, 0, Math.PI * 2);
      this.ctx.stroke();

      if (node.active) {
        this.ctx.fillStyle = "#10b981";
        this.ctx.beginPath();
        this.ctx.arc(toggleX, toggleY, 2.5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    this.drawGrid();
    this.drawConnections();
    this.updateParticles();
    this.drawParticles();
    this.drawNodes();

    requestAnimationFrame(() => this.animate());
  }
}
