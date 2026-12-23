window.B1Feedback = (() => {
  const teacherEmail = "lukas@hackczech.com";
  const lessonKey = url => {
    const match = new URL(url, window.location.href).pathname.match(/\/lessons\/B1\/(\d+_[^/]+\/[^/]+\.html)$/);
    return match ? encodeURIComponent(decodeURIComponent(match[1])).replace(/\./g, "%2E") : null;
  };
  const validRating = value => Number.isInteger(value) && value >= 1 && value <= 5;
  const commentLength = value => [...value.replace(/\s/g, "")].length;
  const authReady = status => {
    if (window.firebase && firebase.apps.length && firebase.auth && firebase.database) return true;
    status.textContent = "Hodnocení není dostupné. Zkus stránku načíst znovu.";
    console.error("B1 feedback: Firebase is unavailable.");
    return false;
  };
  const errorMessage = (status, message, error) => {
    status.textContent = message;
    console.error(message, error);
  };

  const mountLesson = () => {
    const key = lessonKey(window.location.href);
    const notes = document.querySelector(".teacher-live-notes-dock");
    if (!key || !notes) return;
    const section = document.createElement("section");
    section.className = "b1-feedback b1-rating-widget";
    section.setAttribute("aria-labelledby", "b1-feedback-title");
    section.innerHTML = `
      <h2 id="b1-feedback-title">Ohodnoť lekci</h2>
      <form>
        <fieldset class="b1-rating-stars"><legend>1 = nejnižší, 5 = nejvyšší hodnocení</legend>
          ${[1, 2, 3, 4, 5].map(value => `<label><input type="radio" name="b1-rating" value="${value}" required><span aria-hidden="true">★</span><span class="b1-rating-accessible">${value} z 5 hvězdiček</span></label>`).join("")}
        </fieldset>
        <div class="b1-rating-panel" hidden>
          <p>Po uložení se lekce v přehledu označí zeleně jako dokončená.</p>
          <p class="b1-feedback-note">Hodnocení a komentář uvidí učitel ve tvém studentském účtu. <a href="/privacy.html">Soukromí</a></p>
          <label for="b1-feedback-comment">Napiš zpětnou vazbu (alespoň 10 znaků bez mezer)</label>
          <textarea id="b1-feedback-comment" maxlength="1000" rows="3" required aria-describedby="b1-feedback-count"></textarea>
          <p id="b1-feedback-count"></p>
          <button type="submit" disabled>Uložit hodnocení</button>
          <button type="button" class="b1-rating-close">Zavřít</button>
        </div>
      </form>
      <p class="b1-feedback-status" role="status" aria-live="polite">Načítání…</p>`;
    notes.prepend(section);
    document.body.classList.add("b1-has-rating");
    const form = section.querySelector("form");
    const comment = section.querySelector("textarea");
    const button = section.querySelector('button[type="submit"]');
    const status = section.querySelector('[role="status"]');
    const panel = section.querySelector(".b1-rating-panel");
    const count = section.querySelector("#b1-feedback-count");
    let ref = null;
    let user = null;
    let generation = 0;
    let saving = false;
    let dirty = false;
    const update = () => {
      const selected = form.querySelector('input[name="b1-rating"]:checked');
      const length = commentLength(comment.value);
      count.textContent = `${length} / 10 znaků bez mezer (nejméně)`;
      comment.setCustomValidity(length >= 10 ? "" : "Napiš alespoň 10 znaků bez mezer.");
      button.disabled = saving || !ref || !selected || length < 10;
      section.querySelectorAll(".b1-rating-stars label").forEach(label => {
        label.classList.toggle("is-filled", Boolean(selected && Number(label.querySelector("input").value) <= Number(selected.value)));
      });
    };
    const openPanel = event => {
      if (event.target.name !== "b1-rating") return;
      dirty = true;
      panel.hidden = false;
      update();
      comment.focus();
    };
    form.addEventListener("change", openPanel);
    form.addEventListener("click", openPanel);
    comment.addEventListener("input", () => { dirty = true; update(); });
    section.querySelector(".b1-rating-close").addEventListener("click", () => { panel.hidden = true; });
    update();
    if (!authReady(status)) return;
    let watchedUid;
    const watchUser = current => {
      if (watchedUid === (current?.uid || null)) return;
      watchedUid = current?.uid || null;
      if (ref) ref.off();
      generation++;
      const currentGeneration = generation;
      user = current;
      ref = null;
      saving = false;
      dirty = false;
      form.reset();
      panel.hidden = true;
      update();
      if (!current) {
        status.textContent = "Pro hodnocení a uložení pokroku se přihlas.";
        return;
      }
      status.textContent = "Načítání hodnocení…";
      const nextRef = firebase.database().ref(`users/${current.uid}/b1_lesson_feedback/${key}`);
      ref = nextRef;
      nextRef.on("value", snapshot => {
        if (generation !== currentGeneration) return;
        const saved = snapshot.val();
        if (!dirty && saved && validRating(saved.rating)) {
          form.querySelector(`input[value="${saved.rating}"]`).checked = true;
          comment.value = typeof saved.comment === "string" ? saved.comment : "";
          status.textContent = "Lekce je dokončená. Hodnocení můžeš změnit.";
        } else if (!dirty) {
          status.textContent = "Vyber hodnocení a ulož ho pro dokončení lekce.";
        }
        update();
      }, error => {
        if (generation === currentGeneration) {
          ref = null;
          update();
          errorMessage(status, "Hodnocení se nepodařilo načíst. Obnov stránku a zkus to znovu.", error);
        }
      });
    };
    if (firebase.auth().currentUser) watchUser(firebase.auth().currentUser);
    firebase.auth().onAuthStateChanged(watchUser);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const selected = form.querySelector('input[name="b1-rating"]:checked');
      if (saving) return;
      if (!ref || !user) {
        status.textContent = "Přihlas se a počkej na načtení hodnocení.";
        return;
      }
      if (!selected || !validRating(Number(selected.value)) || commentLength(comment.value) < 10) {
        status.textContent = "Vyber 1–5 hvězdiček a napiš alespoň 10 znaků bez mezer.";
        return;
      }
      const currentGeneration = generation;
      const currentRef = ref;
      saving = true;
      update();
      status.textContent = "Ukládání…";
      try {
        await currentRef.set({
          rating: Number(selected.value),
          comment: comment.value.trim(),
          name: (user.displayName || "").slice(0, 160),
          email: (user.email || "").slice(0, 254),
          updatedAt: firebase.database.ServerValue.TIMESTAMP
        });
        if (generation === currentGeneration) {
          status.textContent = "Děkujeme! Lekce je dokončená.";
          panel.hidden = true;
        }
      } catch (error) {
        if (generation === currentGeneration) errorMessage(status, "Hodnocení se nepodařilo uložit. Zkus to znovu.", error);
      } finally {
        if (generation === currentGeneration) {
          saving = false;
          update();
        }
      }
    });
  };

  const mountOverview = () => {
    const status = document.getElementById("b1-progress-status");
    const teacherLink = document.getElementById("b1-teacher-ratings-link");
    const cards = new Map();
    const topics = [...document.querySelectorAll("[data-open-topic]")];
    document.querySelectorAll("[data-topic-panel] a[href]").forEach(card => {
      const key = lessonKey(card.href);
      if (key) cards.set(key, { card, topic: card.closest("[data-topic-panel]").dataset.topicPanel });
    });
    const clearProgress = () => {
      cards.forEach(({ card }) => {
        card.classList.remove("b1-lesson-completed");
        card.querySelector(".b1-completed-label")?.remove();
      });
      topics.forEach(topic => {
        topic.classList.remove("b1-topic-completed");
        topic.querySelector(".b1-topic-progress")?.remove();
      });
    };
    const paintProgress = data => {
      clearProgress();
      let count = 0;
      Object.entries(data || {}).forEach(([key, value]) => {
        const item = cards.get(key);
        if (!item || !value || !validRating(value.rating)) return;
        item.card.classList.add("b1-lesson-completed");
        const badge = document.createElement("span");
        badge.className = "b1-completed-label";
        badge.textContent = "✓ Dokončeno hodnocením";
        item.card.appendChild(badge);
        count++;
      });
      topics.forEach(topic => {
        const lessons = [...cards.entries()].filter(([, item]) => item.topic === topic.dataset.openTopic);
        const completed = lessons.filter(([key]) => data?.[key] && validRating(data[key].rating)).length;
        const complete = lessons.length > 0 && completed === lessons.length;
        topic.classList.toggle("b1-topic-completed", complete);
        const progress = document.createElement("span");
        progress.className = "b1-topic-progress";
        progress.textContent = complete ? `✓ Okruh dokončen (${completed}/${lessons.length})` : `Dokončeno ${completed}/${lessons.length}`;
        topic.appendChild(progress);
      });
      status.textContent = `Dokončené lekce: ${count}. Lekce se označí po uložení hodnocení.`;
    };
    if (!authReady(status)) return;
    let progressRef = null;
    let generation = 0;
    firebase.auth().onAuthStateChanged(user => {
      const currentGeneration = ++generation;
      if (progressRef) progressRef.off();
      progressRef = null;
      clearProgress();
      teacherLink.hidden = user?.email !== teacherEmail;
      if (!user) {
        status.textContent = "Přihlas se pro sledování dokončených lekcí.";
        return;
      }
      status.textContent = "Načítání pokroku…";
      progressRef = firebase.database().ref(`users/${user.uid}/b1_lesson_feedback`);
      progressRef.on("value", snapshot => {
        if (generation === currentGeneration) paintProgress(snapshot.val());
      }, error => {
        if (generation === currentGeneration) errorMessage(status, "Pokrok se nepodařilo načíst.", error);
      });
    });
  };

  const mountDashboard = () => {
    const dashboard = document.getElementById("b1-feedback-dashboard");
    const dashboardStatus = document.getElementById("b1-dashboard-status");
    const results = document.getElementById("b1-dashboard-results");
    const grouping = document.getElementById("b1-dashboard-group");
    const cards = new Map();
    let allFeedback = {};
    let generation = 0;
    let dashboardRef = null;
    const renderDashboard = users => {
      const groups = new Map();
      let total = 0;
      let excluded = 0;
      Object.entries(users || {}).forEach(([uid, studentData]) => {
        Object.entries(studentData?.b1_lesson_feedback || {}).forEach(([key, entry]) => {
          if (!entry || !validRating(entry.rating)) return;
          const isExcluded = studentData.b1_feedback_exclusions?.[key] === true;
          const student = (typeof entry.name === "string" && entry.name) || (typeof entry.email === "string" && entry.email) || uid;
          const email = typeof entry.email === "string" ? entry.email : "";
          const lesson = cards.get(key)?.title || `Neznámá lekce (${key})`;
          const groupKey = grouping.value === "student" ? uid : key;
          const groupName = grouping.value === "student" ? (email && email !== student ? `${student} (${email})` : student) : lesson;
          if (!groups.has(groupKey)) groups.set(groupKey, { name: groupName, entries: [] });
          groups.get(groupKey).entries.push({ uid, key, student, email, lesson, entry, isExcluded });
          if (isExcluded) excluded++;
          else total++;
        });
      });
      results.replaceChildren();
      dashboardStatus.textContent = `Započítaná hodnocení: ${total}. Vyřazená: ${excluded}.`;
      const scroll = document.createElement("div");
      scroll.className = "b1-ratings-table-scroll";
      const table = document.createElement("table");
      table.className = "b1-ratings-table";
      const thead = document.createElement("thead");
      const header = document.createElement("tr");
      ["Lekce", "Student", "Hodnocení", "Komentář", "Akce"].forEach(title => {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = title;
        header.appendChild(cell);
      });
      thead.appendChild(header);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      table.appendChild(tbody);
      scroll.appendChild(table);
      results.appendChild(scroll);
      const compare = (a, b) => a.localeCompare(b, "cs", { numeric: true });
      [...groups.values()].sort((a, b) => compare(a.name, b.name)).forEach(group => {
        const groupRow = document.createElement("tr");
        const groupCell = document.createElement("th");
        groupCell.colSpan = 5;
        groupCell.scope = "rowgroup";
        const counted = group.entries.filter(item => !item.isExcluded);
        const average = counted.length ? (counted.reduce((sum, item) => sum + item.entry.rating, 0) / counted.length).toFixed(1) : "—";
        groupCell.textContent = `${group.name} · Započítaná: ${counted.length} · Průměr: ${average}/5`;
        groupRow.className = "b1-ratings-group";
        groupRow.appendChild(groupCell);
        tbody.appendChild(groupRow);
        group.entries.sort((a, b) => compare(grouping.value === "student" ? a.lesson : a.student, grouping.value === "student" ? b.lesson : b.student));
        group.entries.forEach(({ uid, key, student, email, lesson, entry, isExcluded }) => {
          const row = document.createElement("tr");
          row.className = "b1-dashboard-entry";
          [lesson, email && email !== student ? `${student} (${email})` : student,
            `${"★".repeat(entry.rating)} (${entry.rating}/5)${isExcluded ? " — Nezapočítáno" : ""}`, entry.comment || ""].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
          });
          const actions = document.createElement("td");
          actions.className = "b1-rating-actions";
          const toggle = document.createElement("button");
          const remove = document.createElement("button");
          const setBusy = value => { toggle.disabled = remove.disabled = value; };
          toggle.type = "button";
          toggle.textContent = isExcluded ? "Znovu započítat" : "Nezapočítávat";
          toggle.addEventListener("click", async () => {
            const currentGeneration = generation;
            setBusy(true);
            try {
              if (firebase.auth().currentUser?.email !== teacherEmail) throw new Error("Teacher access is required.");
              await firebase.database().ref(`users/${uid}/b1_feedback_exclusions/${key}`).set(!isExcluded);
            } catch (error) {
              if (generation === currentGeneration) errorMessage(dashboardStatus, "Změnu započítání se nepodařilo uložit.", error);
            } finally {
              if (generation === currentGeneration) setBusy(false);
            }
          });
          remove.type = "button";
          remove.className = "b1-rating-delete";
          remove.textContent = "Smazat";
          remove.addEventListener("click", async () => {
            if (!window.confirm(`Trvale smazat hodnocení „${lesson}“ od ${student}? Studentovi zmizí označení dokončené lekce. Tuto akci nelze vrátit.`)) return;
            const currentGeneration = generation;
            setBusy(true);
            try {
              if (firebase.auth().currentUser?.email !== teacherEmail) throw new Error("Teacher access is required.");
              await firebase.database().ref(`users/${uid}`).update({
                [`b1_lesson_feedback/${key}`]: null,
                [`b1_feedback_exclusions/${key}`]: null
              });
            } catch (error) {
              if (generation === currentGeneration) errorMessage(dashboardStatus, "Hodnocení se nepodařilo smazat.", error);
            } finally {
              if (generation === currentGeneration) setBusy(false);
            }
          });
          actions.appendChild(toggle);
          actions.appendChild(remove);
          row.appendChild(actions);
          tbody.appendChild(row);
        });
      });
    };
    if (!authReady(dashboardStatus)) return;
    grouping.addEventListener("change", () => renderDashboard(allFeedback));
    firebase.auth().onAuthStateChanged(user => {
      const currentGeneration = ++generation;
      if (dashboardRef) dashboardRef.off();
      dashboardRef = null;
      dashboard.hidden = true;
      results.replaceChildren();
      allFeedback = {};
      if (user?.email !== teacherEmail) {
        dashboardStatus.textContent = "Tato stránka je dostupná pouze učiteli.";
        return;
      }
      fetch("B1_List_of_lessons.html").then(response => {
        if (!response.ok) throw new Error(`Lesson overview request failed: ${response.status}`);
        return response.text();
      }).then(html => {
        if (generation !== currentGeneration) return;
        const overview = new DOMParser().parseFromString(html, "text/html");
        overview.querySelectorAll("[data-topic-panel] a[href]").forEach(card => {
          const href = card.getAttribute("href");
          const key = lessonKey(href);
          const numbers = href.match(/^(\d+)_[^/]+\/(\d+)_/);
          const title = card.querySelector("h4")?.textContent.trim() || card.textContent.trim();
          if (key) cards.set(key, {
            title: numbers ? `Okruh ${Number(numbers[1])} · Lekce ${Number(numbers[2])}: ${title}` : title
          });
        });
        renderDashboard(allFeedback);
      }).catch(error => {
        if (generation === currentGeneration) errorMessage(dashboardStatus, "Názvy lekcí se nepodařilo načíst.", error);
      });
      dashboard.hidden = false;
      dashboardStatus.textContent = "Načítání hodnocení…";
      dashboardRef = firebase.database().ref("users");
      dashboardRef.on("value", snapshot => {
        if (generation !== currentGeneration) return;
        allFeedback = snapshot.val() || {};
        renderDashboard(allFeedback);
      }, error => {
        if (generation === currentGeneration) errorMessage(dashboardStatus, "Hodnocení studentů se nepodařilo načíst.", error);
      });
    });
  };
  return { lessonKey, mountLesson, mountOverview, mountDashboard };
})();
