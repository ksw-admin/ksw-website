// Tap a photo in a post to see it large (PhotoSwipe). The library is loaded on the first tap; its small
// stylesheet is part of the site's (Base.astro).
// Without JavaScript the photos simply stay photos. The sizes come from the srcset Astro already writes.
import type PhotoSwipe from 'photoswipe';
import type { SlideData } from 'photoswipe';

const TEXT = {
  de: { title: 'Fotos', photo: 'Foto', open: 'Foto groß ansehen', close: 'Schließen', zoom: 'Zoomen', prev: 'Vorheriges Foto', next: 'Nächstes Foto', of: ' von ', error: 'Das Foto konnte nicht geladen werden.' },
  en: { title: 'Photos', photo: 'Photo', open: 'View large photo', close: 'Close', zoom: 'Zoom', prev: 'Previous photo', next: 'Next photo', of: ' of ', error: 'The photo could not be loaded.' },
};

type Text = (typeof TEXT)['de'];

const captionOf = (img: HTMLImageElement) => (img.alt === 'placeholder' ? '' : img.alt.trim());

export function initPhotoLightbox(selector: string) {
  // Reloaded with a photo open: take out the history entry from closeOnBack, or the next back would do nothing.
  if (history.state?.photo) history.back();
  // Linked photos (album tiles) keep their link. The cover photo (in the figure) comes first, then the report's.
  const photos = [...document.querySelectorAll<HTMLImageElement>(selector)]
    .filter((img) => !img.closest('a, button'))
    .sort((a, b) => Number(!!b.closest('figure')) - Number(!!a.closest('figure')));
  const t = document.documentElement.lang.startsWith('en') ? TEXT.en : TEXT.de;

  photos.forEach((img, index) => {
    // A link to the photo, as PhotoSwipe suggests: reader views drop everything inside a button.
    const link = document.createElement('a');
    link.href = img.src;
    link.className = 'photo-open';
    const caption = captionOf(img);
    const number = photos.length > 1 ? ` (${index + 1}${t.of}${photos.length})` : '';
    link.setAttribute('aria-label', `${t.open}${number}${caption ? `: ${caption}` : ''}`);
    img.replaceWith(link);
    link.append(img);
    link.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // new tab or window, like any link
      e.preventDefault();
      open(photos, index, t);
    });
  });
}

let busy = false; // from the tap until the photo is closed: a second Enter must not open a second view

async function open(photos: HTMLImageElement[], index: number, t: Text) {
  if (busy) return;
  busy = true;
  photos[index].parentElement!.classList.add('is-loading'); // slow network: a ring shows the tap counted
  try {
    const { default: Lightbox } = await import('photoswipe');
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
    const several = photos.length > 1;
    const captions = dataSource.some((d) => d.alt);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pswp = new Lightbox({
      dataSource,
      index,
      bgOpacity: 1,
      counter: several,
      showHideAnimationType: calm ? 'none' : 'zoom',
      zoomAnimationDuration: calm ? false : 333,
      // Room for the buttons, the caption and the dots. The same for every photo of the post, with or without a
      // caption, so the photos do not jump up and down from one to the next. On a low screen (phone held sideways)
      // only for the dots or the caption's last line (and the iPhone's home bar): the photo needs the height.
      paddingFn: ({ y: height }) =>
        height < 500
          ? { top: 0, bottom: several || captions ? 60 : 0, left: 0, right: 0 }
          : { top: 60, bottom: (captions ? 68 : 0) + (several ? 44 : 16), left: 0, right: 0 },
      closeTitle: t.close,
      zoomTitle: t.zoom,
      arrowPrevTitle: t.prev,
      arrowNextTitle: t.next,
      indexIndicatorSep: t.of,
      errorMsg: t.error,
    });
    // PhotoSwipe has no captions, dots or back button support of its own.
    if (captions) addCaptions(pswp);
    if (several) addDots(pswp, index, t, calm);
    pswp.on('uiRegister', () => {
      pswp.element?.setAttribute('aria-label', t.title);
      pswp.element?.setAttribute('aria-modal', 'true');
    });
    pswp.on('destroy', () => (busy = false));
    closeOnBack(pswp);
    pswp.init();
  } catch {
    // The library did not load: show the plain photo.
    busy = false;
    location.href = photos[index].src;
  } finally {
    photos[index].parentElement!.classList.remove('is-loading');
  }
}

// Dots at most: the current photo and three on each side.
const MAX_DOTS = 7;

/**
 * Dots at the bottom. Up to seven photos: one dot each. More: the gallery is a loop, so the current dot stays in the
 * middle and the others stand for the next and previous three photos; they slide along (like Instagram).
 */
