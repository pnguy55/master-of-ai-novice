 (() => {
   const baseMeta = document.querySelector('meta[name="app-base"]');
   const BASE = baseMeta ? baseMeta.content.replace(/\/$/, '') : '';
   const PRODUCT_KEY = 'novice';
 
   const byId = (id) => document.getElementById(id);
   const toPath = (path) => {
     if (!path) return '';
     if (path.startsWith('http') || path.startsWith('mailto:')) {
       return path;
     }
     return `${BASE}${path}`;
   };
 
   const fetchJson = async (path) => {
     const response = await fetch(toPath(path));
     if (!response.ok) {
       throw new Error(`Failed to load ${path}`);
     }
     return response.json();
   };
 
   const getCourse = () => fetchJson('/content/novice.course.json');
   const getModule = (moduleId) => fetchJson(`/content/modules/${moduleId}.json`);
 
   const getPathParts = () => {
     const rawParts = window.location.pathname.split('/').filter(Boolean);
     const pagesIndex = rawParts.indexOf('pages');
     return pagesIndex >= 0 ? rawParts.slice(pagesIndex + 1) : rawParts;
   };
 
   const findModuleSlug = () => {
     const parts = getPathParts();
     const params = new URLSearchParams(window.location.search);
     return (
       document.body.dataset.module ||
       params.get('module') ||
       parts.find((part) => part.startsWith('module-')) ||
       ''
     );
   };

   const findVideoSlug = () => {
     const parts = getPathParts();
     const params = new URLSearchParams(window.location.search);
     return (
       document.body.dataset.video ||
       params.get('video') ||
       parts.find((part) => part.startsWith('video-')) ||
       ''
     );
   };
 
   const watchedKey = (moduleSlug) => `${PRODUCT_KEY}:watched:${moduleSlug}`;
   const lastKey = (moduleSlug) => `${PRODUCT_KEY}:last:${moduleSlug}`;
 
   const getWatched = (moduleSlug) => {
     try {
       const data = localStorage.getItem(watchedKey(moduleSlug));
       return data ? JSON.parse(data) : [];
     } catch (error) {
       return [];
     }
   };
 
   const setWatched = (moduleSlug, list) => {
     localStorage.setItem(watchedKey(moduleSlug), JSON.stringify(list));
   };
 
   const getLastVideo = (moduleSlug) => localStorage.getItem(lastKey(moduleSlug));
 
   const setLastVideo = (moduleSlug, videoSlug) => {
     if (moduleSlug && videoSlug) {
       localStorage.setItem(lastKey(moduleSlug), videoSlug);
     }
   };
 
   const updateCtaButtons = (course) => {
     const startButtons = document.querySelectorAll('[data-start-button]');
     const buyButtons = document.querySelectorAll('[data-buy-button]');
 
     startButtons.forEach((button) => {
       button.textContent = course.primary_cta_text || 'Start Here';
       button.href = toPath(course.default_start_url);
     });
 
     buyButtons.forEach((button) => {
       button.textContent = `Buy ($${course.price})`;
       button.href = toPath('/buy/');
     });
   };
 
   const setButtonLink = (element, label, url, disabled) => {
     if (!element) return;
     element.textContent = label;
     if (disabled) {
       element.classList.add('disabled');
       element.setAttribute('aria-disabled', 'true');
       element.removeAttribute('href');
     } else {
       element.classList.remove('disabled');
       element.removeAttribute('aria-disabled');
       element.href = toPath(url);
     }
   };
 
   const renderModuleCards = (modules, container) => {
     if (!container) return;
     container.innerHTML = '';
 
     modules.forEach((module) => {
       const card = document.createElement('div');
       card.className = 'card module-card';
       if (module.is_coming_soon) {
         card.classList.add('coming-soon');
       }
 
       card.innerHTML = `
         <img src="${toPath(module.module_thumbnail_url)}" alt="${module.module_title} thumbnail">
         <div>
           <span class="tag">Module ${module.module_order}</span>
         </div>
         <h3>${module.module_title}</h3>
         <p>${module.module_description}</p>
         <a class="btn btn-secondary" href="${toPath(`/${module.module_id}/`)}">
           View Module
         </a>
       `;
 
       if (module.is_coming_soon) {
         const notice = document.createElement('p');
         notice.className = 'muted';
         notice.textContent = 'Coming soon';
         card.appendChild(notice);
       }
 
       container.appendChild(card);
     });
   };
 
   const renderOutlinePreview = (modules, container) => {
     if (!container) return;
     container.innerHTML = '';
 
     const list = document.createElement('ul');
     list.className = 'outline-list';
 
     modules.forEach((module) => {
       const item = document.createElement('li');
       item.className = 'outline-item';
       const previewTitles = (module.videos || [])
         .slice(0, 3)
         .map((video) => video.title)
         .join(', ');
       item.textContent = `${module.module_title}: ${previewTitles || 'Short lessons coming soon.'}`;
       list.appendChild(item);
     });
 
     container.appendChild(list);
   };
 
   const initLandingPage = async () => {
     try {
       const course = await getCourse();
       const moduleData = await Promise.all(
         course.modules.map((moduleId) => getModule(moduleId))
       );
       updateCtaButtons(course);
       renderModuleCards(moduleData, byId('module-cards'));
       renderOutlinePreview(moduleData, byId('outline-preview'));
     } catch (error) {
       console.warn(error);
     }
   };
 
   const initModulesDirectory = async () => {
     try {
       const course = await getCourse();
       const moduleData = await Promise.all(
         course.modules.map((moduleId) => getModule(moduleId))
       );
       updateCtaButtons(course);
       renderModuleCards(moduleData, byId('modules-list'));
     } catch (error) {
       console.warn(error);
     }
   };
 
   const initModulePage = async () => {
     const moduleSlug = findModuleSlug();
     if (!moduleSlug) return;
 
     try {
       const course = await getCourse();
       const moduleData = await getModule(moduleSlug);
       updateCtaButtons(course);
 
       const breadcrumb = byId('breadcrumb');
       const moduleTitle = byId('module-title');
       const moduleDescription = byId('module-description');
       const moduleStatus = byId('module-status');
       const continueButton = byId('continue-button');
       const progressText = byId('progress-text');
       const listContainer = byId('video-list');
 
       if (breadcrumb) {
         breadcrumb.textContent = `${course.product_name} Course -> ${moduleData.module_title}`;
       }
 
       if (moduleTitle) moduleTitle.textContent = moduleData.module_title;
       if (moduleDescription) moduleDescription.textContent = moduleData.module_description;
       document.title = `${moduleData.module_title} | ${course.product_name}`;
       if (moduleStatus) {
         if (moduleData.is_coming_soon) {
           moduleStatus.hidden = false;
           moduleStatus.textContent = 'This module is coming soon. Videos will appear here.';
         } else {
           moduleStatus.hidden = true;
         }
       }
 
       const videos = moduleData.videos || [];
       const totalVideos = videos.length;
       const lastVideoSlug = getLastVideo(moduleSlug) || videos[0]?.slug;
       const lastIndex = videos.findIndex((video) => video.slug === lastVideoSlug);
       const progressIndex = totalVideos === 0 ? 0 : lastIndex >= 0 ? lastIndex + 1 : 1;

       if (progressText) {
         progressText.textContent = totalVideos
           ? `Video ${progressIndex} of ${totalVideos} (saved on this device)`
           : 'No videos yet (saved on this device)';
       }
 
       if (continueButton) {
         setButtonLink(
           continueButton,
           'Continue where I left off',
           lastVideoSlug ? `/${moduleSlug}/${lastVideoSlug}/` : '',
           !lastVideoSlug
         );
       }
 
       if (listContainer) {
         listContainer.innerHTML = '';
         const watched = new Set(getWatched(moduleSlug));

         if (!videos.length) {
           const empty = document.createElement('p');
           empty.className = 'muted';
           empty.textContent = 'Lessons are coming soon.';
           listContainer.appendChild(empty);
         }

         videos.forEach((video) => {
           const card = document.createElement('div');
           card.className = 'card video-card';

           if (watched.has(video.slug)) {
             const tag = document.createElement('div');
             tag.className = 'tag';
             tag.textContent = 'Watched';
             card.appendChild(tag);
           }

           const thumb = document.createElement('img');
           thumb.src = toPath(video.thumbnail_url);
           thumb.alt = `${video.title} thumbnail`;
           card.appendChild(thumb);

           const meta = document.createElement('div');
           meta.className = 'video-meta';
           meta.innerHTML = `
             <h3>${video.title}</h3>
             <span>${video.length_seconds}</span>
             <small>${video.short_description}</small>
           `;
           card.appendChild(meta);

           const watchLink = document.createElement('a');
           const isAvailable = Boolean(video.video_url);
           watchLink.className = `btn ${isAvailable ? 'btn-primary' : 'btn-tertiary disabled'}`;
           watchLink.textContent = isAvailable ? 'Watch' : 'Coming soon';
           if (isAvailable) {
             watchLink.href = toPath(`/${moduleSlug}/${video.slug}/`);
           } else {
             watchLink.setAttribute('aria-disabled', 'true');
           }
           card.appendChild(watchLink);

           listContainer.appendChild(card);
         });
       }
 
       const modules = course.modules;
       const moduleIndex = modules.indexOf(moduleSlug);
       const prevModuleSlug = modules[moduleIndex - 1];
       const nextModuleSlug = modules[moduleIndex + 1];
       const prevButton = byId('prev-module');
       const nextButton = byId('next-module');
 
       if (prevButton) {
         setButtonLink(prevButton, 'Previous Module', `/${prevModuleSlug}/`, !prevModuleSlug);
       }
 
       if (nextButton) {
         if (!nextModuleSlug) {
           setButtonLink(nextButton, 'Next Module', '', true);
         } else {
           const nextModuleData = await getModule(nextModuleSlug);
           const label = nextModuleData.is_coming_soon
             ? 'Next Module (Coming soon)'
             : 'Next Module';
           setButtonLink(nextButton, label, `/${nextModuleSlug}/`, false);
         }
       }
     } catch (error) {
       console.warn(error);
     }
   };
 
   const initVideoPage = async () => {
     const moduleSlug = findModuleSlug();
     const videoSlug = findVideoSlug();
     if (!moduleSlug || !videoSlug) return;
 
     try {
       const course = await getCourse();
       const moduleData = await getModule(moduleSlug);
       updateCtaButtons(course);
 
       const videoData = (moduleData.videos || []).find((video) => video.slug === videoSlug);
       if (!videoData) return;
 
       setLastVideo(moduleSlug, videoSlug);
 
       const backLink = byId('back-to-module');
       const title = byId('video-title');
       const description = byId('video-description');
       const player = byId('video-player');
       const notice = byId('video-notice');
       const nextButton = byId('next-video');
       const prevButton = byId('prev-video');
       const markButton = byId('mark-watched');
       const endCard = byId('end-card');
       const endNext = byId('end-next');
 
       if (backLink) {
         backLink.href = toPath(`/${moduleSlug}/`);
         backLink.textContent = `<- ${moduleData.module_title}`;
       }
       if (title) title.textContent = videoData.title;
       if (description) description.textContent = videoData.short_description;
       document.title = `${videoData.title} | ${course.product_name}`;
 
       if (player) {
         if (videoData.video_url) {
           player.src = toPath(videoData.video_url);
         } else {
           player.removeAttribute('src');
         }
         player.poster = toPath(videoData.thumbnail_url);
         while (player.firstChild) {
           player.removeChild(player.firstChild);
         }
         const captionsUrl = videoData.captions_url || moduleData.default_captions_url;
         if (captionsUrl) {
           const track = document.createElement('track');
           track.kind = 'captions';
           track.srclang = 'en';
           track.label = 'English';
           track.default = true;
           track.src = toPath(captionsUrl);
           player.appendChild(track);
         }
         player.addEventListener('ended', () => {
           if (endCard) endCard.classList.add('is-visible');
         });
       }
 
       if (notice) {
         if (!videoData.video_url) {
           notice.hidden = false;
           notice.textContent = 'This video is coming soon.';
         } else {
           notice.hidden = true;
         }
       }
 
       const videos = moduleData.videos || [];
       const index = videos.findIndex((video) => video.slug === videoSlug);
       const nextVideo = videos[index + 1];
       const prevVideo = videos[index - 1];
 
       setButtonLink(
         nextButton,
         'Next Video',
         nextVideo ? `/${moduleSlug}/${nextVideo.slug}/` : '',
         !nextVideo
       );
       setButtonLink(
         prevButton,
         'Previous Video',
         prevVideo ? `/${moduleSlug}/${prevVideo.slug}/` : '',
         !prevVideo
       );
 
       if (endNext) {
         if (nextVideo) {
           setButtonLink(endNext, 'Next Video', `/${moduleSlug}/${nextVideo.slug}/`, false);
         } else {
           setButtonLink(endNext, 'Back to Module', `/${moduleSlug}/`, false);
         }
       }
 
       if (markButton) {
         const watched = new Set(getWatched(moduleSlug));
         const updateMark = () => {
           if (watched.has(videoSlug)) {
             markButton.textContent = 'Marked as watched';
             markButton.classList.add('btn-tertiary');
           } else {
             markButton.textContent = 'Mark as watched';
             markButton.classList.remove('btn-tertiary');
           }
         };
 
         updateMark();
         markButton.addEventListener('click', () => {
           if (!watched.has(videoSlug)) {
             watched.add(videoSlug);
             setWatched(moduleSlug, Array.from(watched));
           }
           updateMark();
         });
       }
     } catch (error) {
       console.warn(error);
     }
   };
 
   const initStartRedirect = async () => {
     try {
       const course = await getCourse();
      updateCtaButtons(course);
       const startUrl = toPath(course.default_start_url);
       window.location.replace(startUrl);
     } catch (error) {
       console.warn(error);
     }
   };

   const initStaticPage = async () => {
     try {
       const course = await getCourse();
       updateCtaButtons(course);
     } catch (error) {
       console.warn(error);
     }
   };
 
   const page = document.body.dataset.page;
 
   if (page === 'landing') initLandingPage();
   if (page === 'modules') initModulesDirectory();
   if (page === 'module') initModulePage();
   if (page === 'video') initVideoPage();
   if (page === 'start') initStartRedirect();
   if (page === 'buy' || page === 'faq' || page === 'help') initStaticPage();
 })();
