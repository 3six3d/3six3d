const overlayImage = document.querySelector('#overlay-image');
const overlayEmpty = document.querySelector('#overlay-empty');
const overlayClose = document.querySelector('#overlay-close');

function renderOverlayImage(payload) {
  const hasImage = Boolean(payload?.fileUrl);

  overlayImage.hidden = !hasImage;
  overlayEmpty.hidden = hasImage;

  if (hasImage) {
    overlayImage.src = payload.fileUrl;
  }
}

async function initOverlay() {
  try {
    renderOverlayImage(await window.spriteApi.getOverlayImage());
  } catch (error) {
    console.error(error);
    renderOverlayImage(null);
  }

  window.spriteApi.onOverlayImageChanged(renderOverlayImage);
  overlayClose.addEventListener('click', () => window.spriteApi.toggleOverlay());
}

initOverlay();
