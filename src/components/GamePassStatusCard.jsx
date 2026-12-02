import { useEffect, useState } from 'react';
import { Gamepad2, LogOut } from 'lucide-react';

const dateFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const timeFmt = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

const pad = (n) => String(n).padStart(2, '0');

function useNow(enabled) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [enabled]);
  return now;
}

/**
 * Card exibido abaixo de "Já disponível" / "Disponível em" na página do jogo.
 * Mostra se o jogo está chegando ao Game Pass (gradiente verde suave) ou saindo do catálogo
 * (gradiente vermelho suave). Para jogos que já lançaram no passado, exibe o contador regressivo;
 * para lançamentos futuros (Day One), exibe apenas o aviso sem duplicar o contador na tela.
 */
export default function GamePassStatusCard({
  statusInfo,
  releaseDate,
  releaseTba = false,
  isReleased = false,
}) {
  const status = statusInfo?.status || null; // 'coming' | 'leaving'
  const gpDate = statusInfo?.date || null;

  const isLeaving = status === 'leaving';
  const isComing = status === 'coming';

  // Só ativa o contador regressivo quando o jogo já lançou no passado (não há contador acima)
  const shouldTick = Boolean((isLeaving || isComing) && isReleased && gpDate);
  const now = useNow(shouldTick);

  if (!isLeaving && !isComing) return null;

  const diff = gpDate ? gpDate.getTime() - now : null;
  const showCountdown = Boolean(shouldTick && diff !== null && diff > 0);

  // Para jogos ainda não lançados chegando ao Game Pass, identifica se é Day One (até 36h da data de lançamento)
  const isDayOne =
    isComing &&
    !isReleased &&
    Boolean(
      releaseTba ||
        !releaseDate ||
        !gpDate ||
        Math.abs(gpDate.getTime() - releaseDate.getTime()) <= 36 * 60 * 60 * 1000
    );

  // Colunas do contador idênticas às do ReleaseCountdown
  let columns = null;
  if (showCountdown) {
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hoursOfDay = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    columns =
      totalSeconds >= 86400
        ? [
            [days, 'Dias'],
            [hoursOfDay, 'Horas'],
            [minutes, 'Min'],
          ]
        : [
            [hoursOfDay, 'Horas'],
            [minutes, 'Min'],
            [seconds, 'Seg'],
          ];
  }

  const effectiveDisplayDate = gpDate || (!releaseTba && releaseDate ? releaseDate : null);

  const outerBorderCls = isLeaving ? '!border-rose-400/25' : '!border-xbox-neon/25';
  const innerGradientCls = isLeaving
    ? 'bg-gradient-to-br from-red-500/[0.22] via-rose-500/[0.08] to-transparent'
    : 'bg-gradient-to-br from-xbox-green/[0.24] via-xbox-green/[0.09] to-transparent';

  return (
    <div className={`liquid-glass w-full overflow-hidden rounded-2xl ${outerBorderCls}`}>
      <div className={`w-full p-3.5 sm:p-5 ${innerGradientCls}`}>
        {/* Cabeçalho */}
        <div className="flex items-center justify-between gap-2">
          <p
            className={`flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em] sm:gap-2 sm:tracking-[0.14em] ${
              isLeaving ? 'text-rose-400' : 'text-xbox-neon'
            }`}
          >
            {isLeaving ? (
              <LogOut className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            ) : (
              <Gamepad2 className="h-3.5 w-3.5 shrink-0 text-xbox-neon" />
            )}
            <span className="truncate">
              {isLeaving ? 'Saindo do Game Pass' : 'Chegando ao Game Pass'}
            </span>
          </p>

          {isDayOne && (
            <span className="shrink-0 rounded-full border border-xbox-neon/35 bg-xbox-neon/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-xbox-neon">
              Day One
            </span>
          )}
        </div>

        {/* Caso 1: Jogo já lançado no passado (saindo ou chegando no Game Pass com data) -> exibe contador */}
        {showCountdown && columns && (
          <>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center sm:mt-3.5">
              {columns.map(([value, unit]) => (
                <div
                  key={unit}
                  className="liquid-glass-subtle flex flex-col items-center justify-center rounded-xl px-2 py-2 transition sm:py-2.5"
                >
                  <span className="font-display text-xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
                    {pad(value)}
                  </span>
                  <span className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-white/45 sm:text-[10px]">
                    {unit}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-2.5 border-t border-white/[0.06] pt-2.5 sm:mt-3.5 sm:pt-3">
              <p className="font-action text-[9px] uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">
                {isLeaving ? 'Deixa o catálogo em' : 'Entra no catálogo em'}
              </p>
              <div className="mt-0.5 flex items-baseline justify-between gap-2">
                <p className="truncate font-title text-sm font-medium capitalize-first text-white sm:text-base">
                  {dateFmt.format(gpDate)}
                </p>
                <span
                  className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                    isLeaving ? 'text-rose-300/90' : 'text-xbox-neon/90'
                  }`}
                >
                  {timeFmt.format(gpDate)}
                </span>
              </div>
            </div>
          </>
        )}

        {/* Caso 2: Jogo chegando Day One junto ao lançamento (sem duplicar contador) */}
        {!showCountdown && isDayOne && (
          <div className="mt-2 sm:mt-2.5">
            {effectiveDisplayDate ? (
              <div>
                <p className="font-action text-[9px] uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">
                  No catálogo no lançamento
                </p>
                <p className="mt-0.5 font-title text-base font-medium capitalize-first text-white sm:text-xl sm:font-light">
                  {dateFmt.format(effectiveDisplayDate)}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-action text-[9px] uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">
                  No catálogo no lançamento
                </p>
                <p className="mt-0.5 font-title text-base font-medium text-white sm:text-xl sm:font-light">
                  Data a anunciar
                </p>
              </div>
            )}

            <p className="liquid-glass-subtle mt-2.5 rounded-xl px-3 py-2 text-[11px] leading-relaxed text-white/65">
              Este jogo chegará ao catálogo do Xbox Game Pass no dia do lançamento (Day One).
            </p>
          </div>
        )}

        {/* Caso 3: Demais cenários sem contador (ex: não lançado chegando após lançamento, TBA ou recém-encerrado) */}
        {!showCountdown && !isDayOne && (
          <div className="mt-2 sm:mt-2.5">
            {diff !== null && diff <= 0 ? (
              <p className="text-xs leading-relaxed text-white/75">
                {isLeaving
                  ? 'Este título deixou o catálogo do Xbox Game Pass.'
                  : 'Este título já está disponível no catálogo do Xbox Game Pass.'}
              </p>
            ) : gpDate ? (
              <>
                <p className="font-action text-[9px] uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">
                  {isLeaving ? 'Deixa o catálogo em' : 'Entra no catálogo em'}
                </p>
                <div className="mt-0.5 flex items-baseline justify-between gap-2">
                  <p className="truncate font-title text-base font-medium capitalize-first text-white sm:text-xl sm:font-light">
                    {dateFmt.format(gpDate)}
                  </p>
                  <span
                    className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                      isLeaving ? 'text-rose-300/90' : 'text-xbox-neon/90'
                    }`}
                  >
                    {timeFmt.format(gpDate)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="font-action text-[9px] uppercase tracking-[0.12em] text-white/45 sm:text-[10px]">
                  Em breve no catálogo
                </p>
                <p className="mt-0.5 font-title text-base font-medium text-white sm:text-xl sm:font-light">
                  Data a anunciar
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
