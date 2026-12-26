import { useEffect, useState } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { recentRequestMetrics, type RecentRequestSample, type RecentRequestMetricValues } from "@/lib/recent-request-metrics"

const ringButtonClass = "flex min-w-0 flex-col items-center gap-1 rounded-md p-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring"

function Ring({rate, label, color, detail, sourceLabel}: {rate: number | null; label: string; color: string; detail: string; sourceLabel: string}) {
  const value = rate == null ? "—" : `${(rate * 100).toFixed(rate === 1 || rate === 0 ? 0 : 1)}%`
  return <Tooltip><TooltipTrigger asChild><button type="button" className={ringButtonClass} aria-label={`${sourceLabel}${label}：${rate == null ? "暂无数据" : value}`}>
    <svg viewBox="0 0 64 64" className="size-14" role="img" aria-label={`${label} ${value}`}><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" className="text-muted" strokeWidth="6"/>{rate != null && rate > 0 ? <circle cx="32" cy="32" r="26" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${rate * 100} 100`} transform="rotate(-90 32 32)"/> : null}<text x="32" y="36" textAnchor="middle" fill="currentColor" className="text-foreground" fontSize="12" fontWeight="600">{value}</text></svg>
    <span className="break-keep text-[10px] text-muted-foreground">{label}</span>
  </button></TooltipTrigger><TooltipContent className="max-w-72 whitespace-pre-line text-xs leading-5">{detail}</TooltipContent></Tooltip>
}
function TpsRing({tps, score, label, color, detail, sourceLabel, count}: {tps: number | null; score: number | null; label: string; color: string; detail: string; sourceLabel: string; count?: string}) {
  const value = tps == null ? "—" : Number(tps.toFixed(1)).toLocaleString("zh-CN")
  const progress = score ?? 0
  return <Tooltip><TooltipTrigger asChild><button type="button" className={ringButtonClass} aria-label={`${sourceLabel}${label}：${tps == null ? "不可用" : `${value} Token/s`}`}>
    <svg viewBox="0 0 64 64" className="size-14" role="img" aria-label={`${label} ${value}`}><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" className="text-muted" strokeWidth="6"/>{progress > 0 ? <circle cx="32" cy="32" r="26" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${progress} 100`} transform="rotate(-90 32 32)"/> : null}<text x="32" y="36" textAnchor="middle" fill="currentColor" className="text-foreground" fontSize="12" fontWeight="600">{value}</text></svg>
    <span className="text-[10px] text-muted-foreground">{label}{count ? <> <span className="whitespace-nowrap">· {count}</span></> : null}</span>
  </button></TooltipTrigger><TooltipContent className="max-w-72 whitespace-pre-line text-xs leading-5">{detail}</TooltipContent></Tooltip>
}
export function RecentRequestMetrics({samples, loading = false, windowHours = 1, sampleLimit = 60, relaySamples, relayLoading = false}: {samples: readonly RecentRequestSample[]; loading?: boolean; windowHours?: number; sampleLimit?: number; relaySamples?: readonly RecentRequestSample[]; relayLoading?: boolean}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(timer) }, [])
  const metrics = recentRequestMetrics(samples, now, windowHours, sampleLimit)
  if (!relaySamples) return <RecentRequestMetricsDisplay metrics={metrics} loading={loading} />

  const relayMetrics = recentRequestMetrics(relaySamples, now, windowHours, sampleLimit)
  return <div className="grid max-w-full grid-cols-2 items-start gap-x-2 sm:gap-x-3">
    <RecentRequestMetricsDisplay metrics={metrics} loading={loading} source="channel" />
    <RecentRequestMetricsDisplay metrics={relayMetrics} loading={relayLoading} source="relay" />
  </div>
}

export function RecentRequestMetricsDisplay({metrics, loading = false, showSampleCount = true, source}: {metrics: RecentRequestMetricValues; loading?: boolean; showSampleCount?: boolean; source?: "channel" | "relay"}) {
  const sourceLabel = source === "relay" ? "中转站 " : source === "channel" ? "渠道 " : ""
  const color = source === "relay" ? "var(--success)" : "#38bdf8"
  const count = loading && !metrics.sampleCount ? "读取中…" : `${metrics.sampleCount}/${metrics.sampleLimit} 次`
  const latestText = metrics.latestAt ? `\n最新调用：${new Date(metrics.latestAt).toLocaleString("zh-CN", {hour12: false})}` : ""
  const windowText = `最近 ${metrics.windowHours} 小时，截止当前时间前 45 秒，最多 ${metrics.sampleLimit} 次调用。当前 ${metrics.sampleCount} 次。${latestText}`
  const tpsValue = metrics.tps == null ? "不可用" : `${Number(metrics.tps.toFixed(1)).toLocaleString("zh-CN")} Token/s`
  const tpsScore = metrics.tpsScore == null ? "不可用" : Number(metrics.tpsScore.toFixed(1)).toLocaleString("zh-CN")
  const tpsCalculation = metrics.tps == null ? "TPS：不可用" : `${metrics.tpsOutputTokens.toLocaleString("zh-CN")} ÷ ${metrics.tpsDurationSeconds.toLocaleString("zh-CN", {maximumFractionDigits: 1})} = ${tpsValue}`
  const tpsDetail = `${sourceLabel}${metrics.windowHours}h TPS\n模型：${metrics.tpsModels.length ? metrics.tpsModels.join("、") : "无可计量样本"}\n${windowText}\n使用所选时段内符合现有条件的请求模型输出 Token 与请求耗时。图片补计量不参与统计。\nTPS = 输出 Token 总数 ÷ 总耗时（秒）\n${tpsCalculation}\n评分与排序\n评分 = min(100, TPS × 2)，当前评分：${tpsScore}\n0 TPS 为 0 分，25 TPS 为 50 分，50 TPS 及以上为 100 分。仅独立排序，不改变综合健康权重。\n没有符合条件的样本时显示不可用。`
  return <div className={source ? "grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,auto)] items-start gap-x-1" : "flex flex-wrap items-center gap-2"} aria-busy={loading}>
    <Ring rate={metrics.cacheHitRate} label={`${metrics.windowHours}h 缓存命中`} color={color} sourceLabel={sourceLabel} detail={`${source ? `${sourceLabel}${metrics.windowHours}h 缓存命中\n` : ""}${windowText}\n缓存命中率 = 缓存读取 Token ÷ (输入 Token + 缓存读取 Token + 缓存创建 Token)。\n${metrics.cacheReadTokens.toLocaleString("zh-CN")} ÷ (${metrics.cacheInputTokens.toLocaleString("zh-CN")} + ${metrics.cacheReadTokens.toLocaleString("zh-CN")} + ${metrics.cacheCreationTokens.toLocaleString("zh-CN")}) × 100% = ${metrics.cacheHitRate == null ? "未知" : `${(metrics.cacheHitRate * 100).toFixed(1)}%`}。\n该指标按 Token 数量加权，不按请求次数加权。\n未报告缓存字段的普通输入会计入分母；没有有效 Token 时显示未知。`}/>
    <TpsRing tps={metrics.tps} score={metrics.tpsScore} label={`${metrics.windowHours}h TPS`} color={color} sourceLabel={sourceLabel} detail={tpsDetail} count={source && showSampleCount ? count : undefined}/>
    {!source && showSampleCount ? <span className="text-[10px] text-muted-foreground">{loading && !metrics.sampleCount ? "读取中…" : `${metrics.windowHours}h · ${count}`}</span> : null}
  </div>
}
