// @ts-nocheck

// =====================================
// CONFIGURAÇÕES
// =====================================

const ADMIN_UID = "5bac08cc-9c94-4602-8fb8-61235c2c2e66";
const BUCKET = "fotos-produtos";

let products = [];
let categories = [];
let dadosCarregados = false;
let currentImage = "";
// =====================================
// NOTIFICAÇÕES BONITAS
// =====================================

function mostrarNotificacao(mensagem, tipo = "sucesso") {
  let notificacao = document.getElementById("admin-toast");

  if (!notificacao) {
    notificacao = document.createElement("div");
    notificacao.id = "admin-toast";
    notificacao.className = "admin-toast";
    document.body.appendChild(notificacao);
  }

  notificacao.className = "admin-toast " + tipo;
  notificacao.innerHTML = `
    <span class="toast-icon">♡</span>
    <div>
      <strong>Delícias da Té</strong>
      <p>${mensagem}</p>
    </div>
  `;

  notificacao.classList.add("show");

  clearTimeout(notificacao.timer);

  notificacao.timer = setTimeout(() => {
    notificacao.classList.remove("show");
  }, 3500);
}


// =====================================
// ELEMENTOS DO HTML
// =====================================

const loginSection = document.getElementById("login-section");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");

const adminContent = document.getElementById("admin-content");
const logoutButton = document.getElementById("logout-button");

const productForm = document.getElementById("product-form");
const productId = document.getElementById("product-id");
const productName = document.getElementById("product-name");
const productDescription = document.getElementById("product-description");
const productPrice = document.getElementById("product-price");
const productCategory = document.getElementById("product-category");
const productImage = document.getElementById("product-image");
const productAvailable = document.getElementById("product-available");
const imagePreview = document.getElementById("image-preview");
const adminProducts = document.getElementById("admin-products");
const adminOrders = document.getElementById("admin-orders");
const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-edit");

const categoryForm = document.getElementById("category-form");
const newCategory = document.getElementById("new-category");
const categoriesList = document.getElementById("categories-list");

const migrationButton = document.getElementById("migrate-data-button");
const migrationMessage = document.getElementById("migration-message");

// =====================================
// VERIFICAR ADMINISTRADOR
// =====================================

async function verificarAdministrador() {
  const { data, error } = await supabaseClient.auth.getUser();

  if (error) throw error;

  if (!data.user || data.user.id !== ADMIN_UID) {
    throw new Error("Acesso não autorizado.");
  }

  return data.user;
}

// =====================================
// LOGIN E ACESSO
// =====================================

async function verificarAcesso() {
  loginSection.hidden = false;
  adminContent.hidden = true;
  logoutButton.hidden = true;

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    const user = data.session?.user;

    if (!user) {
      dadosCarregados = false;
      products = [];
      categories = [];

      renderProducts();
      renderCategories();

      loginMessage.textContent = "";
      return;
    }

    if (user.id !== ADMIN_UID) {
      await supabaseClient.auth.signOut();
      throw new Error("Esta conta não tem autorização para acessar o painel.");
    }

    await carregarDadosSupabase();

    if (!dadosCarregados) {
      throw new Error("Não foi possível carregar os dados do painel.");
    }

    loginSection.hidden = true;
    adminContent.hidden = false;
    logoutButton.hidden = false;
    loginMessage.textContent = "";

  } catch (error) {
    console.error("Erro ao verificar acesso:", error);

    loginSection.hidden = false;
    adminContent.hidden = true;
    logoutButton.hidden = true;

    loginMessage.textContent =
      error.message || "Não foi possível verificar o acesso.";
  }
}

// =====================================
// ENTRAR
// =====================================

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  loginMessage.textContent = "Entrando...";

  try {
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: loginEmail.value.trim(),
      password: loginPassword.value
    });

    if (error) throw error;

    loginPassword.value = "";

    await verificarAcesso();

  } catch (error) {
    console.error("Erro no login:", error);
    loginMessage.textContent = "E-mail ou senha incorretos.";
  }
});

// =====================================
// SAIR
// =====================================

