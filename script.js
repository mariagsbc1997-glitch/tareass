// ====== UTILIDADES ======
const $ = (s) => document.querySelector(s);
// aca formateamos los numeros a moneda chilena 
function currencyCLP(n) {
  return new Intl.NumberFormat("es-CL").format(n);
}

function getCartKey() {
  const u = JSON.parse(localStorage.getItem("usuarioActivo"));
  return u ? `carrito_${u.email}` : `carrito_guest`;
}

function loadCart() {
  return JSON.parse(localStorage.getItem(getCartKey())) || [];
}
// aca podemos guardar el carrito en el local storage 
function saveCart(cart) {
  localStorage.setItem(getCartKey(), JSON.stringify(cart));
}

// ====== estado como tal del carrito 
let carrito = loadCart();

// ====== usamos el dom para mostrar los productos en el index mi parte fav 
function mostrarProductos() {
  const contenedor = document.querySelector(".contenedor-productos");
  contenedor.innerHTML = productos
    .map(
      (producto, index) => `
    <div class="producto">
      <img src="${producto.img}" alt="${producto.nombre}" width="150"><br>
      <strong>${producto.nombre}</strong><br>
      <span>$${currencyCLP(producto.precio)}</span><br>
      <button class="btn-comprar" data-index="${index}">Comprar</button>
    </div>
  `
    )
    .join("");

  document.querySelectorAll(".btn-comprar").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const index = Number(e.target.dataset.index);
      const p = productos[index];
      carrito.push({ ...p, cantidad: 1 });
      saveCart(carrito);
      mostrarCarrito();
    });
  });
}

// se muestran todas las funciones del carrito en el fronted//
function mostrarCarrito() {
  const lista = $("#lista-carrito");
  const totalSpan = $("#total");
  if (!lista || !totalSpan) return;

  if (carrito.length === 0) {
    lista.innerHTML = `<li>Tu carrito está vacío.</li>`;
  } else {
    lista.innerHTML = carrito
      .map(
        (item, index) => `
      <li>
        ${item.nombre} - $${currencyCLP(item.precio)}
        <button class="eliminar-item" data-index="${index}">❌</button>
      </li>
    `
      )
      .join("");
  }

  const total = carrito.reduce((acc, prod) => acc + prod.precio, 0);
  totalSpan.textContent = `Total: $${currencyCLP(total)}`;

  document.querySelectorAll(".eliminar-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const index = Number(e.target.dataset.index);
      carrito.splice(index, 1);
      saveCart(carrito);
      mostrarCarrito();
    });
  });

  renderEstadoLogin();
}

function vaciarCarrito() {
  carrito = [];
  saveCart(carrito);
  mostrarCarrito();
}

// para iniciar secion con los usuarios de ejemplo
function login(email, password) {
  const user = usuarios.find((u) => u.email === email && u.password === password);
  const msg = $("#login-msg");

  if (!user) {
    msg.textContent = "Credenciales inválidas.";
    msg.style.color = "tomato";
    return;
  }

  localStorage.setItem("usuarioActivo", JSON.stringify({ email: user.email }));
  // guardamos el carrito antes y despues de iniciar secion y no perdemos nada
  const guestCart = JSON.parse(localStorage.getItem("carrito_guest") || "[]");
  if (guestCart.length) {
    const userCart = JSON.parse(localStorage.getItem(`carrito_${user.email}`) || "[]");
    const merged = [...userCart, ...guestCart];
    localStorage.setItem(`carrito_${user.email}`, JSON.stringify(merged));
    localStorage.removeItem("carrito_guest");
  }

  carrito = loadCart();
  msg.textContent = `Sesión iniciada como ${user.email}`;
  msg.style.color = "lightgreen";
  toggleLoginUI();
  mostrarCarrito();
}

function logout() {
  localStorage.removeItem("usuarioActivo");
  carrito = loadCart(); 
  toggleLoginUI();
  mostrarCarrito();
}

function toggleLoginUI() {
  const user = JSON.parse(localStorage.getItem("usuarioActivo"));
  const email = $("#login-email");
  const pass = $("#login-pass");
  const btnIn = $("#btn-login");
  const btnOut = $("#btn-logout");

  if (user) {
    email.style.display = "none";
    pass.style.display = "none";
    btnIn.style.display = "none";
    btnOut.style.display = "inline-block";
  } else {
    email.style.display = "inline-block";
    pass.style.display = "inline-block";
    btnIn.style.display = "inline-block";
    btnOut.style.display = "none";
  }
}

function renderEstadoLogin() {
  const state = $("#estado-login");
  const user = JSON.parse(localStorage.getItem("usuarioActivo"));
  if (state) {
    state.textContent = user
      ? `Conectada como ${user.email}`
      : `No has iniciado sesión`;
  }
}

// ====== CHECKOUT (Stripe Checkout) ======
async function pagar() {
  const user = JSON.parse(localStorage.getItem("usuarioActivo"));
  if (!user) {
    alert("Debes iniciar sesión para pagar.");
    return;
  }
  if (carrito.length === 0) {
    alert("Tu carrito está vacío.");
    return;
  }

  try {
    const res = await fetch("http://localhost:4242/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cartItems: carrito.map((i) => ({
          name: i.nombre,
          price: i.precio,
          quantity: i.cantidad || 1,
        })),
        buyer: user.email,
      }),
    });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url; //
    } else {
      alert("No se pudo iniciar el pago.");
    }
  } catch (e) {
    console.error(e);
    alert("Error conectando con el servidor de pagos.");
  }
}

// eventos para mostrar los productos y el carrito
document.addEventListener("DOMContentLoaded", () => {
  mostrarProductos();
  mostrarCarrito();

  $("#vaciar-carrito")?.addEventListener("click", vaciarCarrito);

  const btnAbrirCarrito = $("#boton-carrito");
  const panelCarrito = $("#carrito-flotante");
  const btnCerrar = $("#cerrar-carrito");

  btnAbrirCarrito?.addEventListener("click", () => {
    panelCarrito.classList.add("activo");
    panelCarrito.classList.remove("oculto");
  });

  btnCerrar?.addEventListener("click", () => {
    panelCarrito.classList.remove("activo");
    panelCarrito.classList.add("oculto");
  });

  $("#btn-login")?.addEventListener("click", () => {
    const email = $("#login-email")?.value?.trim();
    const pass = $("#login-pass")?.value?.trim();
    login(email, pass);
  });

  $("#btn-logout")?.addEventListener("click", logout);
  $("#btn-pagar")?.addEventListener("click", pagar);

  toggleLoginUI();

  // feedback post-checkout
  const qs = new URLSearchParams(location.search);
  if (qs.get("success")) alert("¡Pago completado (TEST)!");
  if (qs.get("canceled")) alert("Pago cancelado.");
});
const total = calcularTotalCarrito(); // función que devuelve total en USD
