(() => {
  const API = "https://teunteun-board.siastreet.workers.dev";
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");
  const reviewForm = document.getElementById("reviewForm");
  const list = document.getElementById("reviewList");
  const who = document.getElementById("who");

  const token = () => localStorage.getItem("tt_member") || "";
  const setMsg = (id, text) => { document.getElementById(id).textContent = text || ""; };

  async function api(path, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token()) headers.Authorization = "Bearer " + token();
    const res = await fetch(API + path, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "요청을 처리하지 못했습니다.");
    return data;
  }

  function showMember(name) {
    signupForm.hidden = true;
    loginForm.hidden = true;
    reviewForm.hidden = false;
    who.textContent = name;
  }

  function showGuest() {
    localStorage.removeItem("tt_member");
    signupForm.hidden = false;
    loginForm.hidden = false;
    reviewForm.hidden = true;
  }

  function render(reviews) {
    if (!reviews.length) {
      list.innerHTML = '<p class="pm-empty">아직 등록된 후기가 없습니다.</p>';
      return;
    }
    list.innerHTML = reviews.map((item) => {
      const date = (item.created || "").slice(0, 10);
      const stars = "★".repeat(item.stars) + "☆".repeat(5 - item.stars);
      return '<article class="pm-review"><p class="pm-review-meta"><b>' + escapeHtml(item.name) + '</b><span>' + stars + '</span><time>' + escapeHtml(date) + '</time></p><p>' + escapeHtml(item.text) + "</p></article>";
    }).join("");
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));
  }

  async function loadReviews() {
    try {
      const data = await api("/reviews");
      render(data.reviews || []);
    } catch (err) {
      list.innerHTML = '<p class="pm-empty">후기를 불러오지 못했습니다.</p>';
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMsg("signupMsg", "");
    const form = new FormData(signupForm);
    try {
      const data = await api("/signup", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"),
          phone: form.get("phone"),
          address: form.get("address"),
          password: form.get("password"),
          agree: form.get("agree") === "on",
        }),
      });
      localStorage.setItem("tt_member", data.token);
      signupForm.reset();
      showMember(data.name);
    } catch (err) {
      setMsg("signupMsg", err.message);
    }
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMsg("loginMsg", "");
    const form = new FormData(loginForm);
    try {
      const data = await api("/login", {
        method: "POST",
        body: JSON.stringify({ phone: form.get("login_phone"), password: form.get("login_password") }),
      });
      localStorage.setItem("tt_member", data.token);
      loginForm.reset();
      showMember(data.name);
    } catch (err) {
      setMsg("loginMsg", err.message);
    }
  });

  reviewForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMsg("reviewMsg", "");
    const form = new FormData(reviewForm);
    try {
      await api("/review", {
        method: "POST",
        body: JSON.stringify({ stars: Number(form.get("stars")), text: form.get("text") }),
      });
      reviewForm.reset();
      setMsg("reviewMsg", "후기가 등록되었습니다.");
      loadReviews();
    } catch (err) {
      setMsg("reviewMsg", err.message);
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    showGuest();
    clearLogin();
  });

  let loginTouched = false;
  function clearLogin() {
    if (loginTouched) return;
    loginForm.querySelectorAll("input").forEach((input) => {
      if (document.activeElement === input) return;
      input.value = "";
      input.setAttribute("readonly", "readonly");
    });
  }
  loginForm.querySelectorAll("input").forEach((input) => {
    input.addEventListener("focus", () => {
      input.removeAttribute("readonly");
      if (!loginTouched) input.value = "";
    });
    input.addEventListener("keydown", () => { loginTouched = true; });
    input.addEventListener("input", () => { if (!loginTouched) input.value = ""; });
  });
  clearLogin();
  window.addEventListener("pageshow", clearLogin);
  const clearer = window.setInterval(() => {
    if (loginTouched) window.clearInterval(clearer);
    else clearLogin();
  }, 200);

  if (token()) {
    api("/me").then((data) => showMember(data.name)).catch(showGuest);
  }
  loadReviews();
})();