logoutButton.addEventListener("click", async function () {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("Não foi possível sair: " + error.message);
    return;
  }

  await verificarAcesso();
});

// =====================================
// CARREGAR DADOS DO SUPABASE
// =====================================

async function carregarDadosSupabase() {
  dadosCarregados = false;

  try {
    await verificarAdministrador();

    const resultadoProdutos = await supabaseClient
      .from("produtos")
      .select("*")
      .order("id", { ascending: true });

    if (resultadoProdutos.error) {
      throw resultadoProdutos.error;
    }

    const resultadoCategorias = await supabaseClient
      .from("categorias")
      .select("*")
      .order("nome", { ascending: true });

    if (resultadoCategorias.error) {
      throw resultadoCategorias.error;
    }

    products = resultadoProdutos.data || [];
    categories = resultadoCategorias.data || [];

    renderCategories();
    renderProducts();

    await carregarPedidos();

    dadosCarregados = true;

  } catch (error) {
    dadosCarregados = false;
    console.error("Erro ao carregar dados:", error);
    throw error;
  }
}

// =====================================
// MOSTRAR CATEGORIAS
// =====================================

function renderCategories() {
  categoriesList.innerHTML = "";

  productCategory.innerHTML =
    '<option value="">Selecione uma categoria</option>';

  categories.forEach(function (category) {
    const nome = category.nome;

    const option = document.createElement("option");
    option.value = nome;
    option.textContent = nome;
    productCategory.appendChild(option);

    const item = document.createElement("div");
    item.className = "category-item";

    const texto = document.createElement("span");
    texto.textContent = nome;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = "Excluir";

    botao.addEventListener("click", function () {
      deleteCategory(nome);
    });

    item.appendChild(texto);
    item.appendChild(botao);

    categoriesList.appendChild(item);
  });
}

// =====================================
// CADASTRAR CATEGORIA
// =====================================

categoryForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!dadosCarregados) {
    alert("Aguarde o carregamento dos dados.");
    return;
  }

  const nome = newCategory.value.trim();

  if (!nome) return;

  try {
    await verificarAdministrador();

    const { error } = await supabaseClient
      .from("categorias")
      .insert({ nome: nome });

    if (error) throw error;

    newCategory.value = "";

    await carregarDadosSupabase();

    alert("Categoria cadastrada com sucesso!");

  } catch (error) {
    console.error("Erro ao cadastrar categoria:", error);
    alert("Não foi possível cadastrar: " + error.message);
  }
});

// =====================================
// EXCLUIR CATEGORIA
// =====================================

async function deleteCategory(nome) {
  if (!dadosCarregados) return;

  const possuiProdutos = products.some(function (product) {
    return product.categoria === nome;
  });

  if (possuiProdutos) {
    alert("Não é possível excluir uma categoria que possui produtos.");
    return;
  }

  if (!confirm("Deseja excluir esta categoria?")) return;

  try {
    await verificarAdministrador();

    const { error } = await supabaseClient
      .from("categorias")
      .delete()
      .eq("nome", nome);

    if (error) throw error;

    await carregarDadosSupabase();

    alert("Categoria excluída!");

  } catch (error) {
    console.error("Erro ao excluir categoria:", error);
    alert("Não foi possível excluir: " + error.message);
  }
}

// =====================================
// MOSTRAR PRODUTOS
// =====================================

