const loginForm = document.getElementById("loginForm");
const password = document.getElementById("password");
const showPassword = document.getElementById("showPassword");

/* If already logged in, go to dashboard */
if (localStorage.getItem("agroToken")) {
    window.location.href = "/index.html";
}

/* Show/Hide Password */
showPassword.addEventListener("click", function () {
    if (password.type === "password") {
        password.type = "text";
        showPassword.textContent = "🙈";
    } else {
        password.type = "password";
        showPassword.textContent = "👁️";
    }
});

/* Login - calls backend API */
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const mobile = document.getElementById("username").value.trim();
    const pass = password.value.trim();

    if (!mobile || !pass) {
        alert("Please enter your login details.");
        return;
    }

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mobile, password: pass }),
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem("agroToken", data.token);
            localStorage.setItem("farmerName", data.name);
            localStorage.setItem("agroassistLoggedIn", "true");
            window.location.href = "/index.html";
        } else {
            alert(data.error || "Login failed.");
        }
    } catch (err) {
        alert("Server error. Please try again.");
    }
});

/* Google Login Demo */
document.getElementById("googleLogin").addEventListener("click", function () {
    alert("Google Login will be connected with OAuth in future.");
});

/* Forgot Password */
document.getElementById("forgotPassword").addEventListener("click", function (event) {
    event.preventDefault();
    alert("Password reset feature coming soon.");
});
