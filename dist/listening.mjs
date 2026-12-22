// Only keep a host document when a listener actually leaves the current page.
// The player and its media stream stay in that document. Ordinary visits,
// deep links, search engines and fragment-only changes use normal navigation.
export function keepListening(player, refresh) {
  let frame, original, observer;
  const root=document.documentElement;
  new ResizeObserver(()=>{
    root.style.setProperty('--player-height',player.offsetHeight+'px');
  }).observe(player);
  function external(event) {
    const link=event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    if (link.origin!==location.origin || /\.(?:pdf|jpg|webp|png|zip)$/i.test(link.pathname)) {
      link.target='_blank';
      link.rel='noopener noreferrer';
    }
  }
  function watch() {
    observer?.disconnect();
    const doc=frame?.contentDocument;
    if (!doc?.documentElement || doc.URL==='about:blank') return;
    const child=doc.defaultView;
    function sync(){
      if (!doc.documentElement || frame?.contentDocument!==doc || !history.state?.listeningView) return;
      if (child.location.href!==location.href) history.replaceState(history.state,'',child.location.href);
      frame.title=document.title=doc.title;
      player.lang=doc.documentElement.lang || root.lang;
      refresh();
    }
    child.addEventListener('click',external,true);
    for(const event of ['hashchange','popstate','pageshow'])child.addEventListener(event,sync);
    child.navigation?.addEventListener('currententrychange',sync);
    observer=new MutationObserver(sync);
    observer.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
    if (doc.querySelector('title')) observer.observe(doc.querySelector('title'),{childList:true});
    sync();
    frame.focus({preventScroll:true});
  }
  function open(url, push=true){
    if (frame) {
      frame.contentWindow.location.assign(url);
      return;
    }
    original={title:document.title,focus:document.activeElement,scroll:scrollY};
    for (const modal of document.querySelectorAll('dialog[open]'))modal.close();
    if (push) history.pushState({listeningView:true},'',url);
    frame=document.createElement('iframe');
    frame.id='listening-view';
    frame.title=document.title;
    frame.allow='autoplay; fullscreen; geolocation';
    frame.onload=watch;
    frame.src=url;
    root.classList.add('reading-along');
    document.body.insertBefore(frame,player);
    refresh();
  }
  // A reload at a mirrored URL is a regular, independent page again.
  if (history.state?.listeningView) history.replaceState(null,'',location.href);
  window.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || player.hidden) return;
    const a=event.target.closest('a[href]');
    if (!a || (a.target && a.target!=='_self') || a.hasAttribute('download'))return;
    if (a.origin!==location.origin || /\.[a-z0-9]+$/i.test(a.pathname)&&!a.pathname.endsWith('.html')) {
      external(event);
      return;
    }
    if (!frame && a.pathname===location.pathname && a.search===location.search && a.hash) return;
    event.preventDefault();
    open(a.href);
  });
  // Browser history includes the child document's own entries. Mirror them
  // with replaceState so Back never has to traverse the same page twice.
  window.addEventListener('popstate',event=>{
    if (event.state?.listeningView) {
      event.stopImmediatePropagation();
      if (!frame)open(location.href,false);
    } else if (frame) {
      observer?.disconnect();
      frame.remove();
      frame=null;
      root.classList.remove('reading-along');
      document.title=original.title;
      player.lang=root.lang;
      refresh();
      original.focus?.focus({preventScroll:true});
      scrollTo(0,original.scroll);
    }
  },true);
  window.addEventListener('hashchange',event=>{
    if (frame)event.stopImmediatePropagation();
  },true);
  return ()=>frame;
}