function renderProducts() {
  adminProducts.innerHTML = "";

  if (products.length === 0) {
    adminProducts.innerHTML = "<p>Nenhum produto cadastrado.</p>";
    return;
  }

  products.forEach(function (product) {
    const card = document.createElement("div");
    card.className = "product-admin-card";

    if (product.imagem) {
      const imagem = document.createElement("img");
      imagem.src = product.imagem;
      imagem.alt = product.nome;
      imagem.className = "product-admin-image";
      card.appendChild(imagem);
    }

    const nome = document.createElement("h3");
    nome.textContent = product.nome;

    const descricao = document.createElement("p");
    descricao.textContent = product.descricao || "";

    const preco = document.createElement("p");
    preco.textContent = Number(product.preco).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

    const categoria = document.createElement("p");
    categoria.textContent =
      "Categoria: " + (product.categoria || "Sem categoria");

    const disponibilidade = document.createElement("p");
    disponibilidade.textContent = product.disponivel
      ? "Disponível"
      : "Indisponível";

    const editar = document.createElement("button");
    editar.type = "button";
    editar.textContent = "Editar";

    editar.addEventListener("click", function () {
      editProduct(product.id);
    });

    const excluir = document.createElement("button");
    excluir.type = "button";
    excluir.textContent = "Excluir";

    excluir.addEventListener("click", function () {
      deleteProduct(product.id);
    });

    card.appendChild(nome);
    card.appendChild(descricao);
    card.appendChild(preco);
    card.appendChild(categoria);
    card.appendChild(disponibilidade);
    card.appendChild(editar);
    card.appendChild(excluir);

    adminProducts.appendChild(card);
  });
}
// =====================================
// PREPARAR FOTO
// =====================================

function comprimirImagem(file) {
  return new Promise(function (resolve, reject) {
    const imagem = new Image();
    const leitor = new FileReader();

    leitor.onload = function () {
      imagem.src = leitor.result;
    };

    leitor.onerror = reject;

    imagem.onload = function () {
      const canvas = document.createElement("canvas");
      const limite = 1000;

      let largura = imagem.width;
      let altura = imagem.height;

      if (largura > limite || altura > limite) {
        const proporcao = Math.min(
          limite / largura,
          limite / altura
        );

        largura *= proporcao;
        altura *= proporcao;
      }

      canvas.width = largura;
      canvas.height = altura;

      const contexto = canvas.getContext("2d");
      contexto.drawImage(imagem, 0, 0, largura, altura);

      canvas.toBlob(function (blob) {
        if (!blob) {
          reject(new Error("Não foi possível preparar a imagem."));
          return;
        }

        resolve(blob);
      }, "image/jpeg", 0.8);
    };

    imagem.onerror = reject;

    leitor.readAsDataURL(file);
  });
}

// =====================================
// ENVIAR FOTO PARA O STORAGE
// =====================================

async function enviarImagem(file) {
  const blob = await comprimirImagem(file);

  const nomeArquivo =
    Date.now() + "-" +
    Math.random().toString(36).substring(2) +
    ".jpg";

  const { error } = await supabaseClient.storage
    .from(BUCKET)
    .upload(nomeArquivo, blob, {
      contentType: "image/jpeg",
      upsert: false
    });

  if (error) throw error;

  const { data } = supabaseClient.storage
    .from(BUCKET)
    .getPublicUrl(nomeArquivo);

  return data.publicUrl;
}

// =====================================
// PRÉVIA DA FOTO
// =====================================

productImage.addEventListener("change", function () {
  const file = productImage.files[0];

  if (!file) return;

  imagePreview.src = URL.createObjectURL(file);
  imagePreview.hidden = false;
});

// =====================================
// SALVAR OU ATUALIZAR PRODUTO
// =====================================

productForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!dadosCarregados) {
    alert("Aguarde o carregamento dos dados.");
    return;
  }

  const editando = Boolean(productId.value);

  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  try {
    await verificarAdministrador();

    let imagemFinal = currentImage;

    const arquivo = productImage.files[0];

    if (arquivo) {
      imagemFinal = await enviarImagem(arquivo);
    }

    const produto = {
      nome: productName.value.trim(),
      descricao: productDescription.value.trim(),
      preco: Number(productPrice.value),
      categoria: productCategory.value,
      imagem: imagemFinal || null,
      disponivel: productAvailable.checked
    };

    if (!produto.nome || !produto.categoria || produto.preco < 0) {
      throw new Error("Confira o nome, a categoria e o preço.");
    }

    if (editando) {
      const { error } = await supabaseClient
        .from("produtos")
        .update(produto)
        .eq("id", Number(productId.value));

      if (error) throw error;

    } else {
      const { error } = await supabaseClient
        .from("produtos")
        .insert(produto);

      if (error) throw error;
    }

    resetForm();
    await carregarDadosSupabase();

    alert(editando
      ? "Produto atualizado com sucesso!"
      : "Produto cadastrado com sucesso!"
    );

  } catch (error) {
    console.error("Erro ao salvar produto:", error);
    alert("Não foi possível salvar: " + error.message);

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = productId.value
      ? "Atualizar produto"
      : "Salvar produto";
  }
});

