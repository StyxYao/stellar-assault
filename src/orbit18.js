// Keep the film independent of the simulation, network clock and campaign saves.
export function showOrbit(url, volume, onReturn, dart = false) {
  const title = typeof dart === 'string' ? dart : dart ? 'DART　/　分轨齐射' : 'VECTOR　/　离港'
  const modal = document.createElement('dialog')
  modal.className = 'orbit18'
  modal.setAttribute('aria-label', title)
  modal.innerHTML = '<video controls playsinline preload="metadata" aria-label="' + title + '"></video>' +
    '<footer><span>' + title + '</span><button type="button">返回影院</button></footer>'
  const movie = modal.querySelector('video')
  movie.volume = [0, 0.35, 0.68, 1][volume] ?? 0.68
  movie.muted = !volume
  modal.querySelector('button').onclick = () => modal.close()
  movie.onended = () => modal.close()
  movie.onerror = () => {
    modal.querySelector('span').textContent = '暂时无法播放，请检查视频文件或浏览器支持。'
  }
  modal.onclose = () => {
    movie.pause()
    movie.onerror = movie.onended = null
    movie.removeAttribute('src')
    movie.load()
    modal.remove()
    onReturn()
  }
  document.body.append(modal)
  modal.showModal()
  movie.src = url
  movie.focus()
  movie.play().catch(() => {}) // Native controls remain usable when autoplay is blocked.
  return movie
}
