let selectedImageForPlacement = null;
let selectedImageName = '';
let imageLoadRequestId = 0;

const MAX_IMAGE_DIMENSION = 10000;

function findClosestDmcColor(r, g, b, alpha) {
  if (alpha < 128) return null;
  let minDistance = Infinity;
  let closest = dmcPalette[0];

  for (const item of dmcPalette) {
    const [dr, dg, db] = item.rgb;
    const distance = Math.sqrt(
      Math.pow(r - dr, 2) + Math.pow(g - dg, 2) + Math.pow(b - db, 2)
    );
    if (distance < minDistance) {
      minDistance = distance;
      closest = item;
    }
  }
  return closest;
}

function showImagePlacementStep() {
  document.getElementById('imageSourceStep').style.display = 'none';
  document.getElementById('imagePlacementStep').style.display = 'block';
  document.getElementById('imagePlacementBackBtn').style.display = '';
  document.getElementById('addImageBtn').style.display = '';
}

function showImageSourceStep() {
  document.getElementById('imageSourceStep').style.display = '';
  document.getElementById('imagePlacementStep').style.display = 'none';
  document.getElementById('imagePlacementBackBtn').style.display = 'none';
  document.getElementById('addImageBtn').style.display = 'none';
}

function resetImageConverter() {
  imageLoadRequestId++;
  selectedImageForPlacement = null;
  selectedImageName = '';
  showImageSourceStep();
}

function returnToImageSelection() {
  resetImageConverter();
}

function prepareImageForPlacement(img, name) {
  if (!img.naturalWidth || !img.naturalHeight) {
    alert('L’immagine selezionata non ha dimensioni valide.');
    return;
  }

  selectedImageForPlacement = img;
  selectedImageName = name;
  document.getElementById('imagePlacementPreview').src = img.src;
  document.getElementById('imagePlacementName').textContent = name;

  const scale = Math.min(gridWidth / img.naturalWidth, gridHeight / img.naturalHeight);
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  document.getElementById('imagePositionX').value = '1';
  document.getElementById('imagePositionY').value = '1';
  document.getElementById('imagePositionX').max = gridWidth;
  document.getElementById('imagePositionY').max = gridHeight;
  document.getElementById('imageWidth').value = width;
  document.getElementById('imageHeight').value = height;
  showImagePlacementStep();
}

function selectExampleImage(imagePath, name) {
  const requestId = ++imageLoadRequestId;
  const img = new Image();
  img.onload = () => {
    if (requestId === imageLoadRequestId) prepareImageForPlacement(img, name);
  };
  img.onerror = () => {
    if (requestId === imageLoadRequestId) alert('Impossibile caricare l’immagine di esempio. Riprova.');
  };
  img.src = imagePath;
}

function updateImageHeightFromWidth() {
  const width = Number(document.getElementById('imageWidth').value);
  if (!selectedImageForPlacement || !Number.isFinite(width) || width < 1) return;
  const aspectRatio = selectedImageForPlacement.naturalWidth / selectedImageForPlacement.naturalHeight;
  document.getElementById('imageHeight').value = Math.max(1, Math.round(width / aspectRatio));
}

function updateImageWidthFromHeight() {
  const height = Number(document.getElementById('imageHeight').value);
  if (!selectedImageForPlacement || !Number.isFinite(height) || height < 1) return;
  const aspectRatio = selectedImageForPlacement.naturalWidth / selectedImageForPlacement.naturalHeight;
  document.getElementById('imageWidth').value = Math.max(1, Math.round(height * aspectRatio));
}

function convertImageToGrid(img, placement) {
  const originX = placement.x - 1;
  const originY = placement.y - 1;
  const visibleWidth = Math.min(placement.width, gridWidth - originX);
  const visibleHeight = Math.min(placement.height, gridHeight - originY);
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = visibleWidth;
  tempCanvas.height = visibleHeight;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) throw new Error('Canvas 2D non disponibile');

  // X/Y sono l'origine sulla griglia: se serve, si ritaglia solo il bordo destro/inferiore.
  const sourceWidth = (visibleWidth / placement.width) * img.naturalWidth;
  const sourceHeight = (visibleHeight / placement.height) * img.naturalHeight;
  tempCtx.drawImage(
    img,
    0, 0, sourceWidth, sourceHeight,
    0, 0, visibleWidth, visibleHeight
  );
  const imgData = tempCtx.getImageData(0, 0, visibleWidth, visibleHeight).data;

  for (let y = 0; y < visibleHeight; y++) {
    for (let x = 0; x < visibleWidth; x++) {
      const idx = (y * visibleWidth + x) * 4;
      const color = findClosestDmcColor(
        imgData[idx], imgData[idx + 1], imgData[idx + 2], imgData[idx + 3]
      );
      if (color) gridData[`${originX + x},${originY + y}`] = color.hex;
    }
  }

  drawGrid();
  autoSaveToLocalStorage();
}

function addSelectedImageToGrid() {
  if (!selectedImageForPlacement) {
    alert('Scegli un’immagine prima di aggiungerla allo schema.');
    return;
  }

  const x = Number(document.getElementById('imagePositionX').value);
  const y = Number(document.getElementById('imagePositionY').value);
  const width = Number(document.getElementById('imageWidth').value);
  const height = Number(document.getElementById('imageHeight').value);
  if (!Number.isInteger(x) || x < 1 || x > gridWidth ||
      !Number.isInteger(y) || y < 1 || y > gridHeight) {
    alert(`La posizione deve essere compresa nella griglia: X da 1 a ${gridWidth}, Y da 1 a ${gridHeight}.`);
    return;
  }
  if (!Number.isInteger(width) || width < 1 || width > MAX_IMAGE_DIMENSION ||
      !Number.isInteger(height) || height < 1 || height > MAX_IMAGE_DIMENSION) {
    alert(`Larghezza e altezza devono essere punti interi compresi tra 1 e ${MAX_IMAGE_DIMENSION}.`);
    return;
  }

  try {
    convertImageToGrid(selectedImageForPlacement, { x, y, width, height });
    closeImageConverterModal();
    alert(`Immagine "${selectedImageName}" aggiunta allo schema.`);
  } catch (error) {
    console.error('Errore durante l’aggiunta dell’immagine allo schema', error);
    alert('Impossibile aggiungere questa immagine allo schema. Riprova con un altro file.');
  }
}

document.getElementById('imageLoader').addEventListener('change', function(event) {
  const file = event.target.files[0];
  if (!file) return;

  const requestId = ++imageLoadRequestId;
  const reader = new FileReader();
  reader.onload = function() {
    if (requestId !== imageLoadRequestId) return;
    if (typeof reader.result !== 'string') {
      alert('Impossibile leggere il file selezionato.');
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (requestId === imageLoadRequestId) prepareImageForPlacement(img, file.name);
    };
    img.onerror = () => {
      if (requestId === imageLoadRequestId) alert('Impossibile caricare il file immagine selezionato.');
    };
    img.src = reader.result;
  };
  reader.onerror = () => {
    if (requestId === imageLoadRequestId) alert('Impossibile leggere il file selezionato.');
  };
  reader.readAsDataURL(file);
  event.target.value = '';
});