// =====================================
// EDITAR PRODUTO
// =====================================

function editProduct(id) {
  if (!dadosCarregados) return;

  const product = products.find(function (item) {
    return Number(item.id) === Number(id);
  });

  if (!product) return;

  productId.value = product.id;
  productName.value = product.nome;
  productDescription.value = product.descricao || "";
  productPrice.value = product.preco;
  productCategory.value = product.categoria || "";

  currentImage = product.imagem || "";
  productImage.value = "";

  if (currentImage) {
    imagePreview.src = currentImage;
    imagePreview.hidden = false;
  } else {
    imagePreview.src = "";
    imagePreview.hidden = true;
  }

  productAvailable.checked = product.disponivel;

  saveButton.textContent = "Atualizar produto";
  cancelButton.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// =====================================
// EXCLUIR PRODUTO
// =====================================

async function deleteProduct(id) {
  if (!dadosCarregados) return;

  if (!confirm("Deseja realmente excluir este produto?")) return;

  try {
    await verificarAdministrador();

    const { error } = await supabaseClient
      .from("produtos")
      .delete()
      .eq("id", Number(id));

    if (error && error.code === "23503") {
      const { error: updateError } = await supabaseClient
        .from("produtos")
        .update({ disponivel: false })
        .eq("id", Number(id));

      if (updateError) throw updateError;

      await carregarDadosSupabase();

      alert(
        "Este produto possui pedidos antigos e foi mantido como indisponível."
      );

      return;
    }

    if (error) throw error;

    await carregarDadosSupabase();

    alert("Produto excluído com sucesso!");

  } catch (error) {
    console.error("Erro ao excluir produto:", error);
    alert("Não foi possível excluir: " + error.message);
  }
}

// =====================================
// LIMPAR FORMULÁRIO
// =====================================

function resetForm() {
  productForm.reset();

  productId.value = "";
  currentImage = "";

  imagePreview.src = "";
  imagePreview.hidden = true;

  productAvailable.checked = true;

  saveButton.textContent = "Salvar produto";
  cancelButton.hidden = true;
}

// =====================================
// CANCELAR EDIÇÃO
// =====================================

cancelButton.addEventListener("click", resetForm);

// =====================================
// TRANSFERÊNCIA ANTIGA
// =====================================

if (migrationButton) {
  migrationButton.hidden = true;
}

if (migrationMessage) {
  migrationMessage.textContent =
    "Os produtos e categorias já estão no banco de dados.";
}

// =====================================
// GERENCIAR PEDIDOS
// =====================================

async function carregarPedidos() {
  adminOrders.textContent = "Carregando pedidos...";

  try {
    await verificarAdministrador();

    const { data: pedidos, error } = await supabaseClient
      .from("pedidos")
      .select("*")
      .order("criado_em", { ascending: false });

    if (error) throw error;

    adminOrders.innerHTML = "";

    if (!pedidos || pedidos.length === 0) {
      adminOrders.textContent = "Nenhum pedido recebido ainda.";
      return;
    }

    const ids = pedidos.map(function (pedido) {
      return pedido.id;
    });

    const { data: itens, error: erroItens } = await supabaseClient
      .from("itens_pedido")
      .select("*")
      .in("pedido_id", ids);

    if (erroItens) throw erroItens;

    pedidos.forEach(function (pedido) {
      const card = document.createElement("div");
      card.className = "order-card";

      const titulo = document.createElement("h3");
      titulo.textContent = "Pedido #" + pedido.id;
      card.appendChild(titulo);

      const cliente = document.createElement("p");
      cliente.textContent = "Cliente: " + pedido.nome_cliente;
      card.appendChild(cliente);

      const telefone = document.createElement("p");
      telefone.textContent =
        "Telefone: " + (pedido.telefone || "Não informado");
      card.appendChild(telefone);

      const data = document.createElement("p");
      data.textContent = "Data: " +
        new Date(pedido.criado_em).toLocaleString("pt-BR");
      card.appendChild(data);

      const subtitulo = document.createElement("strong");
      subtitulo.textContent = "Produtos:";
      card.appendChild(subtitulo);

      const itensPedido = (itens || []).filter(function (item) {
        return Number(item.pedido_id) === Number(pedido.id);
      });

      if (itensPedido.length === 0) {
        const semItens = document.createElement("p");
        semItens.textContent = "Nenhum item registrado neste pedido.";
        card.appendChild(semItens);
      }

      itensPedido.forEach(function (item) {
        const linha = document.createElement("p");

        linha.textContent =
          item.quantidade + "x " +
          item.nome_produto + " - " +
          Number(item.preco).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
          });

        card.appendChild(linha);
      });

      const total = document.createElement("h3");
      total.textContent = "Total: " +
        Number(pedido.total).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        });

      card.appendChild(total);

      const label = document.createElement("label");
      label.textContent = "Status do pedido:";
      card.appendChild(label);

      const seletor = document.createElement("select");

      ["Pendente", "Em preparo", "Entregue"].forEach(function (status) {
        const opcao = document.createElement("option");
        opcao.value = status;
        opcao.textContent = status;
        seletor.appendChild(opcao);
      });

      seletor.value = pedido.status || "Pendente";

      seletor.addEventListener("change", function () {
        atualizarStatusPedido(pedido.id, seletor.value, seletor);
      });

      
      card.appendChild(seletor);

// BOTÃO EXCLUIR PEDIDO ENTREGUE
if (String(pedido.status || "").trim().toLowerCase() === "entregue") {
  const excluirPedido = document.createElement("button");

  excluirPedido.type = "button";
  excluirPedido.textContent = "🗑️ Excluir pedido";

  excluirPedido.addEventListener("click", function () {
    excluirPedidoEntregue(pedido.id, excluirPedido);
  });

  card.appendChild(excluirPedido);
}

adminOrders.appendChild(card);
    });

  } catch (error) {
    console.error("Erro ao carregar pedidos:", error);
    adminOrders.textContent =
      "Erro ao carregar pedidos: " + error.message;
  }
}
// =====================================
// EXCLUIR PEDIDO ENTREGUE
// =====================================