function addDots(pswp: PhotoSwipe, startIndex: number, t: Text, calm: boolean) {
  const count = pswp.getNumItems();
  const sliding = count > MAX_DOTS;
  const middle = (MAX_DOTS - 1) / 2;
  const photoOf = (dot: number) => (sliding ? (pswp.currIndex + dot - middle + count) % count : dot);
  const name = (photo: number) => `${t.photo} ${photo + 1}${t.of}${count}`;

  const onInit = (footer: HTMLElement) => {
    const row = document.createElement('div');
    row.className = 'pswp__dots';
    row.classList.toggle('is-sliding', sliding);
    const dots = Array.from({ length: Math.min(count, MAX_DOTS) }, (_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.addEventListener('click', () => pswp.goTo(photoOf(i)));
      return dot;
    });
    row.append(...dots);
    // Screen readers: say which photo is shown after a change (PhotoSwipe does not).
    const status = document.createElement('p');
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    footer.append(row, status);

    let last = startIndex;
    pswp.on('change', () => {
      const current = pswp.currIndex;
      dots.forEach((dot, i) => {
        dot.setAttribute('aria-label', name(photoOf(i)));
        if (photoOf(i) === current) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (current === last) return;
      const caption = pswp.currSlide?.data.alt;
      status.textContent = name(current) + (caption ? `: ${caption}` : '');
      // Steps moved, the short way round the loop.
      const half = Math.floor(count / 2);
      const steps = ((current - last + count + half) % count) - half;
      last = current;
      if (sliding && !calm) {
        const from = Math.max(-middle, Math.min(middle, steps)) * dots[0].offsetWidth;
        dots.forEach((dot) => dot.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: 250, easing: 'ease-out' }));
      }
    });
  };
  pswp.on('uiRegister', () => {
    pswp.ui?.registerElement({ name: 'footer', className: 'pswp__footer pswp__hide-on-close', order: 9, isButton: false, appendTo: 'root', onInit });
  });
}

/**
 * The back button (Android: also the back gesture) closes the photo instead of leaving the page: opening adds a
 * history entry; closing any other way takes it out again.
 */
function closeOnBack(pswp: PhotoSwipe) {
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
}

/**
 * The photo's description right under the photo. It belongs to the slide, so it moves along when swiping; while
 * zoomed in it is hidden. A long text that does not fit above the dots moves up over the photo's lower edge.
 */
function addCaptions(pswp: PhotoSwipe) {
  type Slide = NonNullable<PhotoSwipe['currSlide']>;
  const captions = new Map<Slide, HTMLElement>();
  const place = (slide: Slide) => {
    const el = captions.get(slide);
    if (!el) return;
    const photoBottom = slide.pan.y + slide.height * slide.currZoomLevel;
    const footerTop = pswp.element?.querySelector<HTMLElement>('.pswp__footer')?.offsetTop ?? pswp.viewportSize.y;
    el.style.top = `${Math.round(Math.min(photoBottom, footerTop - el.offsetHeight))}px`;
    el.classList.toggle('is-zoomed', slide.currZoomLevel > slide.zoomLevels.initial * 1.02);
  };
  const placeAll = () => captions.forEach((_, slide) => place(slide));
  pswp.on('afterSetContent', ({ slide }) => {
    if (!slide.data.alt || !slide.holderElement) return;
    const el = document.createElement('p');
    el.className = 'pswp__caption pswp__hide-on-close';
    el.setAttribute('aria-hidden', 'true'); // the photo's alt text already says it
    el.textContent = slide.data.alt;
    slide.holderElement.append(el);
    captions.set(slide, el);
    place(slide);
  });
  pswp.on('slideDestroy', ({ slide }) => {
    captions.get(slide)?.remove();
    captions.delete(slide);
  });
  pswp.on('zoomPanUpdate', ({ slide }) => place(slide));
  // An animated zoom only reports its end: hide the caption at the start.
  pswp.on('beforeZoomTo', ({ destZoomLevel }) => {
    const slide = pswp.currSlide;
    if (slide && destZoomLevel > slide.zoomLevels.initial * 1.02) captions.get(slide)?.classList.add('is-zoomed');
  });
  // While opening and closing, the photo grows out of (shrinks into) the small one. The caption would travel with it:
  // it is only shown while the photo is in place (global.css, .is-in-place).
  pswp.on('openingAnimationEnd', () => {
    placeAll();
    pswp.element?.classList.add('is-in-place');
  });
  pswp.on('close', () => pswp.element?.classList.remove('is-in-place'));
  pswp.on('resize', placeAll);
}
