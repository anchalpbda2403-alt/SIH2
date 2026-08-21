const form = document.getElementById("signupForm");
const password = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const strengthBar = document.getElementById("strengthBar");
const strengthText = document.getElementById("strengthText");

/* Show/Hide Password */
togglePassword.addEventListener("click", function () {
    if (password.type === "password") {
        password.type = "text";
        togglePassword.textContent = "🙈";
    } else {
        password.type = "password";
        togglePassword.textContent = "👁️";
    }
});

/* Password Strength */
password.addEventListener("input", function () {
    const value = password.value;
    let strength = 0;
    if (value.length >= 8) strength++;
    if (/[A-Z]/.test(value)) strength++;
    if (/[0-9]/.test(value)) strength++;
    if (/[^A-Za-z0-9]/.test(value)) strength++;

    strengthBar.style.width = (strength * 25) + "%";

    if (strength <= 1) strengthText.textContent = "Weak password";
    else if (strength === 2) strengthText.textContent = "Medium password";
    else if (strength === 3) strengthText.textContent = "Good password";
    else strengthText.textContent = "Strong password";
});

/* Signup - sends all details to backend */
form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const mobile = document.getElementById("mobile").value.trim();
    const email = document.getElementById("email").value.trim();
    const state = document.getElementById("state").value;
    const district = document.getElementById("district").value.trim();
    const crop = document.getElementById("crop").value;
    const farmSize = document.getElementById("farmSize").value;
    const pass = password.value;

    if (!name || !mobile || !pass) {
        alert("Please fill all required fields.");
        return;
    }

    if (mobile.length !== 10) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
    }

    if (pass.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
    }

    try {
        const res = await fetch("/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name,
                mobile,
                password: pass,
                email,
                state,
                district,
                crop,
                farm_size: farmSize
            }),
        });
        const data = await res.json();

        if (res.ok) {
            alert("Account created successfully! 🌱");
            window.location.href = "login.html";
        } else {
            alert(data.error || "Signup failed.");
        }
    } catch (err) {
        alert("Server error. Please try again.");
    }
});
