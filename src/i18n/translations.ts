import { Language, VisualMode } from '../types/liquid';

export interface Translations {
  brand: string;
  tagline: string;
  nav: {
    home: string;
    playground: string;
    gallery: string;
    about: string;
    settings: string;
  };
  intro: {
    skip: string;
    loading: string;
  };
  hero: {
    title: string;
    subtitle: string;
    startCreating: string;
    exploreGallery: string;
    hint: string;
  };
  home: {
    modesTitle: string;
    modesDesc: string;
    openMode: string;
    studio3dTitle: string;
    studio3dDesc: string;
    featuresTitle: string;
    featuresDesc: string;
    featureFluidTitle: string;
    featureFluidDesc: string;
    featureExportTitle: string;
    featureExportDesc: string;
    featureModesTitle: string;
    featureModesDesc: string;
    featureAudioTitle: string;
    featureAudioDesc: string;
    ctaTitle: string;
    ctaDesc: string;
  };
  modes: Record<VisualMode, { name: string; desc: string }>;
  playground: {
    controls: string;
    hideControls: string;
    showControls: string;
    tabs: {
      mode: string;
      color: string;
      brush: string;
      fluid: string;
      visual: string;
      image: string;
      aquarium: string;
      presets: string;
    };
    color: {
      primary: string;
      secondary: string;
      customHex: string;
      palettes: string;
      rainbowCycle: string;
      randomColors: string;
      autoFlow: string;
    };
    brush: {
      size: string;
      strength: string;
      flowIntensity: string;
      splashIntensity: string;
      symmetry: string;
      symmetryModes: {
        none: string;
        'mirror-x': string;
        'mirror-y': string;
        quad: string;
        'kaleido-6': string;
        'kaleido-8': string;
      };
    };
    fluid: {
      flowSpeed: string;
      viscosity: string;
      density: string;
      diffusion: string;
      swirl: string;
      gravity: string;
    };
    visual: {
      glow: string;
      blur: string;
      contrast: string;
      brightness: string;
      background: string;
    };
    image: {
      upload: string;
      replace: string;
      remove: string;
      reset: string;
      dropHint: string;
      fit: string;
      cover: string;
      contain: string;
      mode: string;
      elastic: string;
      smear: string;
      elasticDesc: string;
      smearDesc: string;
      strength: string;
      recovery: string;
      dyeMix: string;
      chroma: string;
      emptyHint: string;
      uploadedToast: string;
      removedToast: string;
      invalidFileToast: string;
      tearMode: string;
      tearHint: string;
      tearActivatedToast: string;
      healTears: string;
      healedToast: string;
      cut: string;
      cutDesc: string;
      cutToolSlash: string;
      cutToolGrab: string;
      shredRibbons: string;
      dropLoose: string;
      rehang: string;
      pinStyle: string;
      pinTop: string;
      pinCorners: string;
      pinFrame: string;
      cutGravity: string;
      cutWind: string;
      showFibers: string;
      cutUploadedToast: string;
      cutHint: string;
    };
    aquarium: {
      toggle: string;
      enabledToast: string;
      fishCount: string;
      insectCount: string;
      fleeSensitivity: string;
      feedMode: string;
      dropFood: string;
      scatter: string;
      plants: string;
      caustics: string;
      waterTint: string;
      tints: {
        clear: string;
        emerald: string;
        deep: string;
        sunset: string;
      };
      hint: string;
    };
    presets: {
      namePlaceholder: string;
      savePreset: string;
      saved: string;
      builtIn: string;
      custom: string;
      delete: string;
    };
    actions: {
      undo: string;
      redo: string;
      clear: string;
      randomize: string;
      reset: string;
      pause: string;
      resume: string;
      fullscreen: string;
      exitFullscreen: string;
      export: string;
      downloadPng: string;
      downloadJpg: string;
      exportGif: string;
      encodingGif: string;
      copyImage: string;
      saveToGallery: string;
      burst: string;
      savedToast: string;
      copiedToast: string;
      copyFailToast: string;
      gifDoneToast: string;
      fallbackNotice: string;
      uploadImage: string;
      recordVideo: string;
      stopRecording: string;
      recordingLabel: string;
      videoDoneToast: string;
      videoUnsupportedToast: string;
      micReactive: string;
      micOnToast: string;
      micErrorToast: string;
      shareLink: string;
      shareCopiedToast: string;
      symmetryLabel: string;
      portal: string;
      portalOnToast: string;
      supernova: string;
      supernovaToast: string;
      aquarium: string;
    };
    shortcuts: string;
    gestureHint: string;
  };
  three: {
    objects: {
      sphere: string;
      blob: string;
      cube: string;
      ring: string;
      abstract: string;
    };
    materials: {
      chrome: string;
      iridescent: string;
      obsidian: string;
      ceramic: string;
      emissive: string;
    };
    primaryColor: string;
    accentColor: string;
    speed: string;
    resetCamera: string;
    saveCapture: string;
    hideControls: string;
    showControls: string;
    dragHint: string;
    savedToast: string;
  };
  gallery: {
    title: string;
    subtitle: string;
    filters: {
      all: string;
      saved: string;
      favorites: string;
      '3d': string;
    };
    sortNewest: string;
    sortPopular: string;
    emptySaved: string;
    emptyFavorites: string;
    createNow: string;
    openInPlayground: string;
    download: string;
    delete: string;
    userCreated: string;
    studioStudy: string;
    close: string;
  };
  about: {
    title: string;
    lead: string;
    sectionPhysicsTitle: string;
    sectionPhysicsBody: string;
    sectionCraftTitle: string;
    sectionCraftBody: string;
    sectionLocalTitle: string;
    sectionLocalBody: string;
    shortcutsTitle: string;
    shortcutSpace: string;
    shortcutClear: string;
    shortcutRandom: string;
    shortcutFullscreen: string;
    shortcutUndo: string;
    shortcutPanel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    theme: string;
    dark: string;
    light: string;
    language: string;
    sound: string;
    enableSound: string;
    soundNote: string;
    volume: string;
    performance: string;
    quality: string;
    qualityAuto: string;
    qualityHigh: string;
    qualityMedium: string;
    qualityLow: string;
    reducedMotion: string;
    showIntroOnLoad: string;
    resetAll: string;
    resetConfirm: string;
    resetDone: string;
    replayIntro: string;
  };
  footer: {
    tagline: string;
    localNote: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: 'LIQUID ART',
    tagline: 'Create. Flow. Explore.',
    nav: {
      home: 'Home',
      playground: 'Playground',
      gallery: 'Gallery',
      about: 'About',
      settings: 'Settings',
    },
    intro: {
      skip: 'Skip Intro',
      loading: 'Preparing fluid canvas',
    },
    hero: {
      title: 'LIQUID ART',
      subtitle: 'Turn your movements into living art.',
      startCreating: 'Start Creating',
      exploreGallery: 'Explore Gallery',
      hint: 'Move cursor or tap anywhere to ripple the canvas',
    },
    home: {
      modesTitle: 'Eight distinct visual engines',
      modesDesc: 'Each mode transforms lighting, pigment chemistry, and surface shading in real time.',
      openMode: 'Open in Playground',
      studio3dTitle: 'Interactive 3D Objects',
      studio3dDesc: 'Sculpt, orbit, and inspect organic liquid geometry rendered live in Three.js with studio reflections.',
      featuresTitle: 'Built for pure creative flow',
      featuresDesc: 'Real GPU physics, instant export, and tactile controls without clutter or sign-ups.',
      featureFluidTitle: 'Real-time Navier-Stokes',
      featureFluidDesc: 'Velocity advection, vorticity confinement, pressure projection, and multi-color dye blending at responsive framerates.',
      featureExportTitle: 'Lossless local export',
      featureExportDesc: 'Download crisp PNG, JPG, or animated GIF recordings directly from your live WebGL canvas.',
      featureModesTitle: 'Custom presets & history',
      featureModesDesc: 'Save favorite physics recipes, undo strokes cleanly, and switch visual styles without losing your flow.',
      featureAudioTitle: 'Procedural liquid audio',
      featureAudioDesc: 'Optional Web Audio API soundscapes and gentle droplet chimes reacting to your gesture speed.',
      ctaTitle: 'Ready to shape something living?',
      ctaDesc: 'Step into the full-screen canvas and turn a single swipe into motion, color, and light.',
    },
    modes: {
      rainbow: { name: 'Rainbow', desc: 'Flowing prismatic spectrum trails' },
      neon: { name: 'Neon', desc: 'High-glow luminous electric liquid' },
      chrome: { name: 'Chrome', desc: 'Reflective metallic liquid mercury' },
      ink: { name: 'Ink', desc: 'Dark pigment dispersing through water' },
      holographic: { name: 'Holographic', desc: 'Iridescent thin-film interference sheen' },
      galaxy: { name: 'Galaxy', desc: 'Cosmic nebula currents with star shimmer' },
      fire: { name: 'Fire', desc: 'Buoyant ember turbulence & thermal glow' },
      minimal: { name: 'Minimal', desc: 'Calm monochromatic studio fluid' },
    },
    playground: {
      controls: 'Controls',
      hideControls: 'Hide Panel',
      showControls: 'Controls',
      tabs: {
        mode: 'Modes',
        color: 'Color',
        brush: 'Brush',
        fluid: 'Fluid',
        visual: 'Visual',
        image: 'Image',
        aquarium: 'Aquarium',
        presets: 'Presets',
      },
      color: {
        primary: 'Primary color',
        secondary: 'Secondary color',
        customHex: 'Custom HEX',
        palettes: 'Color palettes',
        rainbowCycle: 'Rainbow cycle',
        randomColors: 'Random colors',
        autoFlow: 'Auto-flow patterns',
      },
      brush: {
        size: 'Brush size',
        strength: 'Brush strength',
        flowIntensity: 'Flow intensity',
        splashIntensity: 'Splash intensity',
        symmetry: 'Symmetry / Kaleidoscope',
        symmetryModes: {
          none: 'Off',
          'mirror-x': 'Mirror X',
          'mirror-y': 'Mirror Y',
          quad: 'Quad',
          'kaleido-6': '6× Mandala',
          'kaleido-8': '8× Mandala',
        },
      },
      fluid: {
        flowSpeed: 'Flow speed',
        viscosity: 'Viscosity',
        density: 'Density',
        diffusion: 'Diffusion',
        swirl: 'Swirl intensity',
        gravity: 'Gravity',
      },
      visual: {
        glow: 'Glow intensity',
        blur: 'Softness / Blur',
        contrast: 'Contrast',
        brightness: 'Brightness',
        background: 'Background color',
      },
      image: {
        upload: 'Upload Image',
        replace: 'Replace',
        remove: 'Remove',
        reset: 'Reset Photo',
        dropHint: 'Drop any image here to liquify it',
        fit: 'Fit mode',
        cover: 'Cover',
        contain: 'Contain',
        mode: 'Liquify mode',
        elastic: 'Elastic Warp',
        smear: 'Dye Smear',
        elasticDesc: 'Distort and snap back like liquid glass',
        smearDesc: 'Flow photo pigments into the fluid simulation',
        strength: 'Liquify strength',
        recovery: 'Recovery speed',
        dyeMix: 'Color overlay',
        chroma: 'Chromatic sheen',
        emptyHint: 'Upload a photo (PNG, JPG, WebP) or drag & drop it onto the canvas to warp, squeeze, and ripple it like liquid.',
        uploadedToast: 'Image loaded with full liquid water effect — press Cut & Hang to slice it!',
        removedToast: 'Image removed',
        invalidFileToast: 'Please choose a valid image file',
        tearMode: 'Tear Mode',
        tearHint: 'Press Tear Mode to rip the photo; while off, full liquid water effect stays active.',
        tearActivatedToast: 'Tear mode ready — drag to rip the photo!',
        healTears: 'Heal Photo',
        healedToast: 'Photo stitched back together',
        cut: 'Cut & Hang',
        cutDesc: 'Real razor cutting, tearing, gravity dangling & swaying strips',
        cutToolSlash: 'Slash / Cut',
        cutToolGrab: 'Grab / Pull',
        shredRibbons: 'Shred Strips',
        dropLoose: 'Drop All',
        rehang: 'Re-hang',
        pinStyle: 'Hanging anchor',
        pinTop: 'Top bar',
        pinCorners: 'Corners',
        pinFrame: 'Full frame',
        cutGravity: 'Gravity',
        cutWind: 'Wind sway',
        showFibers: 'Paper fibers',
        cutUploadedToast: 'Photo hung — drag to cut and watch pieces dangle!',
        cutHint: 'Drag across the photo to slice it into hanging ribbons. Switch to Grab to pull & swing torn flaps.',
      },
      aquarium: {
        toggle: 'Living Aquarium',
        enabledToast: 'Aquarium enabled — move near fish to scatter them!',
        fishCount: 'Fish count',
        insectCount: 'Insects count',
        fleeSensitivity: 'Flee sensitivity',
        feedMode: 'Feed mode (tap)',
        dropFood: 'Drop Food',
        scatter: 'Scatter',
        plants: 'Aquatic plants',
        caustics: 'Light caustics',
        waterTint: 'Water tint',
        tints: {
          clear: 'Clear',
          emerald: 'Emerald',
          deep: 'Deep Sea',
          sunset: 'Sunset',
        },
        hint: 'Touch or move near realistic koi, tetras, and bettas to watch them dart away with water ripples.',
      },
      presets: {
        namePlaceholder: 'Preset name...',
        savePreset: 'Save Preset',
        saved: 'Preset saved',
        builtIn: 'Studio Presets',
        custom: 'Saved Presets',
        delete: 'Delete',
      },
      actions: {
        undo: 'Undo',
        redo: 'Redo',
        clear: 'Clear',
        randomize: 'Randomize',
        reset: 'Reset',
        pause: 'Pause',
        resume: 'Resume',
        fullscreen: 'Fullscreen',
        exitFullscreen: 'Exit Fullscreen',
        export: 'Export',
        downloadPng: 'Download PNG',
        downloadJpg: 'Download JPG',
        exportGif: 'Export Animated GIF',
        encodingGif: 'Encoding GIF...',
        copyImage: 'Copy Image',
        saveToGallery: 'Save to Gallery',
        burst: 'Splash',
        savedToast: 'Artwork saved to your Gallery',
        copiedToast: 'Image copied to clipboard',
        copyFailToast: 'Clipboard copy not available in this browser',
        gifDoneToast: 'Animated GIF downloaded',
        fallbackNotice: 'Running in 2D Canvas compatibility mode',
        uploadImage: 'Image',
        recordVideo: 'Record Video (WebM)',
        stopRecording: 'Stop Recording',
        recordingLabel: 'REC',
        videoDoneToast: 'Video saved to your device',
        videoUnsupportedToast: 'Video recording is not supported in this browser',
        micReactive: 'Mic Flow',
        micOnToast: 'Audio-reactive mode on — play music or speak',
        micErrorToast: 'Microphone access unavailable',
        shareLink: 'Share Link',
        shareCopiedToast: 'Shareable link copied to clipboard',
        symmetryLabel: 'Kaleido',
        portal: 'Portal',
        portalOnToast: 'Black Hole Portal active — drag to bend space, press Supernova to explode!',
        supernova: 'Supernova',
        supernovaToast: 'Supernova shockwave unleashed!',
        aquarium: 'Aquarium',
      },
      shortcuts: 'Space: Pause · C: Clear · R: Randomize · F: Fullscreen · Ctrl+Z: Undo · H: Panel',
      gestureHint: 'Drag to flow · Click to burst · Double-click for mega splash',
    },
    three: {
      objects: {
        sphere: 'Liquid Sphere',
        blob: 'Morphing Blob',
        cube: 'Metallic Cube',
        ring: 'Liquid Ring',
        abstract: 'Floating Abstract',
      },
      materials: {
        chrome: 'Chrome',
        iridescent: 'Iridescent',
        obsidian: 'Obsidian',
        ceramic: 'Ceramic',
        emissive: 'Neon Core',
      },
      primaryColor: 'Primary',
      accentColor: 'Accent',
      speed: 'Speed',
      resetCamera: 'Reset Camera',
      saveCapture: 'Save to Gallery',
      hideControls: 'Hide Controls',
      showControls: 'Show Controls',
      dragHint: 'Drag to rotate · Scroll to zoom',
      savedToast: '3D artwork saved to your Gallery',
    },
    gallery: {
      title: 'Artwork Gallery',
      subtitle: 'Curated real-time procedural studies alongside creations saved from your browser.',
      filters: {
        all: 'All',
        saved: 'My Creations',
        favorites: 'Favorites',
        '3d': '3D Objects',
      },
      sortNewest: 'Newest',
      sortPopular: 'Popular',
      emptySaved: 'No saved creations yet. Create a liquid composition in the Playground or 3D Studio and save it locally.',
      emptyFavorites: 'No favorites yet. Click the heart on any piece to bookmark it here.',
      createNow: 'Start Creating',
      openInPlayground: 'Try Style',
      download: 'Download',
      delete: 'Remove',
      userCreated: 'Your creation',
      studioStudy: 'Studio study',
      close: 'Close',
    },
    about: {
      title: 'A living canvas in your browser',
      lead: 'LIQUID ART blends Eulerian fluid physics, custom GLSL shading, and procedural 3D sculpture into an expressive instrument anyone can play.',
      sectionPhysicsTitle: 'Real GPU fluid dynamics',
      sectionPhysicsBody: 'Every stroke injects momentum and pigment into coupled velocity and dye fields. Each frame computes curl, vorticity confinement, divergence, pressure solving, and semi-Lagrangian advection directly on your graphics card.',
      sectionCraftTitle: 'Tactile, immediate expression',
      sectionCraftBody: 'No accounts, no cloud queues, no pre-rendered loops. Whether you drag slowly in Ink mode or trigger double-click explosions in Neon mode, every pixel responds directly to your touch.',
      sectionLocalTitle: 'Private local storage',
      sectionLocalBody: 'Your presets, favorites, settings, and saved artworks remain strictly inside your browser storage. Export PNG, JPG, or animated GIF files anytime.',
      shortcutsTitle: 'Keyboard shortcuts',
      shortcutSpace: 'Pause or resume simulation',
      shortcutClear: 'Clear the fluid canvas',
      shortcutRandom: 'Randomize colors and splash',
      shortcutFullscreen: 'Toggle fullscreen mode',
      shortcutUndo: 'Undo last change',
      shortcutPanel: 'Hide or show controls',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Tune visuals, audio, language, and simulation performance.',
      appearance: 'Appearance',
      theme: 'Interface theme',
      dark: 'Dark',
      light: 'Light',
      language: 'Language',
      sound: 'Sound',
      enableSound: 'Ambient liquid sound effects',
      soundNote: 'Disabled by default. Uses procedural Web Audio synthesis only when turned on.',
      volume: 'Volume',
      performance: 'Performance',
      quality: 'Simulation quality',
      qualityAuto: 'Auto',
      qualityHigh: 'High',
      qualityMedium: 'Medium',
      qualityLow: 'Low',
      reducedMotion: 'Reduced motion',
      showIntroOnLoad: 'Play intro animation on reload',
      resetAll: 'Reset All Settings',
      resetConfirm: 'Reset all settings to defaults? Saved artworks will be kept.',
      resetDone: 'Settings reset to defaults',
      replayIntro: 'Replay Intro',
    },
    footer: {
      tagline: 'Create. Flow. Explore.',
      localNote: 'Real-time WebGL & Three.js studio · Stored locally in your browser',
    },
  },
  uz: {
    brand: 'LIQUID ART',
    tagline: 'Yarat. Oq. Kashf et.',
    nav: {
      home: 'Bosh sahifa',
      playground: 'Maydoncha',
      gallery: 'Galereya',
      about: 'Haqida',
      settings: 'Sozlamalar',
    },
    intro: {
      skip: 'Oʻtkazib yuborish',
      loading: 'Suyuqlik maydoni tayyorlanmoqda',
    },
    hero: {
      title: 'LIQUID ART',
      subtitle: 'Harakatlaringizni jonli sanʼatga aylantiring.',
      startCreating: 'Yaratishni boshlash',
      exploreGallery: 'Galereyani koʻrish',
      hint: 'Suyuqlikni harakatlantirish uchun kursorni siljiting yoki bosing',
    },
    home: {
      modesTitle: 'Sakkizta noyob vizual rejim',
      modesDesc: 'Har bir rejim yorugʻlik, rang va sirt aksini real vaqtda oʻzgartiradi.',
      openMode: 'Maydonchada ochish',
      studio3dTitle: 'Interaktiv 3D obyektlar',
      studio3dDesc: 'Three.js yordamida real vaqtda yaratilgan suyuq 3D shakllarni aylantiring va sozlang.',
      featuresTitle: 'Sof ijodiy oqim uchun yaratilgan',
      featuresDesc: 'Haqiqiy GPU fizikasi, tezkor eksport va roʻyxatdan oʻtishsiz qulay boshqaruv.',
      featureFluidTitle: 'Real vaqt Navier-Stokes',
      featureFluidDesc: 'Tezlik maydoni, girdob kuchi, bosim hisobi va koʻp rangli aralashtirish.',
      featureExportTitle: 'Sifatli eksport',
      featureExportDesc: 'WebGL rasmlarini PNG, JPG yoki animatsion GIF sifatida yuklab oling.',
      featureModesTitle: 'Shaxsiy andozalar va tarix',
      featureModesDesc: 'Sevimli sozlamalaringizni saqlang va harakatlarni bekor qiling.',
      featureAudioTitle: 'Suyuqlik tovushlari',
      featureAudioDesc: 'Harakat tezligiga moslashuvchi ixtiyoriy Web Audio tovush effektlari.',
      ctaTitle: 'Jonli asar yaratishga tayyormisiz?',
      ctaDesc: 'Toʻliq ekranli maydonchaga kiring va bir harakat bilan rangli oqim yarating.',
    },
    modes: {
      rainbow: { name: 'Kamalak', desc: 'Oqib yuruvchi rang-barang spektr izlari' },
      neon: { name: 'Neon', desc: 'Yorqin porlovchi elektr suyuqlik' },
      chrome: { name: 'Xrom', desc: 'Aks etuvchi metall simob effekti' },
      ink: { name: 'Siyoh', desc: 'Suvda tarqaluvchi quyuq siyoh' },
      holographic: { name: 'Golografik', desc: 'Tovlanuvchi kamalak aks ettirish' },
      galaxy: { name: 'Galaktika', desc: 'Yulduzli kosmik tumanlik oqimi' },
      fire: { name: 'Olov', desc: 'Issiq alanga va koʻtariluvchi uchqunlar' },
      minimal: { name: 'Minimal', desc: 'Sokin monoxrom studiya oqimi' },
    },
    playground: {
      controls: 'Boshqaruv',
      hideControls: 'Yashirish',
      showControls: 'Boshqaruv',
      tabs: {
        mode: 'Rejimlar',
        color: 'Rang',
        brush: 'Moʻyqalam',
        fluid: 'Suyuqlik',
        visual: 'Vizual',
        image: 'Rasm',
        aquarium: 'Akvarium',
        presets: 'Andozalar',
      },
      color: {
        primary: 'Asosiy rang',
        secondary: 'Ikkinchi rang',
        customHex: 'HEX kod',
        palettes: 'Rang palitralari',
        rainbowCycle: 'Kamalak aylanishi',
        randomColors: 'Tasodifiy ranglar',
        autoFlow: 'Avtomatik oqim',
      },
      brush: {
        size: 'Moʻyqalam oʻlchami',
        strength: 'Kuchi',
        flowIntensity: 'Oqim jadalligi',
        splashIntensity: 'Sachrash kuchi',
        symmetry: 'Simmetriya / Kaleydoskop',
        symmetryModes: {
          none: 'Oʻchiq',
          'mirror-x': 'Koʻzgu X',
          'mirror-y': 'Koʻzgu Y',
          quad: '4x',
          'kaleido-6': '6x Mandala',
          'kaleido-8': '8x Mandala',
        },
      },
      fluid: {
        flowSpeed: 'Oqim tezligi',
        viscosity: 'Qovushqoqlik',
        density: 'Zichlik',
        diffusion: 'Diffuziya',
        swirl: 'Girdob kuchi',
        gravity: 'Tortishish kuchi',
      },
      visual: {
        glow: 'Porlash kuchi',
        blur: 'Yumshoqlik',
        contrast: 'Kontrast',
        brightness: 'Yorqinlik',
        background: 'Fon rangi',
      },
      image: {
        upload: 'Rasm yuklash',
        replace: 'Almashtirish',
        remove: 'Oʻchirish',
        reset: 'Asliga qaytarish',
        dropHint: 'Suyuqlikka aylantirish uchun rasmni shu yerga tashlang',
        fit: 'Joylashuv',
        cover: 'Toʻldirish',
        contain: 'Sigʻdirish',
        mode: 'Suyuqlik rejimi',
        elastic: 'Elastik toʻlqin',
        smear: 'Boʻyoq oqimi',
        elasticDesc: 'Rasm suyuq shisha kabi choʻziladi va tez tiklanadi',
        smearDesc: 'Rasm ranglari suyuqlik oqimiga qoʻshilib oqadi',
        strength: 'Buzilish kuchi',
        recovery: 'Tiklanish tezligi',
        dyeMix: 'Rang qoplamasi',
        chroma: 'Xromatik tovlanish',
        emptyHint: 'Rasmni (PNG, JPG, WebP) yuklang yoki maydonchaga tashlang — bosing, siqing va suyuqlik kabi oʻynang.',
        uploadedToast: 'Rasm toʻliq suv effekti bilan yuklandi — kesish uchun «Kesib osish» tugmasini bosing!',
        removedToast: 'Rasm oʻchirildi',
        invalidFileToast: 'Iltimos, toʻgʻri rasm faylini tanlang',
        tearMode: 'Yirtish rejimi',
        tearHint: 'Faqat tugma yoqilganda yirtiladi; oʻchiq holatda toʻliq suv effekti ishlaydi.',
        tearActivatedToast: 'Yirtish rejimi yoqildi — rasmni tortib yirting!',
        healTears: 'Tiklash',
        healedToast: 'Rasm qayta tiklandi',
        cut: 'Kesib osish',
        cutDesc: 'Haqiqiy kesilib, uzilib, gravitatsiya bilan osilib tebranadi',
        cutToolSlash: 'Kesish',
        cutToolGrab: 'Tortish',
        shredRibbons: 'Lentalarga boʻlish',
        dropLoose: 'Uzib tashlash',
        rehang: 'Qayta osish',
        pinStyle: 'Osish usuli',
        pinTop: 'Yuqoridan',
        pinCorners: 'Burchakdan',
        pinFrame: 'Ramkadan',
        cutGravity: 'Tortishish',
        cutWind: 'Shamol tebranishi',
        showFibers: 'Qogʻoz tolalari',
        cutUploadedToast: 'Rasm osildi — sudrab kesing, boʻlaklari uzilib osilib qoladi!',
        cutHint: 'Rasm ustidan sudrab kesing — qismlar uzilib osilib tebranadi. Tortish rejimi bilan ularni siljiting.',
      },
      aquarium: {
        toggle: 'Jonli akvarium',
        enabledToast: 'Akvarium yoqildi — baliqlarga yaqinlashsangiz qochadi!',
        fishCount: 'Baliqlar soni',
        insectCount: 'Hashoratlar soni',
        fleeSensitivity: 'Qochish sezgirligi',
        feedMode: 'Ovqat berish (bosish)',
        dropFood: 'Ovqat tashlash',
        scatter: 'Qoʻrqitish',
        plants: 'Suv oʻtlari',
        caustics: 'Yorugʻlik nurlari',
        waterTint: 'Suv rangi',
        tints: {
          clear: 'Tiniq',
          emerald: 'Zumrad',
          deep: 'Chuqur',
          sunset: 'Shafaq',
        },
        hint: 'Baliqlarga tegsangiz yoki yaqinlashsangiz toʻlqin va pufakchalar bilan qochib ketadi.',
      },
      presets: {
        namePlaceholder: 'Andoza nomi...',
        savePreset: 'Saqlash',
        saved: 'Andoza saqlandi',
        builtIn: 'Studiya andozalari',
        custom: 'Saqlangan andozalar',
        delete: 'Oʻchirish',
      },
      actions: {
        undo: 'Bekor qilish',
        redo: 'Qaytarish',
        clear: 'Tozalash',
        randomize: 'Tasodifiy',
        reset: 'Qayta tiklash',
        pause: 'Toʻxtatish',
        resume: 'Davom etish',
        fullscreen: 'Toʻliq ekran',
        exitFullscreen: 'Chiqish',
        export: 'Eksport',
        downloadPng: 'PNG yuklab olish',
        downloadJpg: 'JPG yuklab olish',
        exportGif: 'GIF eksport qilish',
        encodingGif: 'GIF yaratilmoqda...',
        copyImage: 'Nusxa olish',
        saveToGallery: 'Galereyaga saqlash',
        burst: 'Sachratish',
        savedToast: 'Asar galereyaga saqlandi',
        copiedToast: 'Rasm nusxalandi',
        copyFailToast: 'Bu brauzerda nusxalash qoʻllab-quvvatlanmaydi',
        gifDoneToast: 'GIF yuklab olindi',
        fallbackNotice: '2D Canvas moslik rejimida ishlamoqda',
        uploadImage: 'Rasm',
        recordVideo: 'Video yozish (WebM)',
        stopRecording: 'Yozishni toʻxtatish',
        recordingLabel: 'YOZUV',
        videoDoneToast: 'Video yuklab olindi',
        videoUnsupportedToast: 'Bu brauzerda video yozish qoʻllab-quvvatlanmaydi',
        micReactive: 'Musiqa',
        micOnToast: 'Mikrofon rejimi yoqildi — musiqa qoʻying yoki gapiring',
        micErrorToast: 'Mikrofonga ruxsat berilmadi',
        shareLink: 'Havola',
        shareCopiedToast: 'Ulashish havolasi nusxalandi',
        symmetryLabel: 'Kaleydo',
        portal: 'Portal',
        portalOnToast: 'Qora tuynuk yoqildi — sudrab fazo egilishini koʻring, portlatish uchun Supernova!',
        supernova: 'Supernova',
        supernovaToast: 'Supernova toʻlqini portladi!',
        aquarium: 'Akvarium',
      },
      shortcuts: 'Space: Pauza · C: Tozalash · R: Tasodifiy · F: Toʻliq ekran · Ctrl+Z: Bekor · H: Panel',
      gestureHint: 'Sudrab oqizing · Bosib portlating · Ikki marta bosib katta sachrash',
    },
    three: {
      objects: {
        sphere: 'Suyuq sfera',
        blob: 'Shakl oʻzgaruvchi',
        cube: 'Metall kub',
        ring: 'Suyuq halqa',
        abstract: 'Suzuvchi shakl',
      },
      materials: {
        chrome: 'Xrom',
        iridescent: 'Tovlanuvchi',
        obsidian: 'Obsidian',
        ceramic: 'Keramika',
        emissive: 'Neon yadro',
      },
      primaryColor: 'Asosiy',
      accentColor: 'Qoʻshimcha',
      speed: 'Tezlik',
      resetCamera: 'Kamerani tiklash',
      saveCapture: 'Galereyaga saqlash',
      hideControls: 'Yashirish',
      showControls: 'Koʻrsatish',
      dragHint: 'Aylantirish uchun sudrang · Kattalashtirish uchun aylantiring',
      savedToast: '3D asar galereyaga saqlandi',
    },
    gallery: {
      title: 'Sanʼat Galereyasi',
      subtitle: 'Studiya namunalari va brauzeringizda saqlangan shaxsiy ishlaringiz.',
      filters: {
        all: 'Barchasi',
        saved: 'Mening ishlarim',
        favorites: 'Sevimlilar',
        '3d': '3D obyektlar',
      },
      sortNewest: 'Yangi',
      sortPopular: 'Mashhur',
      emptySaved: 'Hozircha saqlangan ishlar yoʻq. Maydoncha yoki 3D studiyada asar yarating va saqlang.',
      emptyFavorites: 'Sevimlilar roʻyxati boʻsh. Yoqqan asarga yurakcha bosing.',
      createNow: 'Yaratishni boshlash',
      openInPlayground: 'Uslubni sinash',
      download: 'Yuklab olish',
      delete: 'Oʻchirish',
      userCreated: 'Sizning ishingiz',
      studioStudy: 'Studiya ishi',
      close: 'Yopish',
    },
    about: {
      title: 'Brauzeringizdagi jonli tuval',
      lead: 'LIQUID ART suyuqlik fizikasi, GLSL sheyderlari va 3D haykaltaroshlikni barcha uchun qulay ijodiy vositada birlashtiradi.',
      sectionPhysicsTitle: 'Haqiqiy GPU dinamikasi',
      sectionPhysicsBody: 'Har bir harakat tezlik va rang maydoniga impuls beradi. Har bir kadrda girdob, bosim va diffuziya videokartada hisoblanadi.',
      sectionCraftTitle: 'Tezkor va sezgir ijod',
      sectionCraftBody: 'Roʻyxatdan oʻtishsiz va tayyor videolarsiz — har bir piksel bevosita barmoq yoki kursor harakatingizga javob beradi.',
      sectionLocalTitle: 'Mahalliy saqlash',
      sectionLocalBody: 'Barcha andozalar, sevimlilar va saqlangan asarlar faqat brauzeringiz xotirasida saqlanadi.',
      shortcutsTitle: 'Klaviatura qisqa tugmalari',
      shortcutSpace: 'Simulyatsiyani toʻxtatish/davom ettirish',
      shortcutClear: 'Tuvalni tozalash',
      shortcutRandom: 'Ranglarni tasodifiy aralashtirish',
      shortcutFullscreen: 'Toʻliq ekran rejimi',
      shortcutUndo: 'Oxirgi amalni bekor qilish',
      shortcutPanel: 'Panelni yashirish/koʻrsatish',
    },
    settings: {
      title: 'Sozlamalar',
      subtitle: 'Koʻrinish, tovush, til va simulyatsiya sifatini sozlang.',
      appearance: 'Koʻrinish',
      theme: 'Interfeys mavzusi',
      dark: 'Qorongʻi',
      light: 'Yorugʻ',
      language: 'Til',
      sound: 'Tovush',
      enableSound: 'Suyuqlik tovush effektlari',
      soundNote: 'Standart holatda oʻchirilgan. Yoqilganda Web Audio orqali ishlaydi.',
      volume: 'Ovoz balandligi',
      performance: 'Samaradorlik',
      quality: 'Simulyatsiya sifati',
      qualityAuto: 'Avto',
      qualityHigh: 'Yuqori',
      qualityMedium: 'Oʻrta',
      qualityLow: 'Past',
      reducedMotion: 'Kamaytirilgan animatsiya',
      showIntroOnLoad: 'Sahifa ochilganda kirish animatsiyasi',
      resetAll: 'Barcha sozlamalarni tiklash',
      resetConfirm: 'Barcha sozlamalar standart holatga qaytarilsinmi?',
      resetDone: 'Sozlamalar tiklandi',
      replayIntro: 'Kirishni qayta koʻrish',
    },
    footer: {
      tagline: 'Yarat. Oq. Kashf et.',
      localNote: 'Real vaqt WebGL va Three.js studiyasi · Brauzerda mahalliy saqlanadi',
    },
  },
  ru: {
    brand: 'LIQUID ART',
    tagline: 'Твори. Теки. Исследуй.',
    nav: {
      home: 'Главная',
      playground: 'Песочница',
      gallery: 'Галерея',
      about: 'О проекте',
      settings: 'Настройки',
    },
    intro: {
      skip: 'Пропустить',
      loading: 'Подготовка жидкого холста',
    },
    hero: {
      title: 'LIQUID ART',
      subtitle: 'Превратите ваши движения в живое искусство.',
      startCreating: 'Начать творить',
      exploreGallery: 'Открыть галерею',
      hint: 'Двигайте курсор или коснитесь экрана, чтобы создать волны',
    },
    home: {
      modesTitle: 'Восемь визуальных режимов',
      modesDesc: 'Каждый режим меняет освещение, поведение пигмента и оптику поверхности в реальном времени.',
      openMode: 'Открыть в песочнице',
      studio3dTitle: 'Интерактивные 3D-объекты',
      studio3dDesc: 'Вращайте и настраивайте органическую 3D-геометрию в Three.js со студийными отражениями.',
      featuresTitle: 'Создано для чистого потока',
      featuresDesc: 'Реальная физика на GPU, мгновенный экспорт и тактильное управление без регистрации.',
      featureFluidTitle: 'Навье-Стокс в реальном времени',
      featureFluidDesc: 'Поля скорости, завихрения, расчёт давления и естественное смешивание красок.',
      featureExportTitle: 'Экспорт без потерь',
      featureExportDesc: 'Сохраняйте PNG, JPG или анимированный GIF напрямую с вашего WebGL-холста.',
      featureModesTitle: 'Пресеты и история',
      featureModesDesc: 'Сохраняйте любимые настройки физики и отменяйте шаги в любой момент.',
      featureAudioTitle: 'Процедурный звук',
      featureAudioDesc: 'Ненавязчивый эмбиент и капли через Web Audio API, реагирующие на скорость жеста.',
      ctaTitle: 'Готовы создать что-то живое?',
      ctaDesc: 'Перейдите на полноэкранный холст и превратите одно движение в поток света и цвета.',
    },
    modes: {
      rainbow: { name: 'Радуга', desc: 'Переливающийся призматический спектр' },
      neon: { name: 'Неон', desc: 'Ярко светящаяся электрическая жидкость' },
      chrome: { name: 'Хром', desc: 'Зеркальная металлическая ртуть' },
      ink: { name: 'Чернила', desc: 'Тёмный пигмент, растекающийся в воде' },
      holographic: { name: 'Голограмма', desc: 'Радужная тонкоплёночная интерференция' },
      galaxy: { name: 'Галактика', desc: 'Космические туманности со звёздами' },
      fire: { name: 'Огонь', desc: 'Восходящее пламя и тепловое свечение' },
      minimal: { name: 'Минимал', desc: 'Элегантная монохромная графика' },
    },
    playground: {
      controls: 'Панель',
      hideControls: 'Скрыть',
      showControls: 'Панель',
      tabs: {
        mode: 'Режимы',
        color: 'Цвет',
        brush: 'Кисть',
        fluid: 'Физика',
        visual: 'Вид',
        image: 'Фото',
        aquarium: 'Аквариум',
        presets: 'Пресеты',
      },
      color: {
        primary: 'Основной цвет',
        secondary: 'Дополнительный',
        customHex: 'Свой HEX',
        palettes: 'Палитры',
        rainbowCycle: 'Радужный цикл',
        randomColors: 'Случайные цвета',
        autoFlow: 'Авто-узоры',
      },
      brush: {
        size: 'Размер кисти',
        strength: 'Сила кисти',
        flowIntensity: 'Интенсивность потока',
        splashIntensity: 'Сила всплеска',
        symmetry: 'Симметрия / Калейдоскоп',
        symmetryModes: {
          none: 'Выкл',
          'mirror-x': 'Зеркало X',
          'mirror-y': 'Зеркало Y',
          quad: 'Квадро',
          'kaleido-6': '6x Мандала',
          'kaleido-8': '8x Мандала',
        },
      },
      fluid: {
        flowSpeed: 'Скорость потока',
        viscosity: 'Вязкость',
        density: 'Плотность',
        diffusion: 'Диффузия',
        swirl: 'Завихрение',
        gravity: 'Гравитация',
      },
      visual: {
        glow: 'Свечение',
        blur: 'Размытие',
        contrast: 'Контраст',
        brightness: 'Яркость',
        background: 'Цвет фона',
      },
      image: {
        upload: 'Загрузить фото',
        replace: 'Заменить',
        remove: 'Убрать',
        reset: 'Сбросить фото',
        dropHint: 'Перетащите фото сюда, чтобы превратить его в жидкость',
        fit: 'Масштаб',
        cover: 'Заполнить',
        contain: 'Вместить',
        mode: 'Режим жидкости',
        elastic: 'Эластичная волна',
        smear: 'Растекание',
        elasticDesc: 'Искажает фото как жидкое стекло с быстрым возвратом',
        smearDesc: 'Вливает пигменты фото прямо в поток жидкости',
        strength: 'Сила искажения',
        recovery: 'Скорость возврата',
        dyeMix: 'Смешение цвета',
        chroma: 'Хроматический блик',
        emptyHint: 'Загрузите изображение (PNG, JPG, WebP) или перетащите на холст, чтобы искажать и сжимать его как жидкость.',
        uploadedToast: 'Фото загружено с полным эффектом воды — нажмите «Разрез и висение», чтобы резать!',
        removedToast: 'Фото удалено',
        invalidFileToast: 'Пожалуйста, выберите файл изображения',
        tearMode: 'Разрыв фото',
        tearHint: 'Работает только при включённой кнопке; иначе действует полный эффект воды.',
        tearActivatedToast: 'Режим разрыва включён — тяните, чтобы порвать!',
        healTears: 'Зашить фото',
        healedToast: 'Разрывы восстановлены',
        cut: 'Разрез и висение',
        cutDesc: 'Реалистичная резка, отрыв, гравитация и раскачивание лент',
        cutToolSlash: 'Резать',
        cutToolGrab: 'Тянуть',
        shredRibbons: 'Нарезать ленты',
        dropLoose: 'Оторвать всё',
        rehang: 'Повесить заново',
        pinStyle: 'Крепление',
        pinTop: 'Сверху',
        pinCorners: 'За углы',
        pinFrame: 'По рамке',
        cutGravity: 'Гравитация',
        cutWind: 'Ветер',
        showFibers: 'Волокна бумаги',
        cutUploadedToast: 'Фото подвешено — проведите линию, чтобы разрезать!',
        cutHint: 'Проведите по фото, чтобы разрезать на висящие полосы. В режиме «Тянуть» раскачивайте куски.',
      },
      aquarium: {
        toggle: 'Живой аквариум',
        enabledToast: 'Аквариум включён — приблизьтесь к рыбам, и они уплывут!',
        fishCount: 'Количество рыб',
        insectCount: 'Насекомые',
        fleeSensitivity: 'Реакция побега',
        feedMode: 'Кормление (клик)',
        dropFood: 'Бросить корм',
        scatter: 'Разогнать',
        plants: 'Водоросли',
        caustics: 'Блики света',
        waterTint: 'Оттенок воды',
        tints: {
          clear: 'Чистая',
          emerald: 'Изумруд',
          deep: 'Глубина',
          sunset: 'Закат',
        },
        hint: 'Коснитесь или наведите курсор на рыб — они резко уплывут, создавая волны.',
      },
      presets: {
        namePlaceholder: 'Название пресета...',
        savePreset: 'Сохранить',
        saved: 'Пресет сохранён',
        builtIn: 'Студийные пресеты',
        custom: 'Мои пресеты',
        delete: 'Удалить',
      },
      actions: {
        undo: 'Отменить',
        redo: 'Повторить',
        clear: 'Очистить',
        randomize: 'Случайно',
        reset: 'Сбросить',
        pause: 'Пауза',
        resume: 'Продолжить',
        fullscreen: 'Полный экран',
        exitFullscreen: 'Свернуть',
        export: 'Экспорт',
        downloadPng: 'Скачать PNG',
        downloadJpg: 'Скачать JPG',
        exportGif: 'Экспорт GIF',
        encodingGif: 'Сборка GIF...',
        copyImage: 'Копировать',
        saveToGallery: 'В галерею',
        burst: 'Всплеск',
        savedToast: 'Работа сохранена в галерею',
        copiedToast: 'Изображение скопировано',
        copyFailToast: 'Буфер обмена недоступен в этом браузере',
        gifDoneToast: 'Анимированный GIF скачан',
        fallbackNotice: 'Режим совместимости Canvas 2D',
        uploadImage: 'Фото',
        recordVideo: 'Запись видео (WebM)',
        stopRecording: 'Остановить запись',
        recordingLabel: 'ЗАП',
        videoDoneToast: 'Видео сохранено на устройство',
        videoUnsupportedToast: 'Запись видео не поддерживается в этом браузере',
        micReactive: 'Микрофон',
        micOnToast: 'Аудио-режим включён — включите музыку или говорите',
        micErrorToast: 'Нет доступа к микрофону',
        shareLink: 'Ссылка',
        shareCopiedToast: 'Ссылка на сцену скопирована',
        symmetryLabel: 'Калейдо',
        portal: 'Портал',
        portalOnToast: 'Чёрная дыра активна — двигайте её, нажмите Supernova для взрыва!',
        supernova: 'Supernova',
        supernovaToast: 'Ударная волна Supernova запущена!',
        aquarium: 'Аквариум',
      },
      shortcuts: 'Space: Пауза · C: Очистить · R: Случайно · F: Полный экран · Ctrl+Z: Отмена · H: Панель',
      gestureHint: 'Тяните для потока · Клик — всплеск · Двойной клик — взрыв',
    },
    three: {
      objects: {
        sphere: 'Жидкая сфера',
        blob: 'Морфинг-капля',
        cube: 'Металлический куб',
        ring: 'Жидкое кольцо',
        abstract: 'Абстракция',
      },
      materials: {
        chrome: 'Хром',
        iridescent: 'Перламутр',
        obsidian: 'Обсидиан',
        ceramic: 'Керамика',
        emissive: 'Неон',
      },
      primaryColor: 'Основной',
      accentColor: 'Акцент',
      speed: 'Скорость',
      resetCamera: 'Сброс камеры',
      saveCapture: 'В галерею',
      hideControls: 'Скрыть',
      showControls: 'Управление',
      dragHint: 'Тяните для вращения · Колесо — масштаб',
      savedToast: '3D-работа сохранена в галерею',
    },
    gallery: {
      title: 'Галерея работ',
      subtitle: 'Процедурные студийные этюды и работы, сохранённые в вашем браузере.',
      filters: {
        all: 'Все',
        saved: 'Мои работы',
        favorites: 'Избранное',
        '3d': '3D-объекты',
      },
      sortNewest: 'Новые',
      sortPopular: 'Популярные',
      emptySaved: 'Пока нет сохранённых работ. Создайте композицию в песочнице или 3D-студии и сохраните её.',
      emptyFavorites: 'В избранном пока пусто. Нажмите на сердце на любой работе.',
      createNow: 'Начать творить',
      openInPlayground: 'Повторить стиль',
      download: 'Скачать',
      delete: 'Удалить',
      userCreated: 'Ваша работа',
      studioStudy: 'Этюд студии',
      close: 'Закрыть',
    },
    about: {
      title: 'Живой холст прямо в браузере',
      lead: 'LIQUID ART объединяет физику жидкости, GLSL-шейдеры и 3D-скульптуру в выразительный инструмент для творчества.',
      sectionPhysicsTitle: 'Реальная динамика на GPU',
      sectionPhysicsBody: 'Каждое движение передаёт импульс и пигмент в поля скорости и цвета. Завихрения, давление и диффузия рассчитываются на видеокарте.',
      sectionCraftTitle: 'Мгновенный отклик',
      sectionCraftBody: 'Без аккаунтов и предзаписанных видео — каждый пиксель отвечает напрямую на ваши жесты.',
      sectionLocalTitle: 'Локальное хранение',
      sectionLocalBody: 'Пресеты, избранное, настройки и сохранённые работы хранятся только в вашем браузере.',
      shortcutsTitle: 'Горячие клавиши',
      shortcutSpace: 'Пауза или продолжение',
      shortcutClear: 'Очистить холст',
      shortcutRandom: 'Случайные цвета и всплеск',
      shortcutFullscreen: 'Полный экран',
      shortcutUndo: 'Отменить действие',
      shortcutPanel: 'Скрыть или показать панель',
    },
    settings: {
      title: 'Настройки',
      subtitle: 'Управляйте темой, языком, звуком и качеством симуляции.',
      appearance: 'Оформление',
      theme: 'Тема интерфейса',
      dark: 'Тёмная',
      light: 'Светлая',
      language: 'Язык',
      sound: 'Звук',
      enableSound: 'Звуковые эффекты жидкости',
      soundNote: 'По умолчанию выключено. Используется процедурный синтез Web Audio.',
      volume: 'Громкость',
      performance: 'Производительность',
      quality: 'Качество симуляции',
      qualityAuto: 'Авто',
      qualityHigh: 'Высокое',
      qualityMedium: 'Среднее',
      qualityLow: 'Низкое',
      reducedMotion: 'Уменьшение движения',
      showIntroOnLoad: 'Показывать интро при запуске',
      resetAll: 'Сбросить все настройки',
      resetConfirm: 'Сбросить настройки по умолчанию? Сохранённые работы останутся.',
      resetDone: 'Настройки сброшены',
      replayIntro: 'Повторить интро',
    },
    footer: {
      tagline: 'Твори. Теки. Исследуй.',
      localNote: 'Студия WebGL и Three.js · Данные хранятся локально в браузере',
    },
  },
};
