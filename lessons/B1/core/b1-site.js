window.B1Site = (() => {
  const logo = `<a class="b1-site-logo" data-site-logo href="/" aria-label="HáCZech – hlavní stránka"><img src="/images/hackczech-logo.png" alt="HáCZech"></a>`;
  const footer = () => `
    <footer id="b1Footer" class="b1-site-footer">
      <div class="b1-site-footer-inner">
        <span>HáCZech · Czech B1 Mastery</span>
        <nav aria-label="Navigace webu">
          <a href="/">Hlavní stránka</a>
          <a href="/lessons/B1/B1_List_of_lessons.html">Přehled lekcí B1</a>
          <a href="/vocabulary/index.html">Slovní zásoba</a>
          <a href="/exercise/index.html">Cvičení</a>
          <a href="/lessons/practicing_cases_and_tenses.html">Gramatika</a>
          <a href="/about.html">O webu</a>
          <a href="/contact.html">Kontakt</a>
          <a href="/privacy.html">Soukromí</a>
        </nav>
      </div>
    </footer>`;
  return { logo, footer };
})();
