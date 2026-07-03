import collapse from "@alpinejs/collapse"
import focus from "@alpinejs/focus"
import intersect from "@alpinejs/intersect"
import type { Alpine } from "alpinejs"
import Swiper from 'swiper';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';


export default (Alpine: Alpine) => {
    Alpine.plugin(intersect)
    Alpine.plugin(collapse)
    Alpine.plugin(focus)
}


// eslint-disable-next-line
import { Controller, Parallax } from 'swiper/modules';
import type { SwiperOptions } from 'swiper/types';

function createTripleSlider(el: HTMLElement): Swiper {
  // main swiper el
  const swiperEl = el.querySelector<HTMLElement>('.swiper')!;

  // create prev duplicate swiper
  const swiperPrevEl = swiperEl.cloneNode(true) as HTMLElement;
  swiperPrevEl.classList.add('triple-slider-prev');
  el.insertBefore(swiperPrevEl, swiperEl);
  const swiperPrevSlides = swiperPrevEl.querySelectorAll<HTMLElement>('.swiper-slide');
  const swiperPrevLastSlideEl = swiperPrevSlides[swiperPrevSlides.length - 1];
  swiperPrevEl
    .querySelector<HTMLElement>('.swiper-wrapper')!
    .insertBefore(swiperPrevLastSlideEl, swiperPrevSlides[0]);

  // create next duplicate swiper
  const swiperNextEl = swiperEl.cloneNode(true) as HTMLElement;
  swiperNextEl.classList.add('triple-slider-next');
  el.appendChild(swiperNextEl);
  const swiperNextSlides = swiperNextEl.querySelectorAll<HTMLElement>('.swiper-slide');
  const swiperNextFirstSlideEl = swiperNextSlides[0];
  swiperNextEl
    .querySelector<HTMLElement>('.swiper-wrapper')!
    .appendChild(swiperNextFirstSlideEl);

  // Add "main" class
  swiperEl.classList.add('triple-slider-main');

  // common params for all swipers
  const commonParams: SwiperOptions = {
    modules: [Controller, Parallax],
    speed: 600,
    loop: true,
    parallax: true,
  };

  let tripleMainSwiper: Swiper;

  // init prev swiper
  const triplePrevSwiper = new Swiper(swiperPrevEl, {
    ...commonParams,
    allowTouchMove: false,
    on: {
      click() {
        tripleMainSwiper.slidePrev();
      },
    },
  });
  // init next swiper
  const tripleNextSwiper = new Swiper(swiperNextEl, {
    ...commonParams,
    allowTouchMove: false,
    on: {
      click() {
        tripleMainSwiper.slideNext();
      },
    },
  });
  const isMobile = window.innerWidth <= 768;

  // init main swiper
  tripleMainSwiper = new Swiper(swiperEl, {
    ...commonParams,
    modules: [Controller, Parallax, Navigation, Pagination],
    grabCursor: true,
    ...(isMobile && {
      spaceBetween: 16,
      centeredSlides: true,
      slidesPerView: 1,
    }),
    navigation: {
      nextEl: el.querySelector<HTMLElement>('.swiper-button-next'),
      prevEl: el.querySelector<HTMLElement>('.swiper-button-prev'),
    },
    pagination: {
      el: el.querySelector<HTMLElement>('.swiper-pagination'),
      clickable: true,
    },
    controller: {
      control: [triplePrevSwiper, tripleNextSwiper],
    },
    on: {
      destroy() {
        // destroy side swipers on main swiper destroy
        triplePrevSwiper.destroy();
        tripleNextSwiper.destroy();
      },
    },
  });

  return tripleMainSwiper;
}


// Init every triple-slider on the page (Gallery + Agenda comparison slider)
document.querySelectorAll<HTMLElement>('.triple-slider').forEach((el) => createTripleSlider(el));

// Rehab swiper — active on mobile (<640px); disabled at ≥640px so CSS grid takes over
const rehabSwiperEl = document.querySelector<HTMLElement>('.rehab-swiper');
if (rehabSwiperEl) {
  new Swiper(rehabSwiperEl, {
    modules: [Pagination],
    slidesPerView: 1,
    spaceBetween: 16,
    grabCursor: true,
    pagination: {
      el: rehabSwiperEl.querySelector<HTMLElement>('.rehab-pagination'),
      clickable: true,
    },
    breakpoints: {
      640: {
        enabled: false,
      },
    },
  });
}

// Agenda swiper — side-peek carousel (center active, sides dimmed on desktop)
const agendaSwiperEl = document.querySelector<HTMLElement>('.agenda-swiper');
if (agendaSwiperEl) {
  new Swiper(agendaSwiperEl, {
    modules: [Navigation, Pagination],
    slidesPerView: 1,
    centeredSlides: false,
    spaceBetween: 15,
    breakpoints: {
        480: {
          slidesPerView: 2,
          centeredSlides: true,
          spaceBetween: 30,
      }
    },        
    loop: true,
    speed: 500,
    grabCursor: true,
    navigation: {
      prevEl: '.agenda-nav-prev',
      nextEl: '.agenda-nav-next',
    },
    pagination: {
      el: agendaSwiperEl.querySelector<HTMLElement>('.agenda-pagination'),
      clickable: true,
    },    
  });
}