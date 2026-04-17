
const SOUND_URLS = {
  CLICK: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3', // Mechanical click
  CORRECT: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3', // Success ding
  WRONG: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3', // Thud
  WIN: 'https://assets.mixkit.co/active_storage/sfx/2012/2012-preview.mp3', // Fanfare
  LOSS: 'https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3', // Game over
};

class AudioManager {
  private sounds: Record<string, HTMLAudioElement> = {};

  constructor() {
    if (typeof window !== 'undefined') {
      Object.entries(SOUND_URLS).forEach(([key, url]) => {
        this.sounds[key] = new Audio(url);
        this.sounds[key].preload = 'auto';
      });
    }
  }

  play(soundKey: keyof typeof SOUND_URLS) {
    const sound = this.sounds[soundKey];
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {
        // Ignore autoplay errors
      });
    }
  }

  // MC-themed aliases
  playKeyPress() { this.play('CLICK'); }
  playCorrectGuess() { this.play('CORRECT'); }
  playIncorrectGuess() { this.play('WRONG'); }
  playWin() { this.play('WIN'); }
  playLoss() { this.play('LOSS'); }
}

export const audioManager = new AudioManager();
