window.CzechSpeech = (() => {
  let generation = 0;
  const synth = window.speechSynthesis;
  const selectVoice = (available, gender) => {
    const terms = gender === "F" ? /female|woman|žena|zuzana|iva|eliska|katerina|vlasta/i
      : gender === "M" ? /(?:^|[^a-z])male|man|muž|zdenek|adam|pavel/i : null;
    return (terms && available.find(voice => terms.test(voice.name))) ||
      available.find(voice => /^cs[-_]cz$/i.test(voice.lang)) || available[0];
  };
  const VOICE_HELP = "\n\nWindows: Settings → Time & language → Language & region: add Czech and its text-to-speech voice.\nmacOS / iPhone / iPad: Settings → Accessibility → Spoken Content or Read & Speak → Voices: download a Czech voice.\nAndroid: Settings → Text-to-speech output → engine settings → Install voice data → Czech.\n\nSettings vary by device. Reopen the browser after installing, then try again.";
  const showUnavailable = unsupported => {
    alert(unsupported
      ? "Your browser does not support text-to-speech. Try a current browser on your device."
      : "No Czech text-to-speech voice is available in this browser. Audio will not play in another language." + VOICE_HELP);
  };
  const showSilent = () => {
    alert("Czech audio did not start. Check that the device is not muted or in silent mode, the volume is up, and a Czech text-to-speech voice is installed." + VOICE_HELP);
  };
  const START_TIMEOUT = 3000;
  const cancel = () => {
    generation++;
    if (synth) synth.cancel();
  };
  const speak = async (texts, options = {}) => {
    if (options.cancel !== false) cancel();
    const request = generation;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
      showUnavailable(true);
      return false;
    }
    // Speak synchronously: mobile browsers only allow speech that starts inside the user's tap,
    // so nothing may be awaited before synth.speak(). Voices may still be empty on the first tap
    // on mobile; then the browser picks a voice for cs-CZ and the watchdog below reports silence.
    const installed = synth.getVoices();
    const czech = installed.filter(voice => /^cs(?:[-_]|$)/i.test(voice.lang || ""));
    if (installed.length && !czech.length) {
      showUnavailable(false);
      return false;
    }
    const items = Array.isArray(texts) ? texts : [texts];
    const voice = selectVoice(czech, options.gender);
    let started = false;
    const watchdog = setTimeout(() => {
      if (request === generation && !started) {
        synth.cancel();
        showSilent();
      }
    }, START_TIMEOUT);
    for (const [index, text] of items.entries()) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "cs-CZ";
      if (voice) utterance.voice = voice;
      if (options.rate !== undefined) utterance.rate = options.rate;
      if (index === 0) utterance.onstart = event => {
        started = true;
        clearTimeout(watchdog);
        if (request === generation && options.onstart) options.onstart(event);
      };
      if (index === items.length - 1 && options.onend) utterance.onend = event => {
        if (request === generation) options.onend(event);
      };
      utterance.onerror = event => {
        clearTimeout(watchdog);
        if (request !== generation) return;
        if (options.onerror) options.onerror(event);
        if (event.error !== "interrupted" && event.error !== "canceled") {
          console.error("Czech speech playback failed:", event.error);
          alert("Czech audio could not be played. Check your device's voice settings and try again.");
        }
      };
      try {
        synth.speak(utterance);
      } catch (error) {
        clearTimeout(watchdog);
        console.error("Czech speech playback failed:", error);
        alert("Czech audio could not be played. Check your device's voice settings and try again.");
        return false;
      }
    }
    return true;
  };
  if (synth) synth.getVoices();
  return { speak, cancel };
})();
