import { useState, useRef, useEffect, useMemo } from 'react';
import { TrendingDown, Calendar, ExternalLink, ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { formatPrice } from '../lib/priceHistory';

export default function PriceHistoryChart({ data, scheduledPriceChangeDate = null }) {
  const [range, setRange] = useState('all'); // 'all' | '1y' | '6m'
  const [showTable, setShowTable] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const history = data?.history || [];

  // Filtra os pontos de acordo com o intervalo selecionado
  const activePoints = useMemo(() => {
    if (!history.length || range === 'all') return history;

    const lastDate = new Date(history[history.length - 1].date);
    const cutoff = new Date(lastDate);
    if (range === '1y') cutoff.setFullYear(lastDate.getFullYear() - 1);
    if (range === '6m') cutoff.setMonth(lastDate.getMonth() - 6);

    const filtered = history.filter((p) => new Date(p.date) >= cutoff);
    return filtered.length > 1 ? filtered : history;
  }, [history, range]);

  // Renderização do Canvas com DPI escalonado e linha em escada (step-line)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activePoints.length) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = rect.width;
      const height = rect.height;

      if (width === 0 || height === 0) return;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.resetTransform?.() || ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      ctx.clearRect(0, 0, width, height);

      const isCompact = width < 440;
      const padding = isCompact
        ? { top: 18, right: 12, bottom: 24, left: 50 }
        : { top: 22, right: 20, bottom: 28, left: 62 };
      const chartW = width - padding.left - padding.right;
      const chartH = height - padding.top - padding.bottom;

      if (chartW <= 0 || chartH <= 0) return;

      const prices = activePoints.map((p) => p.price);
      const minP = Math.max(0, Math.min(...prices) * 0.9);
      const maxP = Math.max(...prices) * 1.05 || 100;
      const priceRange = maxP - minP || 1;

      const getX = (idx) => padding.left + (idx / (activePoints.length - 1 || 1)) * chartW;
      const getY = (price) => padding.top + chartH - ((price - minP) / priceRange) * chartH;

      // 1. Linhas de grade e valores no eixo Y
      const steps = 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = isCompact ? '10px monospace' : '11px monospace';
      ctx.textAlign = 'right';

      for (let i = 0; i <= steps; i++) {
        const val = minP + (priceRange * i) / steps;
        const y = padding.top + chartH - (chartH * i) / steps;

        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(padding.left + chartW, y);
        ctx.stroke();

        ctx.fillText(`R$ ${Math.round(val)}`, padding.left - 6, y + 4);
      }

      // 2. Área sombreada verde suave sob a curva
      const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
      grad.addColorStop(0, 'rgba(74, 222, 128, 0.16)');
      grad.addColorStop(1, 'rgba(74, 222, 128, 0.0)');

      ctx.beginPath();
      ctx.moveTo(getX(0), getY(activePoints[0].price));
      for (let i = 1; i < activePoints.length; i++) {
        const currX = getX(i);
        const currY = getY(activePoints[i].price);
        ctx.lineTo(currX, getY(activePoints[i - 1].price));
        ctx.lineTo(currX, currY);
      }
      ctx.lineTo(padding.left + chartW, padding.top + chartH);
      ctx.lineTo(padding.left, padding.top + chartH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // 3. Linha em degraus (Step Line) principal
      ctx.beginPath();
      ctx.moveTo(getX(0), getY(activePoints[0].price));
      for (let i = 1; i < activePoints.length; i++) {
        const currX = getX(i);
        const currY = getY(activePoints[i].price);
        ctx.lineTo(currX, getY(activePoints[i - 1].price));
        ctx.lineTo(currX, currY);
      }
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 4. Linha pontilhada discreta do menor preço histórico
      if (data.lowestPrice != null && data.lowestPrice >= minP && data.lowestPrice <= maxP) {
        const lowY = getY(data.lowestPrice);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(padding.left, lowY);
        ctx.lineTo(padding.left + chartW, lowY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 5. Rótulos das datas no eixo X
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(formatDateShort(activePoints[0].date), padding.left, padding.top + chartH + 20);

      ctx.textAlign = 'right';
      ctx.fillText(formatDateShort(activePoints[activePoints.length - 1].date), padding.left + chartW, padding.top + chartH + 20);

      // 6. Indicador de Hover
      if (hoveredPoint) {
        const ptX = getX(hoveredPoint.index);
        const ptY = getY(hoveredPoint.price);

        // Linha vertical guia
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(ptX, padding.top);
        ctx.lineTo(ptX, padding.top + chartH);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ponto verde destacado
        ctx.beginPath();
        ctx.arc(ptX, ptY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#4ade80';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }
    };

    render();

    const resizeObserver = new ResizeObserver(() => {
      animationFrameId = requestAnimationFrame(render);
    });
    resizeObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [activePoints, data.lowestPrice, hoveredPoint]);

  // Manipulador de mouse e toque no canvas
  const updateHoverFromClientCoords = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || !activePoints.length) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = clientX - rect.left;
    const isCompact = rect.width < 440;
    const padding = isCompact ? { left: 50, right: 12 } : { left: 62, right: 20 };
    const chartW = rect.width - padding.left - padding.right;

    if (mouseX >= padding.left && mouseX <= padding.left + chartW) {
      const ratio = (mouseX - padding.left) / chartW;
      const targetIdx = Math.min(
        activePoints.length - 1,
        Math.max(0, Math.round(ratio * (activePoints.length - 1)))
      );
      const point = activePoints[targetIdx];
      const ptX = padding.left + (targetIdx / (activePoints.length - 1 || 1)) * chartW;

      setHoveredPoint({
        index: targetIdx,
        price: point.price,
        date: point.date,
        x: ptX,
        y: clientY - rect.top,
      });
    } else {
      setHoveredPoint(null);
    }
  };

  const handleMouseMove = (e) => {
    updateHoverFromClientCoords(e.clientX, e.clientY);
  };

  const handleTouchMove = (e) => {
    if (e.touches && e.touches.length > 0) {
      const touch = e.touches[0];
      updateHoverFromClientCoords(touch.clientX, touch.clientY);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  if (!history.length) return null;

  return (
    <div
      ref={containerRef}
      className="liquid-glass rounded-2xl p-4 sm:p-5"
    >
      {/* Topo do gráfico: título, fonte e botões de filtro */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
        <div className="flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-white/55" />
          <h3 className="font-display text-sm font-semibold tracking-tight text-white sm:text-base">
            Histórico de Preços
          </h3>
          <span className="hidden text-xs text-white/35 sm:inline">
            · {data.storeName || 'Microsoft Store'}
          </span>
        </div>

        {/* Filtros de período estilo Liquid Glass */}
        <div className="liquid-pill-bar flex items-center gap-0.5 rounded-full p-0.5">
          {[
            { id: 'all', label: 'Tudo' },
            { id: '1y', label: '1 Ano' },
            { id: '6m', label: '6 Meses' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setRange(btn.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                range === btn.id
                  ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-white/50 hover:text-white/85'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Linha de status / tooltip superior */}
      <div className="flex min-h-[22px] items-center justify-between pb-1 pt-2.5 text-xs">
        {hoveredPoint ? (
          <div className="flex items-center gap-2 font-mono text-white/80">
            <Calendar className="h-3.5 w-3.5 text-xbox-neon" />
            <span>{formatDateFull(hoveredPoint.date)}</span>
            <span className="text-white/30">·</span>
            <span className="font-semibold text-white">{formatPrice(hoveredPoint.price)}</span>
          </div>
        ) : (
          <div className="text-[11px] text-white/35">
            Passe o mouse ou toque para inspecionar
          </div>
        )}

        {data.lowestPrice != null && (
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-white/50">
            <span className="inline-block h-1.5 w-3 border-b border-dashed border-white/35"></span>
            <span>Menor: <strong className="font-medium text-white/80">{formatPrice(data.lowestPrice)}</strong></span>
          </div>
        )}
      </div>

      {/* Canvas do Gráfico */}
      <div className="relative mt-1.5 h-44 w-full overflow-hidden rounded-xl border border-white/[0.05] bg-black/20 sm:h-60">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseLeave}
          className="block h-full w-full cursor-crosshair"
        />

        {/* Tooltip flutuante */}
        {hoveredPoint && (
          <div
            className="liquid-glass pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full transform rounded-xl px-3 py-1.5 text-center text-xs transition-all duration-75"
            style={{
              left: `${hoveredPoint.x}px`,
              top: `${Math.max(30, hoveredPoint.y - 12)}px`,
            }}
          >
            <div className="text-xs font-bold text-white">{formatPrice(hoveredPoint.price)}</div>
            <div className="font-mono text-[10px] text-white/50">{formatDateShort(hoveredPoint.date)}</div>
          </div>
        )}
      </div>

      {/* Rodapé com botão de histórico tabular e link Deku Deals */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        {data.recentChanges && data.recentChanges.length > 0 && (
          <button
            onClick={() => setShowTable((v) => !v)}
            className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-white/65 transition hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
          >
            {showTable ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>Tabela de alterações ({data.recentChanges.length})</span>
          </button>
        )}

        {data.sourceUrl && (
          <a
            href={data.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-white/40 transition hover:text-white/75"
          >
            <span>Ver no Deku Deals</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Tabela de alterações recentes */}
      {showTable && data.recentChanges && data.recentChanges.length > 0 && (
        <div className="liquid-glass-subtle mt-3 overflow-hidden rounded-xl">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.02] text-white/45">
                <th className="px-3.5 py-2 font-medium">Data</th>
                <th className="px-3.5 py-2 font-medium">Preço</th>
                <th className="px-3.5 py-2 font-medium">Variação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {data.recentChanges.map((c, i) => (
                <tr key={i} className="hover:bg-white/[0.02]">
                  <td className="px-3.5 py-2 font-mono text-white/65">{formatDateFull(c.date)}</td>
                  <td className="px-3.5 py-2 font-semibold text-white/90">{formatPrice(c.price)}</td>
                  <td
                    className={`px-3.5 py-2 font-mono font-medium ${
                      c.diff < 0
                        ? 'text-xbox-neon'
                        : c.diff > 0
                        ? 'text-rose-400/90'
                        : 'text-white/35'
                    }`}
                  >
                    {c.diff > 0 ? '+' : ''}
                    {c.diff !== 0 ? formatPrice(c.diff) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Aviso discreto de possível promoção / mudança de preço agendada na Microsoft Store */}
      {scheduledPriceChangeDate && (
        <div
          className="mt-3.5 flex items-start gap-2 border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-white/55"
          title="A janela do preço atual na Microsoft Store encerra nessa data, o que normalmente indica o início de uma nova oferta ou ajuste de valor."
        >
          <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-xbox-neon/80" />
          <span>
            Possível promoção ou mudança de preço prevista para{' '}
            <strong className="font-medium text-white/85">
              {formatScheduledDate(scheduledPriceChangeDate)}
            </strong>
            . Se não tiver pressa, vale aguardar antes de comprar.
          </span>
        </div>
      )}
    </div>
  );
}

function formatScheduledDate(date) {
  if (!date) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function formatDateFull(dateStr) {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-');
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}
