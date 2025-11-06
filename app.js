  
/* ------------------ FIREBASE SETUP ------------------ */
var firebaseConfig = {
  apiKey: "AIzaSyDY8FIBISXLgmmDHSwY7mLsZn4l6ELuq6o",
  authDomain: "zamairfragrances-5985d.firebaseapp.com",
  databaseURL: "https://zamairfragrances-5985d-default-rtdb.firebaseio.com",
  projectId: "zamairfragrances-5985d",
  storageBucket: "zamairfragrances-5985d.firebasestorage.app",
  messagingSenderId: "453330541683",
  appId: "1:453330541683:web:55c65ff1f152baa5625e06",
  measurementId: "G-X9DP36ERK9"
};

firebase.initializeApp(firebaseConfig);
var database = firebase.database();
var auth = firebase.auth();

/* Create / Read Permanent User ID */
var userId = localStorage.getItem('zamair_user_id');
if (!userId) {
  userId = 'guest_' + Math.random().toString(36).substr(2, 9);
  localStorage.setItem('zamair_user_id', userId);
}
var cartRef = database.ref('carts/' + userId);

/* ------------------ HELPERS ------------------ */
function formatRs(n) {
  n = Number(n) || 0;
  return 'Rs' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function productKey(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

/* ------------------ CART DATABASE ACTIONS ------------------ */
function addItemToDb(name, price, img) {
  var key = productKey(name);
  cartRef.child(key).transaction(function (current) {
    if (current === null) {
      return { name: name, price: Number(price), quantity: 1, img: img, addedAt: firebase.database.ServerValue.TIMESTAMP };
    }
    current.quantity = (parseInt(current.quantity, 10) || 0) + 1;
    return current;
  });
}

function updateQtyByKey(key, delta) {
  cartRef.child(key).transaction(function (current) {
    var q = (parseInt(current.quantity, 10) || 0) + delta;
    if (q <= 0) return null;
    current.quantity = q;
    return current;
  });
}

function removeItemByKey(key) {
  cartRef.child(key).remove();
}

/* ------------------ RENDER CART ------------------ */
function renderCart(data) {
  var container = document.getElementById('cart-items-container');
  var totalEl = document.getElementById('cart-total');
  container.innerHTML = '';
  var total = 0;

  if (!data) {
    container.innerHTML = '<div class="empty-cart-message">Your cart is empty</div>';
    totalEl.textContent = 'Total: Rs0';
    return;
  }
  
  for (var key in data) {
    var it = data[key];
    var qty = parseInt(it.quantity, 10);
    var price = Number(it.price);
    total += qty * price;

    var div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML =
      '<div class="cart-item-info">' +
      '<div class="cart-item-name">' + it.name + '</div>' +
      '<div class="cart-item-price">' + formatRs(price) + ' x ' + qty + '</div>' +
      '</div>' +
      '<div class="cart-item-actions">' +
      '<button class="btn btn-sm btn-outline-secondary quantity-decrease" data-key="' + key + '">-</button>' +
      '<span class="cart-item-quantity mx-2">' + qty + '</span>' +
      '<button class="btn btn-sm btn-outline-secondary quantity-increase" data-key="' + key + '">+</button>' +
      '<span class="remove-item ms-2 text-danger" data-key="' + key + '"><i class="fa-solid fa-trash"></i></span>' +
      '</div>';

    container.appendChild(div);
  }

  totalEl.textContent = 'Total: ' + formatRs(total);
}

/* ------------------ REALTIME CART LISTENER ------------------ */
cartRef.on('value', function (snap) {
  renderCart(snap.val());
    var data = snap.val();
  var cartIcon = document.getElementById("cartIcon");
  var hasItems = data && Object.keys(data).length > 0;

  if (cartIcon) {
    // If there are items, add bounce
    if (hasItems) {
      if (cartIcon.className.indexOf("fa-bounce") === -1) {
        cartIcon.className += " fa-bounce";
      }
    } 
    // If cart is empty, remove bounce
    else {
      cartIcon.className = cartIcon.className.replace(/\bfa-bounce\b/g, "");
    }
  }
  
});

/* ------------------ ADD-TO-CART BUTTONS ------------------ */
var buttons = document.querySelectorAll('.add-to-cart');
for (var i = 0; i < buttons.length; i++) {
  buttons[i].onclick = function () {

    var name = this.getAttribute('data-name');
    var price = this.getAttribute('data-price');
    var img = this.closest('.card').querySelector('img').src;
    
    addItemToDb(name, price, img);

    /* OPEN OFFCANVAS AFTER ADD */
    var offEl = document.getElementById('offcanvasRight');
    var offInst = bootstrap.Offcanvas.getInstance(offEl);
    if (!offInst) offInst = new bootstrap.Offcanvas(offEl);
    offInst.show();
    
    /* BUTTON FEEDBACK */
    var original = this.innerHTML;
    this.innerHTML = 'Added!';
    this.classList.add('btn-success');
    var self = this;
    setTimeout(function () {
      self.innerHTML = original;
      self.classList.remove('btn-success');
    }, 900);
  };
}

/* ------------------ CART BUTTON CLICK HANDLING ------------------ */
document.getElementById('cart-items-container').onclick = function (e) {
  var target = e.target;
  var parent = target.closest('[data-key]');
  if (!parent) return;

  var key = parent.getAttribute('data-key');
  
  if (target.classList.contains('quantity-decrease')) {
    updateQtyByKey(key, -1);
  } else if (target.classList.contains('quantity-increase')) {
    updateQtyByKey(key, 1);
  } else if (parent.classList.contains('remove-item') || target.closest('.remove-item')) {
    removeItemByKey(key);
  }
};

/* ------------------ CONTACT FORM VALIDATION ------------------ */
function validateContactForm(formData) {
  var requiredFields = ["name", "email", "subject", "message"];
  for (var i = 0; i < requiredFields.length; i++) {
    var field = requiredFields[i];
    if (!formData[field] || formData[field].replace(/^\s+|\s+$/g, "") === "") {
      alert("Please fill in all required fields.");
      return false;
    }
  }
  
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(formData.email)) {
    alert("Please enter a valid email address.");
    return false;
  }

  return true;
}

/* ------------------ CONTACT FORM SUBMIT ------------------ */
var form = document.getElementById('contactForm');
if (form) {
  form.onsubmit = function (e) {
    e.preventDefault();
    
    var formData = {
      name: form.name.value,
      email: form.email.value,
      phone: form.phone.value,
      subject: form.subject.value,
      message: form.message.value,
      consent: form.consent.checked,
      timestamp: firebase.database.ServerValue.TIMESTAMP
    };

    if (!validateContactForm(formData)) return;

    database.ref('userMessage').push(formData);
    form.reset();
    alert('Message Sent!');
  };
}

// ---------------- SIMPLE LOGIN ----------------
var loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.onsubmit = function (e) {
    e.preventDefault();

    var email = document.getElementById("loginEmail").value;
    var password = document.getElementById("loginPassword").value;
    var msg = document.getElementById("loginMessage");

    if (email === "" || password === "") {
      msg.innerHTML = "Please fill all fields";
      return;
    }
    
    auth.signInWithEmailAndPassword(email, password)
      .then(function () {
        msg.innerHTML = "";
        alert("Login Successful!");
        document.querySelector("#offcanvasLogin .btn-close").click();

        var loginLi = document.querySelector('a[data-bs-target="#offcanvasLogin"]');
        if (loginLi) {
          loginLi.parentNode.parentNode.removeChild(loginLi.parentNode);
        }
      })
      .catch(function (error) {
        msg.innerHTML = "Something went wrong: ";
      });
  };
}

// ---------------- SIMPLE SIGNUP ----------------
var signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.onsubmit = function (e) {
    e.preventDefault();

    var name = document.getElementById("userName").value;
    var email = document.getElementById("signupEmail").value;
    var password = document.getElementById("SignupPassword").value;
    var msg = document.getElementById("signupMessage");
    
    if (name === "" || email === "" || password === "") {
      msg.innerHTML = "Please fill all fields";
      return;
    }
    
    auth.createUserWithEmailAndPassword(email, password)
      .then(function () {
        alert("Account Created Successfully!");
        document.querySelector("#offcanvasSignup .btn-close").click();

        // Open login offcanvas
        var loginEl = document.getElementById("offcanvasLogin");
        var loginInst = bootstrap.Offcanvas.getInstance(loginEl);
        if (!loginInst) loginInst = new bootstrap.Offcanvas(loginEl);
        loginInst.show();
      })
      .catch(function (error) {
        msg.innerHTML = error.message;
      });
  };
}


