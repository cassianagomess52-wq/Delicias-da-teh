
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
// CARREGAR PRODUTOS
// =====================================

async function loadProducts() {
  if (!productsGrid) return;

  productsGrid.innerHTML = "<p>Carregando produtos...</p>";

  try {
    const { data, error } = await supabaseClient
      .from("produtos")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;

    products = data || [];

    renderCategories();
    renderProducts();

  } catch (error) {
    console.error("Erro ao carregar produtos:", error);
    productsGrid.innerHTML =
      "<p>Não foi possível carregar os produtos. Tente novamente.</p>";
  }
}

// =====================================
// CATEGORIAS
// =====================================

function renderCategories() {
  if (!categoriesContainer) return;

  const categories = [
    "Todos",
    ...new Set(
      products.map(product => product.categoria).filter(Boolean)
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
  if (!productsGrid || !searchInput) return;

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

  if (emptyMessage) {
    emptyMessage.hidden = filteredProducts.length > 0;
  }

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
  if (!cartItems) return;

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

  if (cartCount) {
    cartCount.textContent = quantityTotal;
  }

  if (cartTotal) {
    cartTotal.textContent = formatPrice(total);
  }
}

// =====================================
// ABRIR E FECHAR CARRINHO
// =====================================

if (openCartButton && cartSection) {
  openCartButton.addEventListener("click", () => {
    cartSection.hidden = false;
  });
}

if (closeCartButton && cartSection) {
  closeCartButton.addEventListener("click", () => {
    cartSection.hidden = true;
  });
}

// =====================================
// BUSCAR PRODUTOS
// =====================================

if (searchInput) {
  searchInput.addEventListener("input", renderProducts);
}

// =====================================
// SALVAR PEDIDO E ABRIR WHATSAPP
// =====================================

if (orderForm) {
  orderForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (cart.length === 0) {
      alert("Adicione algum produto ao carrinho!");
      return;
    }

    const nome = document.getElementById("customer-name")?.value.trim();
    const endereco = document.getElementById("customer-address")?.value.trim();
    const observacao = document.getElementById("customer-observation")?.value.trim();

    if (!nome || !endereco) {
      alert("Preencha seu nome e endereço.");
      return;
    }

    const submitButton = orderForm.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Salvando pedido...";
    }

    try {
      if (typeof supabaseClient === "undefined") {
        throw new Error("A conexão com o Supabase não foi carregada.");
      }

      const { data, error } = await supabaseClient.rpc(
        "registrar_pedido",
        {
          p_nome_cliente: nome,
          p_itens: cart.map(item => ({
            produto_id: item.id,
            quantidade: item.quantity
          }))
        }
      );

      if (error) throw error;

      if (!data || !data.pedido_id) {
        throw new Error("O Supabase não confirmou o número do pedido.");
      }

    let mensagem = "Olá! Quero fazer um pedido. 🩷\n\n";

mensagem += "*DADOS DO CLIENTE*\n";
mensagem += `Nome: ${nome}\n`;
mensagem += `Endereço: ${endereco}\n\n`;

mensagem += "*MEU PEDIDO:*\n\n";

// Organizar produtos por categoria
const produtosPorCategoria = {};

cart.forEach(item => {
  const categoria = item.categoria || "Outros";

  if (!produtosPorCategoria[categoria]) {
    produtosPorCategoria[categoria] = [];
  }

  produtosPorCategoria[categoria].push(item);
});

// Mostrar cada categoria e seus produtos
Object.keys(produtosPorCategoria).forEach(categoria => {
  mensagem += `*${categoria.toUpperCase()}*\n`;

  produtosPorCategoria[categoria].forEach(item => {
    const subtotal = Number(item.preco) * item.quantity;

    mensagem += `${item.quantity}x ${item.nome} - ${formatPrice(subtotal)}\n`;
  });

  mensagem += "\n";
});

mensagem += `*TOTAL: ${formatPrice(data.total)}*\n`;
mensagem += `Observações: ${observacao || "Nenhuma"}\n`;

      

      mensagem += `\nTotal: ${formatPrice(data.total)}`;
      mensagem += `\nObservações: ${observacao || "Nenhuma"}`;
      mensagem += `\n\nNúmero do pedido: #${data.pedido_id}`;

      const telefone = "5531975595276";

      const link =
        `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;

      // Mostrar confirmação sem redirecionar automaticamente
      orderForm.innerHTML = `
        <div class="order-success">
          <h2>Pedido salvo com sucesso!</h2>
          <p>Seu pedido é o número <strong>#${data.pedido_id}</strong>.</p>
          <p>Agora toque no botão abaixo para continuar pelo WhatsApp.</p>
          <a
            href="${link}"
            target="_blank"
            rel="noopener noreferrer"
            class="whatsapp-button"
            style="display:block;text-align:center;padding:14px;margin-top:15px;background:#25D366;color:white;border-radius:10px;text-decoration:none;font-weight:bold;"
          >
            Abrir WhatsApp
          </a>
        </div>
      `;

      cart = [];
      renderCart();

    } catch (error) {
      console.error("Erro ao finalizar pedido:", error);

      alert(
        "Não foi possível finalizar o pedido.\n\nMotivo: " +
        (error.message || "Erro desconhecido")
      );

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Finalizar pedido";
      }
    }
  });
}

// =====================================
// INICIAR CARDÁPIO
// =====================================

renderCart();
loadProducts();

