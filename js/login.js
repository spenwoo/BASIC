(function () {
  "use strict";

  const PASSWORD = "zozobark";
  const SESSION_KEY = "bsic.unlocked";
  const loginScreen = document.getElementById("login-screen");
  const app = document.getElementById("app");
  const form = document.getElementById("login-form");
  const password = document.getElementById("login-password");
  const error = document.getElementById("login-error");

  function unlock() {
    loginScreen.hidden = true;
    loginScreen.classList.remove("active");
    app.hidden = false;
  }

  if (sessionStorage.getItem(SESSION_KEY) === "yes") {
    unlock();
  } else {
    password.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (password.value !== PASSWORD) {
      error.hidden = false;
      password.select();
      return;
    }

    sessionStorage.setItem(SESSION_KEY, "yes");
    unlock();
  });

  password.addEventListener("input", () => { error.hidden = true; });
})();
