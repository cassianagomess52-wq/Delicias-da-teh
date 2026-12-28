
// @ts-nocheck

// =====================================
// CONFIGURAÇÕES
// =====================================

let products = [];
let cart = [];
let selectedCategory = "Todos";

const productsGrid = document.getElementById("products-grid");
const categoriesContainer = document.getElementById("categories");
const searchInput = document.getElementById("search");
const emptyMessage = document.getElementById("empty-message");

const openCartButton = document.getElementById("open-cart");
const closeCartButton = document.getElementById("close-cart");
const cartSection = document.getElementById("cart");
const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const orderForm = document.getElementById("order-form");

// =====================================
// PREÇOS
// =====================================

function formatPrice(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// =====================================
// CARREGAR PRODUTOS DO SUPABASE
// =====================================

async function loadProducts() {
  productsGrid.innerHTML = "<p>Carregando produtos...</p>";

  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error("Erro ao carregar produtos:", error);
    productsGrid.innerHTML =
      "<p>Não foi possível carregar os produtos. Tente novamente.</p>";
    return;
  }

  products = data || [];

  renderCategories();
  renderProducts();
}

// =====================================
// CATEGORIAS
// =====================================

function renderCategories() {
  const categories = [
    "Todos",
    ...new Set(
      products
        .map(product => product.categoria)
        .filter(Boolean)
    )
  ];

  categoriesContainer.innerHTML = "";

  categories.forEach(category => {
    const button = document.createElement("button");

    button.textContent = category;
    button.className = "category-button";

    if (category === selectedCategory) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      selectedCategory = category;
      renderCategories();
      renderProducts();
    });

    categoriesContainer.appendChild(button);
  });
}

// =====================================
// MOSTRAR PRODUTOS
// =====================================

function renderProducts() {
  productsGrid.innerHTML = "";

  const search = searchInput.value.toLowerCase().trim();

  const filteredProducts = products.filter(product => {
    const matchesCategory =
      selectedCategory === "Todos" ||
      product.categoria === selectedCategory;

    const matchesSearch =
      (product.nome || "").toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  emptyMessage.hidden = filteredProducts.length > 0;

  filteredProducts.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";

    if (product.imagem) {
      const image = document.createElement("img");
      image.src = product.imagem;
      image.alt = product.nome;
      image.loading = "lazy";

      image.onerror = () => {
        image.style.display = "none";
      };

      card.appendChild(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "product-placeholder";
      placeholder.textContent = "🍰";
      card.appendChild(placeholder);
    }

    const name = document.createElement("h3");
    name.textContent = product.nome;

    const description = document.createElement("p");
    description.textContent = product.descricao || "";

    const price = document.createElement("div");
    price.className = "product-price";
    price.textContent = formatPrice(product.preco);

    const button = document.createElement("button");

    if (product.disponivel === false) {
      button.textContent = "Indisponível";
      button.disabled = true;
      button.classList.add("unavailable");
    } else {
      button.textContent = "Adicionar";

      button.addEventListener("click", () => {
        addToCart(product.id);
      });
    }

    card.appendChild(name);
    card.appendChild(description);
    card.appendChild(price);
    card.appendChild(button);

    productsGrid.appendChild(card);
  });
}

// =====================================
// ADICIONAR AO CARRINHO
// =====================================

function addToCart(productId) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product || product.disponivel === false) {
    alert("Este produto está indisponível!");
    return;
  }

  const existingItem = cart.find(
    item => String(item.id) === String(productId)
  );

  if (existingItem) {
    existingItem.quantity++;
  } else {
    cart.push({
      ...product,
      quantity: 1
    });
  }

  renderCart();
}

// =====================================
// ALTERAR QUANTIDADE
// =====================================

function changeQuantity(productId, amount) {
  const item = cart.find(
    item => String(item.id) === String(productId)
  );

  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(
      item => String(item.id) !== String(productId)
    );
  }

  renderCart();
}

// =====================================
// MOSTRAR CARRINHO
// =====================================

