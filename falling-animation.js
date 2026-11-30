(() => {
  const numberedFiles = (baseName, count) =>
    Array.from({ length: count }, (_, index) => `${baseName} (${index + 1}).png`);

  const assetUrl = (fileName) =>
    `assets/falling_assets/${fileName.split('/').map(encodeURIComponent).join('/')}`;

  const assets = {
    feather: [
      ...numberedFiles('feather large', 9),
      ...numberedFiles('feather medium', 7),
      ...numberedFiles('feather small', 8),
      'feather_19.png'
    ].map(assetUrl),
    petal: [
      ...numberedFiles('petal large', 62),
      ...numberedFiles('petal medium', 62),
      ...numberedFiles('petal small', 62)
    ].map(assetUrl)
  };

  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const choose = (items) => items[Math.floor(Math.random() * items.length)];

  class FallingAnimation {
    constructor(container) {
      if (!(container instanceof HTMLElement)) {
        throw new TypeError('FallingAnimation requires a particle container element.');
      }

      this.container = container;
      this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.running = false;
      this.timer = null;
      this.motionListenerAttached = false;
      this.handleMotionChange = (event) => {
        if (event.matches) this.stop();
      };
      this.handleResize = () => {
        const particles = Array.from(this.container.children);
        while (particles.length > this.getParticleLimit()) particles.pop().remove();
      };
    }

    start() {
      if (this.running || this.motionPreference.matches) return;

      this.running = true;
      if (this.motionPreference.addEventListener) {
        this.motionPreference.addEventListener('change', this.handleMotionChange);
      } else {
        this.motionPreference.addListener(this.handleMotionChange);
      }
      this.motionListenerAttached = true;
      window.addEventListener('resize', this.handleResize, { passive: true });
      this.spawnParticle();
      this.scheduleNext();
    }

    stop() {
      this.running = false;
      window.clearTimeout(this.timer);
      this.timer = null;
      window.removeEventListener('resize', this.handleResize);
      this.container.replaceChildren();

      if (this.motionListenerAttached) {
        if (this.motionPreference.removeEventListener) {
          this.motionPreference.removeEventListener('change', this.handleMotionChange);
        } else {
          this.motionPreference.removeListener(this.handleMotionChange);
        }
        this.motionListenerAttached = false;
      }
    }

    scheduleNext() {
      if (!this.running) return;

      const isMobile = this.isMobile();
      const interval = isMobile ? randomBetween(900, 1500) : randomBetween(450, 950);
      this.timer = window.setTimeout(() => {
        if (this.container.childElementCount < this.getParticleLimit()) this.spawnParticle();
        this.scheduleNext();
      }, interval);
    }

    spawnParticle() {
      const type = Math.random() < 0.36 ? 'feather' : 'petal';
      const isMobile = this.isMobile();
      const sizeChoices = [
        { min: 13, max: 19, weight: 0.15 },
        { min: 18, max: 28, weight: 0.35 },
        { min: 27, max: 41, weight: 0.35 },
        { min: 39, max: isMobile ? 48 : 58, weight: 0.15 }
      ];
      const choice = this.chooseWeightedSize(sizeChoices);
      const width = randomBetween(choice.min, choice.max);
      const flightDuration = type === 'feather' ? randomBetween(13, 22) : randomBetween(10, 18);
      const rotationStart = randomBetween(-180, 180);
      const rotationDirection = Math.random() < 0.5 ? -1 : 1;
      const rotationTravel = rotationDirection * randomBetween(type === 'feather' ? 100 : 90, type === 'feather' ? 300 : 250);
      const startY = -(width + randomBetween(24, 110));
      const endY = window.innerHeight + width + 100;
      const travelDistance = endY - startY;
      const driftLimit = isMobile ? 44 : 72;
      const opacity = randomBetween(0.42, 0.78);
      const particle = document.createElement('span');
      const image = document.createElement('img');

      particle.className = `falling-particle falling-particle--${type}`;
      particle.style.width = `${width}px`;
      particle.style.left = `${randomBetween(0, 100)}%`;
      particle.style.setProperty('--fall-duration', `${flightDuration}s`);
      particle.style.setProperty('--sway-duration', `${randomBetween(2.4, 5.2)}s`);
      particle.style.setProperty('--particle-opacity', opacity.toFixed(2));
      particle.style.setProperty('--start-y', `${startY}px`);
      particle.style.setProperty('--drop-1', `${Math.round(startY + travelDistance * 0.25)}px`);
      particle.style.setProperty('--drop-2', `${Math.round(startY + travelDistance * 0.5)}px`);
      particle.style.setProperty('--drop-3', `${Math.round(startY + travelDistance * 0.75)}px`);
      particle.style.setProperty('--drop-4', `${endY}px`);

      for (let point = 1; point <= 4; point += 1) {
        const drift = randomBetween(-driftLimit, driftLimit);
        const rotation = rotationStart + rotationTravel * (point / 4) + randomBetween(-18, 18);
        particle.style.setProperty(`--drift-${point}`, `${drift.toFixed(1)}px`);
        particle.style.setProperty(`--rotation-${point}`, `${rotation.toFixed(1)}deg`);
      }
      particle.style.setProperty('--rotation-start', `${rotationStart.toFixed(1)}deg`);

      image.src = choose(assets[type]);
      image.alt = '';
      image.draggable = false;
      particle.append(image);
      particle.addEventListener('animationend', (event) => {
        if (event.target === particle) particle.remove();
      });
      this.container.append(particle);
    }

    isMobile() {
      return window.matchMedia('(max-width: 600px)').matches;
    }

    getParticleLimit() {
      return this.isMobile() ? 9 : 22;
    }

    chooseWeightedSize(choices) {
      let remainingWeight = Math.random();
      for (const choice of choices) {
        remainingWeight -= choice.weight;
        if (remainingWeight <= 0) return choice;
      }
      return choices[choices.length - 1];
    }
  }

  window.FallingAnimation = FallingAnimation;
})();
