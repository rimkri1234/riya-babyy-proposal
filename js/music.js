(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audioPlayer');
  let currentUrl = null;

  function setTrack(blob, name) {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(blob);
    audio.src = currentUrl;
    $('musicName').textContent = name;
    $('playMusic').textContent = '▶ Play';
  }

  async function restoreTrack() {
    try {
      const saved = await window.MediaStorage.get('music');
      if (!saved || !saved.blob) return;
      setTrack(saved.blob, saved.name);
      $('musicHint').textContent = 'Saved on this device. Press Play to listen.';
    } catch (error) {
      console.error('Could not restore saved music.', error);
      $('musicHint').textContent = 'Could not load saved music. Check browser storage and refresh.';
    }
  }

  async function toggle() {
    if (!audio.src) {
      $('musicHint').textContent = 'Upload an audio file below to play music.';
      return;
    }
    if (audio.paused) {
      try {
        await audio.play();
        $('playMusic').textContent = 'Ⅱ Pause';
        $('musicToggle').innerHTML = '♫ <small>On</small>';
      } catch (error) {
        $('musicHint').textContent = 'Tap Play again to allow audio playback.';
      }
    } else {
      audio.pause();
      $('playMusic').textContent = '▶ Play';
      $('musicToggle').innerHTML = '♫ <small>Music</small>';
    }
  }

  $('musicInput').addEventListener('change', async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    setTrack(file, file.name);
    event.target.value = '';
    try {
      await window.MediaStorage.put({id:'music', type:'music', name:file.name, blob:file});
      $('musicHint').textContent = 'Saved on this device. Press Play to listen.';
      $('storageStatus').textContent = 'Your song is saved on this device.';
      $('storageStatus').classList.remove('storage-error');
    } catch (error) {
      console.error('Could not save uploaded music.', error);
      $('musicHint').textContent = 'Song is ready now, but could not be saved. Check device storage.';
      $('storageStatus').textContent = 'Your song could not be saved. Check device storage and try again.';
      $('storageStatus').classList.add('storage-error');
    }
  });

  $('playMusic').addEventListener('click', toggle);
  $('musicToggle').addEventListener('click', toggle);
  audio.addEventListener('ended', () => {
    $('playMusic').textContent = '▶ Play';
    $('musicToggle').innerHTML = '♫ <small>Music</small>';
  });
  window.addEventListener('beforeunload', () => {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
  });

  restoreTrack();
})();