function renderCart() {
  cartItems.innerHTML = "";

  let total = 0;
  let quantityTotal = 0;

  if (cart.length === 0) {
    cartItems.innerHTML = "<p>Seu carrinho está vazio.</p>";
  }

  cart.forEach(item => {
    const subtotal = Number(item.preco) * item.quantity;

    total += subtotal;
    quantityTotal += item.quantity;

    const cartItem = document.createElement("div");
    cartItem.className = "cart-item";

    const name = document.createElement("strong");
    name.textContent = item.nome;

    const price = document.createElement("p");
    price.textContent = formatPrice(subtotal);

    const minus = document.createElement("button");
    minus.textContent = "−";
    minus.addEventListener("click", () => {
      changeQuantity(item.id, -1);
    });

    const quantity = document.createElement("span");
    quantity.textContent = ` ${item.quantity} `;

    const plus = document.createElement("button");
    plus.textContent = "+";
    plus.addEventListener("click", () => {
      changeQuantity(item.id, 1);
    });

    cartItem.appendChild(name);
    cartItem.appendChild(price);
    cartItem.appendChild(minus);
    cartItem.appendChild(quantity);
    cartItem.appendChild(plus);

    cartItems.appendChild(cartItem);
  });

  cartCount.textContent = quantityTotal;
  cartTotal.textContent = formatPrice(total);
}

// =====================================
// ABRIR E FECHAR CARRINHO
// =====================================

openCartButton.addEventListener("click", () => {
  cartSection.hidden = false;
});

closeCartButton.addEventListener("click", () => {
  cartSection.hidden = true;
});

// =====================================
// BUSCAR PRODUTOS
// =====================================

searchInput.addEventListener("input", renderProducts);

// =====================================
// SALVAR PEDIDO E FINALIZAR NO WHATSAPP
// =====================================

orderForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (cart.length === 0) {
    alert("Adicione algum produto ao carrinho!");
    return;
  }

  const nome = document.getElementById("customer-name").value.trim();
  const endereco = document.getElementById("customer-address").value.trim();
  const observacao = document.getElementById("customer-observation").value.trim();

  if (!nome || !endereco) {
    alert("Preencha seu nome e endereço.");
    return;
  }

  const whatsappWindow = window.open("about:blank", "_blank");
  const submitButton = orderForm.querySelector('button[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Salvando pedido...";
  }

  try {
    const { data, error } = await supabaseClient.rpc("registrar_pedido", {
      p_nome_cliente: nome,
      p_itens: cart.map(item => ({
        produto_id: item.id,
        quantidade: item.quantity
      }))
    });

    if (error) {
      console.error("Erro ao salvar pedido:", error);

      if (whatsappWindow) whatsappWindow.close();

      alert("Não foi possível salvar seu pedido. Tente novamente.");
      return;
    }

    let mensagem = "Olá! Quero fazer um pedido.\n\n";
    mensagem += `Nome: ${nome}\n`;
    mensagem += `Endereço: ${endereco}\n\n`;
    mensagem += "*Meu pedido:*\n";

    cart.forEach(item => {
      const subtotal = Number(item.preco) * item.quantity;
      mensagem += `${item.quantity}x ${item.nome} - ${formatPrice(subtotal)}\n`;
    });

    mensagem += `\nTotal: ${formatPrice(Number(data.total))}`;
    mensagem += `\nObservações: ${observacao || "Nenhuma"}`;
    mensagem += `\n\nNúmero do pedido: #${data.pedido_id}`;

    const telefone = "5531975595276";
    const link = `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;

    if (whatsappWindow) {
      whatsappWindow.location.href = link;
    } else {
      window.location.href = link;
    }

    alert(`Pedido #${data.pedido_id} salvo com sucesso!`);

    cart = [];
    renderCart();
    orderForm.reset();

  } catch (err) {
    console.error("Erro inesperado:", err);

    if (whatsappWindow) whatsappWindow.close();

    alert("Ocorreu um erro ao finalizar. Tente novamente.");

  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Finalizar pedido";
    }
  }
});

// =====================================
// INICIAR CARDÁPIO
// =====================================

renderCart();
loadProducts();
