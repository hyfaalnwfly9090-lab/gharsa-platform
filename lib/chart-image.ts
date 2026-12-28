export type ChartPoint = { label: string; value: number }

const COLORS = {
  background: '#ffffff',
  bar: '#1f4a33',
  axis: '#d9dccf',
  text: '#1c2a22',
  muted: '#5f6b62',
}

/** Renders a column chart to a PNG data URL using the 2D canvas (no chart library). */
export function renderColumnChartPng(title: string, data: ChartPoint[], width = 1200, height = 560): string {
  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.scale(scale, scale)

  const family = getComputedStyle(document.body).fontFamily || 'sans-serif'
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, width, height)
  ctx.direction = 'rtl'

  ctx.fillStyle = COLORS.text
  ctx.font = `700 22px ${family}`
  ctx.textAlign = 'right'
  ctx.fillText(title, width - 32, 44)

  const top = 90
  const bottom = height - 60
  const left = 32
  const right = width - 32
  const plotWidth = right - left
  const max = Math.max(1, ...data.map((d) => d.value))
  const slot = plotWidth / data.length
  const barWidth = Math.min(64, slot * 0.6)

  ctx.strokeStyle = COLORS.axis
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(left, bottom + 0.5)
  ctx.lineTo(right, bottom + 0.5)
  ctx.stroke()

  ctx.textAlign = 'center'
  const labelSize = data.length > 12 ? 12 : 16
  // Right-to-left order: the first point sits at the right edge, matching the on-screen chart.
  data.forEach((d, i) => {
    const cx = right - slot * i - slot / 2
    const barHeight = ((bottom - top) * d.value) / max
    ctx.fillStyle = COLORS.bar
    ctx.fillRect(cx - barWidth / 2, bottom - barHeight, barWidth, barHeight)

    ctx.fillStyle = COLORS.text
    ctx.font = `700 ${labelSize}px ${family}`
    ctx.fillText(String(d.value), cx, bottom - barHeight - 8)

    ctx.fillStyle = COLORS.muted
    ctx.font = `500 ${labelSize}px ${family}`
    ctx.fillText(d.label, cx, bottom + 28)
  })

  return canvas.toDataURL('image/png')
}

export function downloadDataUrl(dataUrl: string, fileName: string) {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
}
