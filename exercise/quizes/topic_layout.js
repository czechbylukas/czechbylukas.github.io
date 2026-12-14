document.body.insertAdjacentHTML('afterbegin', `
    <nav class="quiz-navigation" aria-label="Navigace kvízů">
        <a href="../index.html">← Zpět na seznam kvízů</a>
    </nav>
    <aside class="quiz-review"><p data-review-status role="status">Načítání stavu revize…</p></aside>
    <main class="exercise-shell relative w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 sm:p-6 shadow-2xl flex flex-col">
        <section id="demoModal" class="absolute inset-0 bg-slate-900/95 backdrop-blur-md z-40 p-6 flex flex-col overflow-y-auto rounded-2xl">
            <div id="levelSelectStep" class="flex flex-col h-full justify-between items-center text-center overflow-y-auto">
                <div class="quiz-level-hero"><div><span>🇨🇿 📚</span></div></div>
                <div><h1 id="pageHeading" class="text-xl font-extrabold text-amber-400"></h1>
                    <p class="text-slate-400 text-sm mt-1">Nejprve si vyberte úroveň.</p></div>
                <div id="levelCards" class="grid grid-cols-2 gap-2.5 w-full my-auto py-3"></div>
            </div>
            <div id="demoVocabStep" class="hidden flex flex-col h-full justify-between">
                <div class="shrink-0 flex flex-col">
                    <div id="mistakeWarningBanner" class="hidden bg-amber-500/20 border-2 border-amber-400 rounded-xl p-3 mb-3 text-center">
                        <div class="text-amber-300 font-extrabold text-base">🙈 Zopakujte si slovíčka</div>
                        <div class="text-amber-200 text-xs font-medium">Prohlédněte si významy a pokračujte v procvičování.</div>
                    </div>
                    <div class="flex justify-between items-center border-b border-slate-700 pb-2 mb-3 shrink-0">
                        <h2 id="demoTitle" class="text-lg font-bold text-amber-400"></h2>
                    </div>
                    <div class="quiz-mode-selector">
                        <button type="button" id="modeVocabBtn" class="quiz-mode-button" aria-pressed="true">🌱 Slovíčka (Lehká)</button>
                        <button type="button" id="modeGrammarBtn" class="quiz-mode-button" aria-pressed="false">🧠 Časování (Pokročilá)</button>
                    </div>
                    <div id="demoCardsGrid" class="grid grid-cols-2 gap-3 overflow-y-auto pr-1 pb-2"></div>
                </div>
                <div class="quiz-preview-actions">
                    <button type="button" id="backBtn" class="quiz-preview-back">Zpět</button>
                    <button id="startPracticeButton" type="button" class="quiz-preview-start">Start</button>
                </div>
            </div>
        </section>
        <dialog id="wordDetailsModal" class="word-dialog" aria-labelledby="modalWordTitle">
            <div class="word-dialog-panel">
                <div class="flex justify-between items-center border-b border-slate-700 pb-2 mb-3">
                    <h2 id="modalWordTitle" class="text-lg font-bold text-amber-400"></h2>
                    <button type="button" id="closeDetailsBtn" aria-label="Zavřít" class="text-slate-400 hover:text-white text-xl px-2">✕</button>
                </div>
                <div class="word-dialog-body">
                    <div class="quiz-word-visual"><img id="modalWordImage" class="word-dialog-image" alt=""><section id="modalSentenceReview"></section></div>
                    <div class="word-dialog-details"><p id="modalWordTranslation" class="text-amber-300 mb-3"></p><div id="modalWordForms"></div></div>
                </div>
            </div>
        </dialog>
        <section id="gameScreen" class="hidden h-full flex flex-col justify-between overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-700/80 pb-2 h-10 shrink-0 gap-2">
                <button type="button" id="homeBtn" class="text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 px-2 py-1 rounded-md border border-slate-600 transition shrink-0">🏠 Úrovně</button>
                <span id="levelName" class="text-xs sm:text-sm font-bold tracking-wider text-amber-400 uppercase truncate"></span>
                <div class="flex items-center space-x-2 text-[11px] sm:text-xs font-semibold shrink-0">
                    <span id="scoreCounter" class="quiz-score" aria-live="polite">⭐ Skóre: 0/0</span>
                    <span id="streakCounter" class="bg-slate-900 border border-slate-700 px-2 py-1 rounded-md text-amber-400">🔥 Série: 0/5</span>
                </div>
            </div>
            <div class="flex-1 my-3 flex flex-col justify-center gap-3 overflow-hidden">
                <div class="bg-slate-900 border border-slate-700 rounded-xl p-3 sm:p-4 min-h-[170px] flex items-center gap-4 text-center">
                    <img id="wordImage" alt="" class="w-28 h-28 sm:w-36 sm:h-36 object-cover rounded-lg border border-slate-700 shrink-0 bg-slate-800">
                    <div class="flex-1"><div id="questionInstruction" class="text-xs uppercase tracking-wider text-slate-400 mb-3"></div>
                        <div id="englishPrompt" class="text-xl sm:text-3xl font-extrabold text-amber-300"></div>
                        <div id="stageHint" class="text-sm text-slate-400 mt-2"></div></div>
                </div>
                <div id="sentencePanel" class="hidden bg-slate-900 border border-slate-700 rounded-xl p-3 sm:p-4 min-h-[75px] flex items-center justify-center text-center shrink-0">
                    <div id="sentenceDisplay" class="text-lg sm:text-xl font-medium text-slate-100"></div>
                </div>
                <div id="inputWorkspace" class="flex-1 flex items-center justify-center min-h-[100px]"></div>
            </div>
            <div class="shrink-0 flex flex-col justify-end space-y-2 border-t border-slate-700/50 pt-2">
                <div id="feedbackBox" role="status" aria-live="polite" class="min-h-[36px] py-1 rounded-xl border text-sm font-bold flex items-center justify-center px-4 transition-all opacity-0 invisible text-center"></div>
                <button id="nextBtn" type="button" class="w-full h-10 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition invisible">Další otázka</button>
                <footer class="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>Fotky z <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" class="text-amber-400 hover:underline">Unsplash</a></span>
                    <a href="https://www.hackczech.com" target="_blank" rel="noopener noreferrer" class="text-slate-300 hover:text-amber-400">🌐 Learn more Czech @ HackCzech</a>
                </footer>
            </div>
        </section>
    </main>
`);
