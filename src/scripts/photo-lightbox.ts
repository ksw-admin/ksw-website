// Tap a photo in a post to see it large (PhotoSwipe). The library is loaded on the first tap; only its small
// stylesheet comes with the page (Astro links it either way).
// Without JavaScript the photos simply stay photos. The sizes come from the srcset Astro already writes.
import type { SlideData } from 'photoswipe';
import 'photoswipe/style.css';

const TEXT = {
  de: { photo: 'Foto', open: 'Foto groß ansehen', close: 'Schließen', zoom: 'Zoomen', prev: 'Vorheriges Foto', next: 'Nächstes Foto', of: ' von ', error: 'Das Foto konnte nicht geladen werden.' },
  en: { photo: 'Photo', open: 'View large photo', close: 'Close', zoom: 'Zoom', prev: 'Previous photo', next: 'Next photo', of: ' of ', error: 'The photo could not be loaded.' },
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

// More photos than this: no dots, the counter says enough.
const MAX_DOTS = 12;

let busy = false;

async function open(photos: HTMLImageElement[], index: number, t: (typeof TEXT)['de']) {
  if (busy) return;
  busy = true;
  photos[index].parentElement!.classList.add('is-loading'); // slow network: a ring shows the tap counted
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
    const dots = photos.length > 1 && photos.length <= MAX_DOTS;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pswp = new PhotoSwipe({
      dataSource,
      index,
      bgOpacity: 1,
      counter: photos.length > 1,
      showHideAnimationType: calm ? 'none' : 'zoom',
      zoomAnimationDuration: calm ? false : 333,
      // Room for the buttons, and for the caption and the dots when there are any.
      paddingFn: (_viewport, item) => ({ top: 60, bottom: (item.alt ? 68 : 0) + (dots ? 44 : 16), left: 0, right: 0 }),
      closeTitle: t.close,
      zoomTitle: t.zoom,
      arrowPrevTitle: t.prev,
      arrowNextTitle: t.next,
      indexIndicatorSep: t.of,
      errorMsg: t.error,
    });
    // PhotoSwipe has no captions or dots of its own: below the photo, its description and one dot per photo.
    pswp.on('uiRegister', () => {
      pswp.ui?.registerElement({
        name: 'footer',
        className: 'pswp__footer pswp__hide-on-close',
        order: 9,
        isButton: false,
        appendTo: 'root',
        onInit: (el) => {
          const caption = document.createElement('p');
          caption.className = 'pswp__caption';
          caption.setAttribute('aria-hidden', 'true'); // the photo's alt text already says it
          const nav = document.createElement('div');
          nav.className = 'pswp__dots';
          const buttons = (dots ? photos : []).map((_, i) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.setAttribute('aria-label', `${t.photo} ${i + 1}${t.of}${photos.length}`);
            dot.addEventListener('click', () => pswp.goTo(i));
            return dot;
          });
          nav.append(...buttons);
          el.append(caption, nav);
          pswp.on('change', () => {
            caption.textContent = pswp.currSlide?.data.alt ?? '';
            buttons.forEach((dot, i) => (i === pswp.currIndex ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current')));
          });
        },
      });
    });
    // The back button (Android: also the back gesture) closes the photo instead of leaving the page: opening adds a
    // history entry; closing any other way takes it out again.
    let wentBack = false;
    const onBack = () => {
      wentBack = true;
      // PhotoSwipe ignores close() while it is still opening: then close right after.
      if (pswp.opener.isOpen) pswp.close();
      else pswp.on('openingAnimationEnd', () => pswp.close());
    };
    pswp.on('close', () => {
      window.removeEventListener('popstate', onBack);
      if (!wentBack) history.back();
    });
    history.pushState({ ...history.state, photo: true }, '');
    window.addEventListener('popstate', onBack);
    pswp.init();
  } catch {
    // No network for the library: show the plain photo.
    location.href = photos[index].src;
  } finally {
    photos[index].parentElement!.classList.remove('is-loading');
    busy = false;
  }
}
