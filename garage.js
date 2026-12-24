const vehicles = new Map()
const plans = new Map()
let db
let active
let photo
let thumbnails = []
const viewKey = 'vehicle-finance:last-view'

function rememberView(results) {
  const view = {id:active || null, results}
  // Keep refreshes in different tabs independent.
  history.replaceState({...history.state, vehicleView:view}, '')
  try {
    localStorage.setItem(viewKey, JSON.stringify(view))
  } catch {
    storageWarning()
  }
}

function restoreView() {
  let view = history.state?.vehicleView
  if (!view) {
    try {
      view = JSON.parse(localStorage.getItem(viewKey))
    } catch {
      storageWarning()
    }
  }
  const item = vehicles.get(view?.id)
  if (item) selectVehicle(item, view.results)
}

function storageWarning() {
  $('warning').hidden = false
  $('warning').textContent = 'Browser storage unavailable or full. Changes may only last until you reload this page.'
}

function write(store, id, value) {
  if (!db) return
  try {
    const tx = db.transaction(store, 'readwrite')
    tx.onabort = storageWarning
    const records = tx.objectStore(store)
    if (value) records.put(value)
    else records.delete(id)
  } catch {
    storageWarning()
  }
}

function loadGarage() {
  $('photo').disabled = $('submit').disabled = true
  function ready() {
    $('photo').disabled = $('submit').disabled = false
    renderGarage()
  }
  function failed() {
    storageWarning()
    ready()
  }
  try {
    const request = indexedDB.open('himalayan-finance', 1)
    request.onupgradeneeded = () => {
      for (const name of ['vehicles', 'plans']) {
        request.result.createObjectStore(name, {keyPath:'id'})
      }
    }
    request.onerror = failed
    request.onsuccess = () => {
      const connection = request.result
      const tx = connection.transaction(['vehicles', 'plans'])
      const saved = tx.objectStore('vehicles').getAll()
      const settings = tx.objectStore('plans').getAll()
      tx.onabort = failed
      tx.oncomplete = () => {
        db = connection
        for (const item of saved.result) vehicles.set(item.id, item)
        for (const plan of settings.result) plans.set(plan.id, plan)
        ready()
        restoreView()
      }
    }
  } catch {
    failed()
  }
}

function saveVehicle() {
  active ??= crypto.randomUUID()
  const item = {
    id:active, name:$('vehicle').value.trim(), price:numericValue($('price')),
    tag:$('tag').value.trim(), photo, modified:Date.now()
  }
  vehicles.set(active, item)
  write('vehicles', active, item)
  $('new').hidden = false
  $('heading').textContent = 'Edit vehicle'
  renderGarage()
}

function savePlan() {
  if (!$('controls').querySelector(':invalid')) {
    const plan = {id:active, price}
    for (const key of ['down','months','rate']) plan[key] = numericValue($(key))
    plans.set(active, plan)
    write('plans', active, plan)
  }
}

function selectVehicle(item, results = true) {
  active = item?.id
  photo = item?.photo
  price = undefined
  $('details').reset()
  $('price').setCustomValidity('')
  $('filename').textContent = photo?.name || 'Upload photo'
  $('new').hidden = !item
  $('heading').textContent = item ? 'Edit vehicle' : 'Vehicle details'
  if (item) {
    $('vehicle').value = item.name
    $('price').value = item.price
    formatAmount($('price'))
    $('tag').value = item.tag
    if (results) explore()
    else show(false)
  } else show(false)
}

function renderGarage() {
  thumbnails.forEach(url => URL.revokeObjectURL(url))
  thumbnails = []
  $('list').replaceChildren()
  $('empty').hidden = vehicles.size > 0
  $('jump').hidden = !vehicles.size || $('entry').hidden
  $('jump').textContent = 'Saved vehicles (' + vehicles.size + ') ↓'
  for (const item of [...vehicles.values()].sort((a,b)=>b.modified-a.modified)) {
    const row = document.createElement('li')
    row.innerHTML = '<button class="open"><span class="thumb"></span><span><strong></strong><small></small></span></button><button class="link">Remove</button>'
    row.querySelector('strong').textContent = item.name
    row.querySelector('small').textContent = [item.tag,money(item.price)].filter(Boolean).join(' · ')
    const thumb = row.querySelector('.thumb')
    const image = new Image()
    image.loading = 'lazy'
    const source = item.photo ? URL.createObjectURL(item.photo) : null
    if (source) thumbnails.push(source)
    displayVehicleImage(image,source)
    thumb.append(image)
    row.firstChild.onclick = () => selectVehicle(item)
    row.lastChild.setAttribute('aria-label','Remove ' + item.name)
    row.lastChild.onclick = () => {
      if (!confirm('Remove ' + item.name + ' and its saved photo and loan settings?')) return
      vehicles.delete(item.id)
      plans.delete(item.id)
      write('vehicles', item.id)
      write('plans', item.id)
      if (active === item.id) selectVehicle()
      renderGarage()
      $('garage').focus()
    }
    $('list').append(row)
  }
}

$('new').onclick = () => selectVehicle()
$('home').onclick = () => {
  selectVehicle()
  $('garage').focus()
  $('garage').scrollIntoView()
}
loadGarage()
