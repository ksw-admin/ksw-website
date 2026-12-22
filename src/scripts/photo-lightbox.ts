// Tap a photo in a post to see it large (PhotoSwipe). The library is loaded on the first tap; only its small
// stylesheet comes with the page (Astro links it either way).
// Without JavaScript the photos simply stay photos. The sizes come from the srcset Astro already writes.
import type { SlideData } from 'photoswipe';
import 'photoswipe/style.css';

const TEXT = {
  de: { open: 'Foto groß ansehen', close: 'Schließen', zoom: 'Zoomen', prev: 'Vorheriges Foto', next: 'Nächstes Foto', of: ' von ', error: 'Das Foto konnte nicht geladen werden.' },
  en: { open: 'View large photo', close: 'Close', zoom: 'Zoom', prev: 'Previous photo', next: 'Next photo', of: ' of ', error: 'The photo could not be loaded.' },
};

const captionOf = (img: HTMLImageElement) => (img.alt === 'placeholder' ? '' : img.alt.trim());

export function initPhotoLightbox(selector: string) {
  // Linked photos (album tiles) keep their link. The cover photo (in the figure) comes first, then the report's.
  const photos = [...document.querySelectorAll<HTMLImageElement>(selector)]
    .filter((img) => !img.closest('a, button'))
    .sort((a, b) => Number(!!b.closest('figure')) - Number(!!a.closest('figure')));
  const t = document.documentElement.lang.startsWith('en') ? TEXT.en : TEXT.de;

  photos.forEach((img, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'photo-open';
    const caption = captionOf(img);
    const number = photos.length > 1 ? ` (${index + 1}${t.of}${photos.length})` : '';
    button.setAttribute('aria-label', `${t.open}${number}${caption ? `: ${caption}` : ''}`);
    img.replaceWith(button);
    button.append(img);
    button.addEventListener('click', () => open(photos, index, t));
  });
}

let busy = false;

async function open(photos: HTMLImageElement[], index: number, t: (typeof TEXT)['de']) {
  if (busy) return;
  busy = true;
  try {
    const { default: PhotoSwipe } = await import('photoswipe');
    const dataSource: SlideData[] = photos.map((img) => ({
      element: img.parentElement!, // the large photo grows out of this one
      thumbCropped: true,
      msrc: img.currentSrc || undefined,
      src: img.src,
      srcset: img.srcset || undefined,
      width: Number(img.getAttribute('width')) || img.naturalWidth,
      height: Number(img.getAttribute('height')) || img.naturalHeight,
      alt: captionOf(img),
    }));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pswp = new PhotoSwipe({
      dataSource,
      index,
      bgOpacity: 1,
      counter: photos.length > 1,
      showHideAnimationType: calm ? 'none' : 'zoom',
      zoomAnimationDuration: calm ? false : 333,
      // Room for the buttons, and for the caption when there is one.
      paddingFn: (_viewport, item) => ({ top: 60, bottom: item.alt ? 84 : 16, left: 0, right: 0 }),
      closeTitle: t.close,
      zoomTitle: t.zoom,
      arrowPrevTitle: t.prev,
      arrowNextTitle: t.next,
      indexIndicatorSep: t.of,
      errorMsg: t.error,
    });
    // PhotoSwipe has no captions of its own: show the photo's description.
    pswp.on('uiRegister', () => {
      pswp.ui?.registerElement({
        name: 'caption',
        order: 9,
        isButton: false,
        appendTo: 'root',
        onInit: (el) => {
          el.setAttribute('aria-hidden', 'true'); // the photo's alt text already says it
          pswp.on('change', () => {
            el.textContent = pswp.currSlide?.data.alt ?? '';
          });
        },
      });
    });
    pswp.init();
  } catch {
    // No network for the library: show the plain photo.
    location.href = photos[index].src;
  } finally {
    busy = false;
  }
}
