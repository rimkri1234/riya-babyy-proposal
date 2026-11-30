(() => {
  const $ = id => document.getElementById(id);
  let photos = [], documents = [], currentSlide = 0, slideTimer = null, recording = false;
  const objectUrls = new Set();
  const nameOne = $('nameOne'), nameTwo = $('nameTwo');
  function applyNames() {
    const a = nameOne.value.trim() || 'Riya', b = nameTwo.value.trim() || 'Babyy';
    $('heroName1').textContent = a; $('heroName2').textContent = b;
    $('letterFrom').textContent = a; $('letterTo').textContent = b;
    $('slideCaption').textContent = `${a} ♥ ${b}`;
    document.title = `${a} ♥ ${b} — A Little Love Story`;
  }
  $('saveNames').addEventListener('click', () => { applyNames(); $('shareStatus').textContent = 'Names updated for this session ♥'; });
  $('openHeart').addEventListener('click', () => $('memories').scrollIntoView({behavior:'smooth'}));
  $('photoInput').addEventListener('change', async event => {
    const files = Array.from(event.target.files || []).filter(isImageFile);
    const items = files.map(file => makeMediaEntry(file, 'photo'));
    photos.push(...items);
    renderGallery(); renderSlide(); event.target.value = '';
    await persistMedia(items, 'Photos');
  });
  $('pdfInput').addEventListener('change', async event => {
    await addDocuments(Array.from(event.target.files || []));
    event.target.value = '';
  });
  $('folderPicker').addEventListener('click', async () => {
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const directory = await window.showDirectoryPicker();
        const files = await readDirectoryFiles(directory);
        await importFolderFiles(files);
      } catch (error) {
        if (error.name !== 'AbortError') $('fileImportStatus').textContent = 'Could not open that folder. Please try again or choose photos/PDFs separately.';
      }
      return;
    }
    if ('webkitdirectory' in $('folderInput')) {
      $('folderInput').click();
      return;
    }
    $('fileImportStatus').textContent = 'Folder selection is not supported in this browser. Use Choose photos or Choose PDF files instead.';
  });
  $('folderInput').addEventListener('change', async event => {
    await importFolderFiles(Array.from(event.target.files || []));
    event.target.value = '';
  });
  async function readDirectoryFiles(directory) {
    const files = [];
    for await (const entry of directory.values()) {
      if (entry.kind === 'file') files.push(await entry.getFile());
      else if (entry.kind === 'directory') files.push(...await readDirectoryFiles(entry));
    }
    return files;
  }
  function isImageFile(file) {
    return file.type.startsWith('image/') || /\.(avif|gif|jpe?g|png|svg|webp|bmp|heic|heif)$/i.test(file.name);
  }
  function makeMediaEntry(file, type) {
    const id = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : `media-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const url = URL.createObjectURL(file);
    objectUrls.add(url);
    return {id, type, name:file.name, blob:file, url};
  }
  async function persistMedia(items, label) {
    if (!items.length) return;
    try {
      await Promise.all(items.map(item => window.MediaStorage.put({
        id:item.id, type:item.type, name:item.name, blob:item.blob
      })));
      setStorageStatus(`${label} saved on this device.`);
    } catch (error) {
      console.error(`Could not save ${label.toLowerCase()} to this device.`, error);
      setStorageStatus(`${label} are visible now, but could not be saved. Check device storage and try again.`, true);
    }
  }
  function setStorageStatus(message, failed = false) {
    const status = $('storageStatus');
    status.textContent = message;
    status.classList.toggle('storage-error', failed);
  }
  async function restoreMedia() {
    try {
      const saved = await window.MediaStorage.getAll();
      saved.forEach(item => {
        if ((item.type !== 'photo' && item.type !== 'pdf') || !item.blob) return;
        const url = URL.createObjectURL(item.blob);
        objectUrls.add(url);
        const restored = {...item, url};
        if (item.type === 'photo') photos.push(restored);
        else documents.push(restored);
      });
      renderGallery();
      renderSlide();
      const restoredCount = photos.length + documents.length;
      setStorageStatus(restoredCount
        ? `Restored ${photos.length} photo${photos.length === 1 ? '' : 's'} and ${documents.length} PDF${documents.length === 1 ? '' : 's'} from this device.`
        : 'Photos, PDFs, and music are saved only on this device.');
    } catch (error) {
      console.error('Could not restore saved gallery items.', error);
      setStorageStatus('Could not load saved files. Check browser storage permissions and refresh.', true);
    }
  }
  async function importFolderFiles(files) {
    const images = files.filter(isImageFile);
    const items = images.map(file => makeMediaEntry(file, 'photo'));
    photos.push(...items);
    await persistMedia(items, 'Photos');
    const pdfCount = await addDocuments(files.filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)), false);
    renderGallery();
    renderSlide();
    const count = images.length + pdfCount;
    $('fileImportStatus').textContent = count
      ? `Added ${images.length} photo${images.length === 1 ? '' : 's'} and ${pdfCount} PDF${pdfCount === 1 ? '' : 's'} from the folder.`
      : 'No photos or PDF files found in that folder.';
  }
  async function addDocuments(files, shouldRender = true) {
    const pdfs = files.filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
    const items = pdfs.map(file => makeMediaEntry(file, 'pdf'));
    documents.push(...items);
    if (shouldRender) renderGallery();
    await persistMedia(items, 'PDF files');
    return pdfs.length;
  }
  function renderDocuments() {
    const grid = $('documentGrid');
    grid.innerHTML = '';
    if (!documents.length) return;
    documents.forEach((document, i) => {
      const card = documentCard(document, i);
      grid.append(card);
    });
  }
  function documentCard(pdf, i) {
    const card = document.createElement('div');
    card.className = 'document-card';
    const icon = document.createElement('span');
    icon.className = 'pdf-icon';
    icon.textContent = 'PDF';
    const name = document.createElement('strong');
    name.textContent = pdf.name;
    const actions = document.createElement('div');
    actions.className = 'document-actions';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'secondary';
    open.textContent = 'Open';
    open.addEventListener('click', () => window.open(pdf.url, '_blank', 'noopener'));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'secondary';
    remove.textContent = 'Remove';
    remove.addEventListener('click', async () => {
      URL.revokeObjectURL(pdf.url);
      objectUrls.delete(pdf.url);
      documents.splice(i, 1);
      renderGallery();
      try {
        await window.MediaStorage.remove(pdf.id);
        setStorageStatus('PDF removed from this device.');
      } catch (error) {
        console.error('Could not remove the saved PDF.', error);
        setStorageStatus('PDF was removed from the page, but its saved copy could not be deleted.', true);
      }
    });
    actions.append(open, remove);
    card.append(icon, name, actions);
    return card;
  }
  function renderGallery() {
    const grid = $('photoGrid'); grid.innerHTML = '';
    if (!photos.length) grid.innerHTML = '<div class="empty-state">Your favourite memories will appear here ✨</div>';
    photos.forEach((photo, i) => {
      const tile = document.createElement('div'); tile.className = 'photo-tile';
      const img = document.createElement('img'); img.src = photo.url; img.alt = photo.name;
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${photo.name}`);
      remove.addEventListener('click', async () => {
        photos.splice(i,1);
        if (photo.url.startsWith('blob:')) { URL.revokeObjectURL(photo.url); objectUrls.delete(photo.url); }
        currentSlide = Math.min(currentSlide, Math.max(0,photos.length-1));
        renderGallery(); renderSlide();
        try {
          await window.MediaStorage.remove(photo.id);
          setStorageStatus('Photo removed from this device.');
        } catch (error) {
          console.error('Could not remove the saved photo.', error);
          setStorageStatus('Photo was removed from the page, but its saved copy could not be deleted.', true);
        }
      });
      tile.append(img,remove); grid.append(tile);
    });
    renderDocuments();
    $('photoCount').textContent = `${photos.length} photo${photos.length===1?'':'s'} · ${documents.length} PDF${documents.length===1?'':'s'}`;
  }
  $('clearPhotos').addEventListener('click', async () => {
    try {
      await window.MediaStorage.clearTypes(['photo', 'pdf']);
    } catch (error) {
      console.error('Could not clear saved gallery items.', error);
      setStorageStatus('Could not clear saved files. Try again after checking browser storage.', true);
      return;
    }
    photos.forEach(p => { if (p.url.startsWith('blob:')) URL.revokeObjectURL(p.url); });
    documents.forEach(d => { if (d.url.startsWith('blob:')) URL.revokeObjectURL(d.url); });
    photos=[]; documents=[]; currentSlide=0;
    renderGallery(); renderSlide(); stopSlideshow();
    setStorageStatus('Photos and PDFs cleared from this device. Your saved music was kept.');
  });
  function renderSlide() {
    const img = $('slideImage'), placeholder = $('slidePlaceholder');
    $('slideCounter').textContent = `${photos.length ? currentSlide+1 : 0} / ${photos.length}`;
    if (!photos.length) { img.hidden=true; img.removeAttribute('src'); placeholder.hidden=false; return; }
    img.src = photos[currentSlide].url; img.alt = photos[currentSlide].name; img.hidden=false; placeholder.hidden=true;
  }
  function moveSlide(delta) { if (!photos.length) { $('videoStatus').textContent='Upload at least one photo first.'; return; } currentSlide=(currentSlide+delta+photos.length)%photos.length; renderSlide(); }
  $('prevSlide').addEventListener('click',()=>moveSlide(-1)); $('nextSlide').addEventListener('click',()=>moveSlide(1));
  function stopSlideshow() { if(slideTimer) clearInterval(slideTimer); slideTimer=null; $('playSlideshow').textContent='▶ Play slideshow'; }
  $('playSlideshow').addEventListener('click', () => {
    if (slideTimer) { stopSlideshow(); return; }
    if (!photos.length) { $('videoStatus').textContent='Upload photos first, then play the slideshow.'; return; }
    $('playSlideshow').textContent='Ⅱ Pause slideshow'; slideTimer=setInterval(()=>moveSlide(1),2500);
  });
  $('giftBouquet').addEventListener('click', () => {
    $('bouquetArt').classList.remove('gift-pop'); void $('bouquetArt').offsetWidth; $('bouquetArt').classList.add('gift-pop');
    $('bouquetMessage').textContent = `A thousand roses for ${nameTwo.value.trim() || 'you'} — and still not enough. ♥`;
    burstHearts();
  });
  $('saveLetter').addEventListener('click', () => {
    const val=$('letterText').value.trim();
    if(!val) { $('letterText').focus(); return; }
    const paper=document.querySelector('.letter-paper');
    let custom=paper.querySelector('.custom-message'); if(!custom){custom=document.createElement('p');custom.className='custom-message';paper.insertBefore(custom,paper.querySelector('.signoff'));}
    custom.textContent=val; $('letterText').value='';
  });
  $('yesBtn').addEventListener('click', () => { const a=nameOne.value.trim()||'Riya', b=nameTwo.value.trim()||'Babyy'; $('proposalReply').textContent=`A little YES, a lot of happiness! ${a} ♥ ${b}`; burstHearts(true); });
  $('notNowBtn').addEventListener('click', () => { $('proposalReply').textContent='Take all the time you need. The love in this little surprise is still yours. ♥'; });
  function burstHearts(big=false) {
    const canvas=$('confetti'), ctx=canvas.getContext('2d'); if(!ctx) return;
    const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2); canvas.width=rect.width*dpr; canvas.height=rect.height*dpr; ctx.scale(dpr,dpr);
    const particles=Array.from({length:big?150:55},()=>({x:rect.width/2+(Math.random()-.5)*90,y:rect.height*.65,dx:(Math.random()-.5)*(big?9:5),dy:-Math.random()*(big?11:7)-2,size:Math.random()*9+4,life:70+Math.random()*40,rot:Math.random()*6}));
    let frame=0; function draw(){ctx.clearRect(0,0,rect.width,rect.height);particles.forEach(p=>{p.x+=p.dx;p.y+=p.dy;p.dy+=.12;p.life--;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=Math.max(0,Math.min(1,p.life/25));ctx.fillStyle=['#ef3650','#e6c68b','#fff0e8','#a30e2a'][Math.floor(Math.random()*4)];ctx.font=`${p.size*2}px serif`;ctx.fillText('♥',0,0);ctx.restore();});frame++;if(frame<100&&particles.some(p=>p.life>0))requestAnimationFrame(draw);else ctx.clearRect(0,0,rect.width,rect.height);}draw();
  }
  $('downloadSlideshow').addEventListener('click', async () => {
    if (!photos.length) { $('videoStatus').textContent='Upload at least one photo before saving a slideshow.'; return; }
    const canvas=document.createElement('canvas'); canvas.width=720; canvas.height=900; const ctx=canvas.getContext('2d');
    if (!canvas.captureStream || !window.MediaRecorder) { $('videoStatus').textContent='This browser cannot export a video here. Try current Chrome on desktop or Android; you can still preview and share the page.'; return; }
    if (recording) return; recording=true; $('downloadSlideshow').disabled=true; $('videoStatus').textContent='Creating your slideshow video… keep this page open.';
    const stream=canvas.captureStream(1); let recorder;
    try { recorder=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm'}); }
    catch(e){recording=false;$('downloadSlideshow').disabled=false;$('videoStatus').textContent='Video export is not supported by this browser.';return;}
    const chunks=[]; recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    recorder.onerror=()=>{recording=false;$('downloadSlideshow').disabled=false;$('videoStatus').textContent='Could not export video in this browser.';};
    recorder.onstop=()=>{const blob=new Blob(chunks,{type:'video/webm'}), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='Riya-Babyy-Love-Story.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);stream.getTracks().forEach(t=>t.stop());recording=false;$('downloadSlideshow').disabled=false;$('videoStatus').textContent='Slideshow saved as a WebM video. Some phones may need a video player that supports WebM.';};
    const a=nameOne.value.trim()||'Riya', b=nameTwo.value.trim()||'Babyy'; let idx=0; recorder.start();
    const drawFrame = async () => {
      if(idx>=photos.length){recorder.stop();return;}
      const img=new Image(); img.onload=()=>{ctx.fillStyle='#100609';ctx.fillRect(0,0,canvas.width,canvas.height);const scale=Math.min(canvas.width/img.width,canvas.height/img.height);const w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h);ctx.fillStyle='#090306cc';ctx.fillRect(0,canvas.height-100,canvas.width,100);ctx.textAlign='center';ctx.fillStyle='#f3d39a';ctx.font='italic 42px Georgia';ctx.fillText(`${a} ♥ ${b}`,canvas.width/2,canvas.height-42);ctx.fillStyle='#fff4ec';ctx.font='20px Georgia';ctx.fillText(`Memory ${idx+1} of ${photos.length}`,canvas.width/2,canvas.height-15);idx++;setTimeout(drawFrame,1800);};img.onerror=()=>{idx++;setTimeout(drawFrame,500)};img.src=photos[idx].url;
    };drawFrame();
  });
  $('shareApp').addEventListener('click', async()=>{const data={title:document.title,text:'A little romantic surprise for Riya ♥ Babyy',url:location.href};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard){await navigator.clipboard.writeText(location.href);$('shareStatus').textContent='Page address copied. Send it to your partner ♥';}else $('shareStatus').textContent='Copy this page address from your browser and share it.';}catch(e){if(e.name!=='AbortError')$('shareStatus').textContent='Sharing was cancelled or is unavailable in this browser.';}});
  $('copyLink').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('shareStatus').textContent='Page address copied ♥';}catch(e){$('shareStatus').textContent='Clipboard is unavailable here. Copy the address from your browser bar.';}});
  applyNames(); renderGallery(); renderSlide(); restoreMedia();
  window.addEventListener('beforeunload',()=>objectUrls.forEach(URL.revokeObjectURL));
})();
