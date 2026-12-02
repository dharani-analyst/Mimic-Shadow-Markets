(function (global) {
  'use strict';

  const ITEMS = global.GameItems;

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.tileSize = 56;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    }

    resize(cols, rows) {
      const wrap = this.canvas.parentElement;
      const availW = Math.max(320, (wrap ? wrap.clientWidth : 800) - 18);
      const availH = Math.max(240, (wrap ? wrap.clientHeight : 560) - 18);
      const tile = Math.max(32, Math.min(68, Math.floor(Math.min(availW / cols, availH / rows))));
      this.tileSize = tile;

      const logicalW = cols * tile;
      const logicalH = rows * tile;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(logicalW * this.dpr);
      this.canvas.height = Math.floor(logicalH * this.dpr);
      this.canvas.style.width = `${logicalW}px`;
      this.canvas.style.height = `${logicalH}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(state, nowSec) {
      const ctx = this.ctx;
      const T = this.tileSize;
      const { level, cols, rows } = state;
      const W = cols * T;
      const H = rows * T;

      ctx.clearRect(0, 0, W, H);

      // 1. Floor tiles + global lighting ambience
      const isGlobalShadow = state.globalLight === 'shadowlight';
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const tile = state.grid[y][x];
          const px = x * T;
          const py = y * T;
          const checker = (x + y) % 2 === 0;

          if (tile === '#') {
            ctx.fillStyle = '#141a2b';
            ctx.fillRect(px, py, T, T);
            ctx.fillStyle = '#1e2740';
            drawRoundedRect(ctx, px + 2, py + 2, T - 4, T - 4, 6);
            ctx.fill();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else {
            const tileLight = state.getTileLight(x, y);
            if (tileLight === 'daylight') {
              ctx.fillStyle = checker ? '#252438' : '#29283e';
            } else {
              ctx.fillStyle = checker ? '#16172d' : '#191a33';
            }
            ctx.fillRect(px, py, T, T);

            ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);

            if (tile === 'C') {
              this.drawCrate(ctx, px, py, T);
            }
          }
        }
      }

      // 2. Lighting zone overlays & borders
      for (const z of level.lighting.zones) {
        const zx = z.x1 * T;
        const zy = z.y1 * T;
        const zw = (z.x2 - z.x1 + 1) * T;
        const zh = (z.y2 - z.y1 + 1) * T;
        const isSun = z.light === 'daylight';
        ctx.fillStyle = isSun ? 'rgba(251, 191, 36, 0.09)' : 'rgba(99, 102, 241, 0.14)';
        ctx.fillRect(zx, zy, zw, zh);
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = isSun ? 'rgba(251, 191, 36, 0.5)' : 'rgba(168, 85, 247, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(zx + 2, zy + 2, zw - 4, zh - 4);
        ctx.restore();

        ctx.font = `700 ${Math.max(10, Math.round(T * 0.21))}px "Segoe UI", sans-serif`;
        ctx.fillStyle = isSun ? 'rgba(253, 224, 71, 0.85)' : 'rgba(216, 180, 254, 0.9)';
        ctx.textAlign = 'left';
        ctx.fillText((isSun ? '☀ ' : '☾ ') + z.label, zx + 6, zy + Math.max(13, T * 0.28));
      }

      // Subtle global atmospheric tint for cycling levels
      if (level.lighting.mode === 'cycle') {
        ctx.fillStyle = isGlobalShadow ? 'rgba(56, 32, 110, 0.16)' : 'rgba(251, 191, 36, 0.05)';
        ctx.fillRect(0, 0, W, H);
      }

      // 3. Step hints (floor rhythm dots)
      for (const hint of level.stepHints || []) {
        const cx = hint.x * T + T / 2;
        const cy = hint.y * T + T / 2;
        ctx.fillStyle = 'rgba(216, 180, 254, 0.22)';
        ctx.beginPath();
        ctx.arc(cx, cy, T * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Conduit lines linking switches -> gates
      for (const sw of state.switches) {
        const gate = state.gates.find((g) => g.id === sw.targetGate);
        if (!gate) continue;
        ctx.save();
        ctx.strokeStyle = hexToRgba(sw.color, gate.open ? 0.45 : 0.22);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sw.x * T + T / 2, sw.y * T + T / 2);
        ctx.lineTo(gate.x * T + T / 2, gate.y * T + T / 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Patrol tracks for moving blockers
      for (const b of state.blockers) {
        const a = b.waypoints[0];
        const c = b.waypoints[b.waypoints.length - 1];
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
        ctx.lineWidth = Math.max(3, T * 0.1);
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x * T + T / 2, a.y * T + T / 2);
        ctx.lineTo(c.x * T + T / 2, c.y * T + T / 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Switches & Pressure Plates
      for (const sw of state.switches) {
        this.drawSwitch(ctx, sw, T, nowSec);
      }

      // 7. Gates / Doors
      for (const gate of state.gates) {
        this.drawGate(ctx, gate, T);
      }

      // 8. Supply Stalls
      for (const stall of state.level.stalls) {
        this.drawStall(ctx, stall, T, nowSec);
      }

      // 9. Customers
      for (const cust of state.customers) {
        const effLight = state.getTileLight(cust.x, cust.y);
        this.drawCustomer(ctx, cust, effLight, T, nowSec);
      }

      // 10. Shadow Trail Tether
      this.drawShadowTrail(ctx, state, T, nowSec);

      // 11. Shadow Entity
      this.drawShadow(ctx, state, T, nowSec);

      // 12. Moving Blockers (Patrol Carts)
      for (const b of state.blockers) {
        this.drawBlocker(ctx, b, T, nowSec);
      }

      // 13. Player Courier
      this.drawPlayer(ctx, state, T, nowSec);

      // 14. Floating Popups
      for (const pop of state.popups) {
        const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
        const rise = (1 - alpha) * 24;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${Math.max(12, Math.round(T * 0.25))}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(pop.text, pop.x * T + T / 2 + 1, pop.y * T - rise + 1);
        ctx.fillStyle = pop.color || '#f8fafc';
        ctx.fillText(pop.text, pop.x * T + T / 2, pop.y * T - rise);
        ctx.restore();
      }
    }

    drawCrate(ctx, px, py, T) {
      const m = T * 0.12;
      ctx.fillStyle = '#78350f';
      drawRoundedRect(ctx, px + m, py + m, T - m * 2, T - m * 2, 6);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px + m + 4, py + m + 4);
      ctx.lineTo(px + T - m - 4, py + T - m - 4);
      ctx.moveTo(px + T - m - 4, py + m + 4);
      ctx.lineTo(px + m + 4, py + T - m - 4);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    drawSwitch(ctx, sw, T, nowSec) {
      const px = sw.x * T;
      const py = sw.y * T;
      const cx = px + T / 2;
      const cy = py + T / 2;
      const pulse = 0.75 + 0.25 * Math.sin(nowSec * 4);

      ctx.save();
      ctx.fillStyle = hexToRgba(sw.color, sw.pressed ? 0.38 : 0.16 * pulse);
      drawRoundedRect(ctx, px + T * 0.16, py + T * 0.16, T * 0.68, T * 0.68, 8);
      ctx.fill();
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.pressed ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = sw.pressed ? '#ffffff' : sw.color;
      ctx.font = `700 ${Math.round(T * 0.28)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const icon = sw.kind === 'toggle' ? '★' : sw.kind === 'twin' ? '◈' : sw.kind === 'echo' ? '◉' : '◆';
      ctx.fillText(icon, cx, cy + 1);
      ctx.restore();
    }

    drawGate(ctx, gate, T) {
      const px = gate.x * T;
      const py = gate.y * T;
      ctx.save();
      if (gate.open) {
        ctx.fillStyle = hexToRgba(gate.color, 0.1);
        ctx.fillRect(px + 4, py + 4, T - 8, T - 8);
        ctx.strokeStyle = hexToRgba(gate.color, 0.45);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 5, py + 5, T - 10, T - 10);
      } else {
        ctx.fillStyle = hexToRgba(gate.color, 0.28);
        drawRoundedRect(ctx, px + 4, py + 4, T - 8, T - 8, 7);
        ctx.fill();
        ctx.strokeStyle = gate.color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Gate bars
        ctx.beginPath();
        for (let i = 1; i <= 3; i += 1) {
          const bx = px + (T * i) / 4;
          ctx.moveTo(bx, py + 8);
          ctx.lineTo(bx, py + T - 8);
        }
        ctx.strokeStyle = hexToRgba('#ffffff', 0.55);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawStall(ctx, stall, T, nowSec) {
      const item = ITEMS[stall.item];
      const cx = stall.x * T + T / 2;
      const cy = stall.y * T + T / 2;
      const bob = Math.sin(nowSec * 3.2 + stall.x) * 2.2;

      ctx.save();
      // Pedestal rug
      ctx.fillStyle = item.bg;
      drawRoundedRect(ctx, stall.x * T + T * 0.14, stall.y * T + T * 0.14, T * 0.72, T * 0.72, 10);
      ctx.fill();
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Floating item badge
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy + bob, T * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = item.color;
      ctx.font = `700 ${Math.round(T * 0.3)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.symbol, cx, cy + bob + 1);
      ctx.restore();
    }

    drawCustomer(ctx, cust, effLight, T, nowSec) {
      const cx = cust.x * T + T / 2;
      const cy = cust.y * T + T / 2;
      const reqItem = ITEMS[cust.requires[effLight]];
      const bob = Math.sin(nowSec * 2.6 + cust.y) * 1.6;

      ctx.save();
      // Booth mat
      ctx.fillStyle = cust.delivered ? 'rgba(52, 211, 153, 0.22)' : 'rgba(248, 250, 252, 0.08)';
      drawRoundedRect(ctx, cust.x * T + 5, cust.y * T + 5, T - 10, T - 10, 9);
      ctx.fill();
      ctx.strokeStyle = cust.delivered ? '#34d399' : 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Merchant figure
      ctx.fillStyle = cust.delivered ? '#10b981' : '#334155';
      ctx.beginPath();
      ctx.arc(cx, cy + 4 + bob * 0.4, T * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Name tag
      ctx.font = `700 ${Math.max(9, Math.round(T * 0.19))}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(cust.name, cx, cust.y * T + T - 4);

      // Requirement Speech Bubble (above)
      if (cust.delivered) {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(cx, cy - T * 0.34, T * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#052e16';
        ctx.font = `800 ${Math.round(T * 0.22)}px "Segoe UI", sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', cx, cy - T * 0.33);
      } else {
        const bw = T * 0.72;
        const bh = T * 0.36;
        const bx = cx - bw / 2;
        const by = cust.y * T - bh * 0.45 + bob;
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, bx, by, bw, bh, 7);
        ctx.fill();
        ctx.strokeStyle = reqItem.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = reqItem.color;
        ctx.font = `700 ${Math.round(T * 0.23)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${reqItem.symbol} ${reqItem.short}`, cx, by + bh / 2 + 1);
      }
      ctx.restore();
    }

    drawShadowTrail(ctx, state, T) {
      const trail = state.getShadowTrail();
      if (trail.length < 2) return;

      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.48)';
      ctx.lineWidth = Math.max(2.5, T * 0.08);
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      trail.forEach((pt, idx) => {
        const px = pt.x * T + T / 2;
        const py = pt.y * T + T / 2;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Footprint nodes along trail
      trail.slice(1, -1).forEach((pt, idx) => {
        ctx.fillStyle = `rgba(192, 132, 252, ${0.25 + idx * 0.08})`;
        ctx.beginPath();
        ctx.arc(pt.x * T + T / 2, pt.y * T + T / 2, T * 0.09, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawShadow(ctx, state, T, nowSec) {
      const sh = state.shadow;
      const cx = sh.drawX * T + T / 2;
      const cy = sh.drawY * T + T / 2;
      const pulse = 1 + 0.08 * Math.sin(nowSec * 5);

      ctx.save();
      // Outer aura
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, T * 0.45);
      grad.addColorStop(0, sh.active ? 'rgba(168, 85, 247, 0.55)' : 'rgba(148, 163, 184, 0.25)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, T * 0.45 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Shadow body
      ctx.globalAlpha = sh.active ? 0.88 : 0.45;
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.arc(cx, cy, T * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sh.active ? '#c084fc' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing spectral eyes
      ctx.fillStyle = sh.active ? '#f0abfc' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx - T * 0.08, cy - T * 0.03, T * 0.045, 0, Math.PI * 2);
      ctx.arc(cx + T * 0.08, cy - T * 0.03, T * 0.045, 0, Math.PI * 2);
      ctx.fill();

      if (!sh.active) {
        const rem = Math.max(0, state.level.shadowDelay - (state.history.length - 1));
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#e9d5ff';
        ctx.font = `700 ${Math.round(T * 0.2)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`-${rem}`, cx, cy + T * 0.42);
      }
      ctx.restore();
    }

    drawBlocker(ctx, b, T, nowSec) {
      const cx = b.drawX * T + T / 2;
      const cy = b.drawY * T + T / 2;

      ctx.save();
      // Danger halo
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, T * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Patrol cart body
      const w = T * 0.62;
      const h = T * 0.56;
      ctx.fillStyle = '#9f1239';
      drawRoundedRect(ctx, cx - w / 2, cy - h / 2, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Spinning warning core
      ctx.translate(cx, cy);
      ctx.rotate(nowSec * 3.5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-T * 0.1, -T * 0.1, T * 0.2, T * 0.2);
      ctx.restore();
    }

    drawPlayer(ctx, state, T, nowSec) {
      const pl = state.player;
      const cx = pl.drawX * T + T / 2;
      const cy = pl.drawY * T + T / 2;

      ctx.save();
      // Warm lantern glow
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, T * 0.52);
      grad.addColorStop(0, pl.hitFlash > 0 ? 'rgba(251, 113, 133, 0.65)' : 'rgba(251, 191, 36, 0.36)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, T * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Player courier body
      ctx.fillStyle = pl.hitFlash > 0 ? '#fb7185' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, T * 0.29, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Directional visor
      const ex = cx + pl.dirX * T * 0.08;
      const ey = cy + pl.dirY * T * 0.08;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex - T * 0.07, ey - T * 0.02, T * 0.042, 0, Math.PI * 2);
      ctx.arc(ex + T * 0.07, ey - T * 0.02, T * 0.042, 0, Math.PI * 2);
      ctx.fill();

      // Carried item above player
      if (pl.carrying) {
        const item = ITEMS[pl.carrying];
        const bob = Math.sin(nowSec * 4.5) * 2;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, cy - T * 0.4 + bob, T * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = item.color;
        ctx.font = `700 ${Math.round(T * 0.2)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.symbol, cx, cy - T * 0.39 + bob);
      }
      ctx.restore();
    }
  }

  global.GameRenderer = GameRenderer;
})(window);