async function excluirPedidoEntregue(id, botao) {
  if (!confirm(
    "Tem certeza que deseja excluir este pedido entregue? Essa ação não pode ser desfeita."
  )) {
    return;
  }

  botao.disabled = true;
  botao.textContent = "Excluindo...";

  try {
    await verificarAdministrador();

    const { error } = await supabaseClient.rpc(
      "excluir_pedido_entregue",
      {
        p_pedido_id: Number(id)
      }
    );

    if (error) throw error;

    alert("Pedido excluído com sucesso!");

    await carregarPedidos();

  } catch (error) {
    console.error("Erro ao excluir pedido:", error);

    alert("Não foi possível excluir o pedido: " + error.message);

    botao.disabled = false;
    botao.textContent = "🗑️ Excluir pedido";
  }
}
// =====================================
// ATUALIZAR STATUS DO PEDIDO
// =====================================

async function atualizarStatusPedido(id, status, seletor) {
  seletor.disabled = true;

  try {
    await verificarAdministrador();

    const { data, error } = await supabaseClient
      .from("pedidos")
      .update({ status: status })
      .eq("id", id)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Nenhum pedido foi atualizado.");
    }

  mostrarNotificacao("Pedido atualizado com sucesso!");

  } catch (error) {
    console.error("Erro ao atualizar status:", error);
    alert("Não foi possível atualizar: " + error.message);
    await carregarPedidos();

  } finally {
    seletor.disabled = false;
  }
}

// =====================================
// INICIAR PAINEL
// =====================================

renderCategories();
renderProducts();
verificarAcesso();
