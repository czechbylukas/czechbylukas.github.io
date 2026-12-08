window.CzechSpeech = (() => {
  let generation = 0;
  const synth = window.speechSynthesis;
  const voices = () => synth.getVoices().filter(voice => /^cs(?:[-_]|$)/i.test(voice.lang || ""));
  const selectVoice = (available, gender) => {
    const terms = gender === "F" ? /female|woman|žena|zuzana|iva|eliska|katerina|vlasta/i
      : gender === "M" ? /(?:^|[^a-z])male|man|muž|zdenek|adam|pavel/i : null;
    return (terms && available.find(voice => terms.test(voice.name))) ||
      available.find(voice => /^cs[-_]cz$/i.test(voice.lang)) || available[0];
  };
  const showUnavailable = unsupported => {
    alert(unsupported
      ? "Your browser does not support text-to-speech. Try a current browser on your device."
      : "No Czech text-to-speech voice is available in this browser. Audio will not play in another language.\n\nWindows: Settings → Time & language → Language & region: add Czech and its text-to-speech voice.\nmacOS / iPhone / iPad: Settings → Accessibility → Spoken Content or Read & Speak → Voices: download a Czech voice.\nAndroid: Settings → Text-to-speech output → engine settings → Install voice data → Czech.\n\nSettings vary by device. Reopen the browser after installing, then try again.");
  };
  const waitForVoice = () => new Promise(resolve => {
    let timer;
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", changed);
      resolve(voices());
    };
    const changed = () => { if (voices().length) finish(); };
    synth.addEventListener("voiceschanged", changed);
    timer = setTimeout(finish, 1500);
    changed();
  });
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
    let available = voices();
    if (!available.length) available = await waitForVoice();
    if (request !== generation) return false;
    if (!available.length) {
      showUnavailable(false);
      return false;
    }
    const items = Array.isArray(texts) ? texts : [texts];
    const voice = selectVoice(available, options.gender);
    for (const [index, text] of items.entries()) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "cs-CZ";
      utterance.voice = voice;
      if (options.rate !== undefined) utterance.rate = options.rate;
      if (index === 0 && options.onstart) utterance.onstart = event => {
        if (request === generation) options.onstart(event);
      };
      if (index === items.length - 1 && options.onend) utterance.onend = event => {
        if (request === generation) options.onend(event);
      };
      utterance.onerror = event => {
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
