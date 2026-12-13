/* ==========================================================================
   THE CLOSET — scripts do site
   Dependências (carregadas com defer via CDN em cada página):
     - jQuery 3.7.1          (biblioteca)
     - Slick Carousel 1.8.1  (plugin 1: carousel do banner e de destaques)
     - jQuery Mask 1.14.16   (plugin 2: máscaras de CPF, telefone e CEP)
   Funcionalidades próprias: menu responsivo, accordion, lightbox da galeria,
   filtro/ordenação da vitrine, carrinho com itens e contador, validação do formulário,
   botão voltar ao topo.
   ========================================================================== */

$(function () {
  "use strict";

  /* ---------- Funções utilitárias ---------- */

  // Converte "R$ 199,90" ou data-preco="199.90" em número
  function paraNumero(valor) {
    return parseFloat(String(valor).replace(/[^\d,.-]/g, "").replace(",", ".")) || 0;
  }

  // Mantém os produtos escolhidos no localStorage para compartilhar entre páginas.
  function lerCarrinho() {
    try {
      var dados = localStorage.getItem("thecloset-carrinho-itens");
      var itens = dados ? JSON.parse(dados) : [];
      if (!Array.isArray(itens)) { throw new Error("Formato de carrinho inválido."); }
      var validos = itens.filter(function (item) {
        return item && typeof item.nome === "string" &&
          Number.isFinite(Number(item.preco)) &&
          typeof item.imagem === "string" && /^img\/[\w-]+\.(svg|webp|jpe?g|png)$/i.test(item.imagem);
      });
      return validos.reduce(function (agrupados, item) {
        var existente = agrupados.find(function (outro) {
          return outro.nome === item.nome && Number(outro.preco) === Number(item.preco) &&
            outro.imagem === item.imagem;
        });
        var quantidade = Number(item.quantidade);
        if (!Number.isInteger(quantidade) || quantidade < 1) { quantidade = 1; }
        if (existente) {
          existente.quantidade += quantidade;
        } else {
          agrupados.push({
            nome: item.nome,
            preco: Number(item.preco),
            imagem: item.imagem,
            quantidade: quantidade
          });
        }
        return agrupados;
      }, []);
    } catch (e) {
      console.error("Não foi possível ler os itens do carrinho.", e);
      return [];
    }
  }
  function gravarCarrinho(itens) {
    try {
      localStorage.setItem("thecloset-carrinho-itens", JSON.stringify(itens));
      return true;
    } catch (e) {
      console.error("Não foi possível salvar os itens do carrinho.", e);
      return false;
    }
  }
  function atualizarContador(itens) {
    var quantidade = itens.reduce(function (total, item) { return total + item.quantidade; }, 0);
    $(".carrinho__contador").text(quantidade);
  }
  function formatarPreco(valor) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
  }
  function renderizarCarrinho(itens) {
    var $lista = $("#itens-carrinho");
    if (!$lista.length) { return; }

    $lista.empty();
    var total = 0;
    itens.forEach(function (item, indice) {
      var preco = Number(item.preco);
      var subtotal = preco * item.quantidade;
      total += subtotal;
      var $linha = $("<li>").addClass("item-carrinho");
      $("<img>").attr({ src: item.imagem, alt: "" }).appendTo($linha);
      var $detalhes = $("<div>").addClass("item-carrinho__detalhes").appendTo($linha);
      $("<h3>").text(item.nome).appendTo($detalhes);
      $("<p>").text(formatarPreco(preco) + " cada").appendTo($detalhes);
      var $quantidade = $("<div>").addClass("item-carrinho__quantidade").appendTo($detalhes);
      $("<button>").attr({
        type: "button",
        "data-indice": indice,
        "aria-label": "Diminuir quantidade de " + item.nome,
        disabled: item.quantidade <= 1
      }).addClass("item-carrinho__alterar item-carrinho__diminuir").text("−").appendTo($quantidade);
      $("<span>").attr("aria-label", "Quantidade: " + item.quantidade)
        .text(item.quantidade).appendTo($quantidade);
      $("<button>").attr({
        type: "button",
        "data-indice": indice,
        "aria-label": "Aumentar quantidade de " + item.nome
      }).addClass("item-carrinho__alterar item-carrinho__aumentar").text("+").appendTo($quantidade);
      $("<strong>").addClass("item-carrinho__subtotal").text(formatarPreco(subtotal)).appendTo($detalhes);
      $("<button>").attr({
        type: "button",
        "data-indice": indice,
        "aria-label": "Remover " + item.nome
      })
        .addClass("item-carrinho__remover").text("Remover")
        .appendTo($linha);
      $lista.append($linha);
    });

    $("#subtotal-carrinho").text(formatarPreco(total));
    $("#carrinho-vazio").prop("hidden", itens.length > 0);
    $("#resumo-carrinho").prop("hidden", itens.length === 0);
    $("#finalizar-compra").prop("disabled", itens.length === 0);
  }

  // Marca campo como válido/inválido e mostra mensagem
  function marcarCampo($campo, valido, mensagem) {
    var $wrap = $campo.closest(".campo");
    $wrap.toggleClass("erro", !valido).toggleClass("ok", valido);
    $wrap.find(".mensagem-erro").text(valido ? "" : mensagem);
    $campo.attr("aria-invalid", !valido);
    return valido;
  }

  /* ---------- Menu responsivo (evento click) ---------- */
  var $toggle = $(".menu-toggle");
  var $menu = $("#menu-principal");

  $toggle.on("click", function () {
    var aberto = $(this).attr("aria-expanded") === "true";
    $(this).attr("aria-expanded", !aberto);
    $menu.toggleClass("aberto", !aberto);
  });

  // fecha o menu ao escolher um link (celular)
  $menu.on("click", "a", function () {
    $toggle.attr("aria-expanded", "false");
    $menu.removeClass("aberto");
  });

  /* ---------- Plugin 1: Slick Carousel ---------- */
  if ($.fn.slick) {
    $(".hero__slides").slick({
      dots: true,
      arrows: true,
      autoplay: true,
      autoplaySpeed: 5000,
      fade: true,
      adaptiveHeight: false
    });

    $(".carousel-produtos").slick({
      slidesToShow: 1,
      slidesToScroll: 1,
      dots: true,
      arrows: false,
      mobileFirst: true,          // breakpoints no mesmo espírito mobile-first
      responsive: [
        { breakpoint: 575, settings: { slidesToShow: 2 } },
        { breakpoint: 831, settings: { slidesToShow: 3, arrows: true } },
        { breakpoint: 1151, settings: { slidesToShow: 4, arrows: true } }
      ]
    });
  }

  /* ---------- Plugin 2: jQuery Mask ---------- */
  if ($.fn.mask) {
    $("#cpf, #cpf-checkout").mask("000.000.000-00");
    $("#telefone").mask("(00) 00000-0000");
    $("#cep, #cep-checkout").mask("00000-000");
  }

  /* ---------- Carrinho (click + animação) ---------- */
  var itensCarrinho = lerCarrinho();
  atualizarContador(itensCarrinho);
  renderizarCarrinho(itensCarrinho);

  $(document).on("click", ".adicionar-carrinho", function () {
    var $produto = $(this).closest(".produto");
    var $imagem = $produto.find(".produto__imagem img");
    var produto = {
      nome: $produto.find(".produto__info h3").text().trim(),
      preco: Number($produto.data("preco")),
      imagem: $imagem.attr("src")
    };
    var existente = itensCarrinho.find(function (item) {
      return item.nome === produto.nome && item.preco === produto.preco && item.imagem === produto.imagem;
    });
    if (existente) {
      existente.quantidade++;
    } else {
      produto.quantidade = 1;
      itensCarrinho.push(produto);
    }
    if (!gravarCarrinho(itensCarrinho)) {
      window.alert("Não foi possível salvar o carrinho neste navegador.");
      if (existente) {
        existente.quantidade--;
      } else {
        itensCarrinho.pop();
      }
      return;
    }
    atualizarContador(itensCarrinho);
    renderizarCarrinho(itensCarrinho);
    var $contador = $(".carrinho__contador");
    $contador.removeClass("pulsar");
    // força reflow para reiniciar a animação
    void $contador[0].offsetWidth;
    $contador.addClass("pulsar");
    $(this).text("Adicionado ✓");
  });

  $("#itens-carrinho").on("click", ".item-carrinho__remover, .item-carrinho__diminuir, .item-carrinho__aumentar", function () {
    var indice = Number($(this).attr("data-indice"));
    var item = itensCarrinho[indice];
    var removido = null;
    var quantidadeAnterior = item.quantidade;
    if ($(this).hasClass("item-carrinho__remover")) {
      removido = itensCarrinho.splice(indice, 1)[0];
    } else if ($(this).hasClass("item-carrinho__diminuir")) {
      item.quantidade--;
    } else {
      item.quantidade++;
    }
    if (!gravarCarrinho(itensCarrinho)) {
      if (removido) {
        itensCarrinho.splice(indice, 0, removido);
      } else {
        item.quantidade = quantidadeAnterior;
      }
      return;
    }
    atualizarContador(itensCarrinho);
    renderizarCarrinho(itensCarrinho);
  });

  $(".metodo-pagamento input").on("change", function () {
    var metodo = $(this).val();
    $(".pagamento-detalhe").prop("hidden", true);
    $('.pagamento-detalhe[data-metodo="' + metodo + '"]').prop("hidden", false);
    $("#codigo-cupom").prop("required", metodo === "cupom").val("").trigger("input");
  });

  /* ---------- Vitrine: filtro e ordenação (evento change) ---------- */
  $("#filtro-categoria").on("change", function () {
    var valor = $(this).val();
    $(".vitrine .produto").each(function () {
      var mostrar = valor === "todos" || $(this).data("categoria") === valor;
      $(this).toggleClass("oculto", !mostrar);
    });
  });

  $("#ordenar").on("change", function () {
    var criterio = $(this).val();
    var $vitrine = $(".vitrine");
    var itens = $vitrine.children(".produto").get();

    itens.sort(function (a, b) {
      var pa = paraNumero($(a).data("preco"));
      var pb = paraNumero($(b).data("preco"));
      if (criterio === "menor") { return pa - pb; }
      if (criterio === "maior") { return pb - pa; }
      return $(a).index() - $(b).index();
    });
    $vitrine.append(itens);
  });

  /* ---------- Destaque ao passar o mouse (mouseover/mouseout) ---------- */
  $(".produto").on("mouseover", function () {
    $(this).find(".selo").stop(true).fadeTo(200, 0.6);
  }).on("mouseout", function () {
    $(this).find(".selo").stop(true).fadeTo(200, 1);
  });

  /* ---------- Accordion (FAQ / notas olfativas) ---------- */
  $(".accordion__botao").on("click", function () {
    var $botao = $(this);
    var aberto = $botao.attr("aria-expanded") === "true";
    var $painel = $("#" + $botao.attr("aria-controls"));

    // fecha os outros itens do mesmo accordion
    $botao.closest(".accordion").find(".accordion__botao").not($botao)
      .attr("aria-expanded", "false")
      .each(function () { $("#" + $(this).attr("aria-controls")).slideUp(250); });

    $botao.attr("aria-expanded", !aberto);
    $painel.stop(true).slideToggle(250);
  });

  /* ---------- Lightbox da galeria ---------- */
  var $lightbox = $(".lightbox");

  $(".galeria").on("click", "a", function (evento) {
    evento.preventDefault();
    var $img = $(this).find("img");
    $lightbox.find("img").attr({ src: $(this).attr("href"), alt: $img.attr("alt") });
    $lightbox.addClass("ativo").attr("aria-hidden", "false");
    $lightbox.find(".lightbox__fechar").trigger("focus");
  });

  function fecharLightbox() {
    $lightbox.removeClass("ativo").attr("aria-hidden", "true");
  }
  $lightbox.on("click", function (evento) {
    if (evento.target === this || $(evento.target).is(".lightbox__fechar")) { fecharLightbox(); }
  });
  $(document).on("keydown", function (evento) {
    if (evento.key === "Escape") { fecharLightbox(); }
  });

  /* ---------- Pop-up de avaliações (página de produto) ---------- */
  var modalAvaliacoes = document.getElementById("modal-avaliacoes");
  if (modalAvaliacoes) {
    $("#abrir-avaliacoes").on("click", function () { modalAvaliacoes.showModal(); });
    $(modalAvaliacoes).on("click", function (evento) {
      // fecha no X ou clicando fora da caixa (no fundo escuro)
      if (evento.target === this || $(evento.target).is(".avaliacoes__fechar")) { modalAvaliacoes.close(); }
    });
  }

  /* ---------- Validação do formulário (blur, focus, change, submit) ---------- */
  var regras = {
    nome: function (v) { return v.trim().length >= 3 || "Informe seu nome completo."; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Informe um e-mail válido."; },
    telefone: function (v) { return v.replace(/\D/g, "").length >= 10 || "Informe um telefone com DDD."; },
    cpf: function (v) { return v === "" || validarCPF(v) || "CPF inválido."; },
    assunto: function (v) { return v !== "" || "Escolha um assunto."; },
    data: function (v) {
      if (v === "") { return true; }
      return new Date(v + "T00:00") >= new Date(new Date().toDateString()) || "Escolha uma data a partir de hoje.";
    },
    mensagem: function (v) { return v.trim().length >= 10 || "Escreva ao menos 10 caracteres."; }
  };

  function validarCPF(cpf) {
    cpf = cpf.replace(/\D/g, "");
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) { return false; }
    for (var t = 9; t < 11; t++) {
      var soma = 0;
      for (var i = 0; i < t; i++) { soma += cpf[i] * (t + 1 - i); }
      var digito = ((soma * 10) % 11) % 10;
      if (parseInt(cpf[t], 10) !== digito) { return false; }
    }
    return true;
  }

  $("#cpf-checkout, #codigo-cupom").on("input", function () {
    this.setCustomValidity("");
    $("#confirmacao-checkout").prop("hidden", true).hide();
  });

  function validarCEP(cep) {
    return /^[0-9]{5}-?[0-9]{3}$/.test(cep.trim());
  }

  function validarCampoCheckout($campo) {
    var valor = $campo.val();
    var resultado;
    if ($campo.attr("id") === "cep-checkout") {
      resultado = validarCEP(valor) || "Informe um CEP completo com 8 dígitos.";
    } else if ($campo.attr("id") === "cidade-entrega") {
      resultado = valor.trim().length >= 2 || "Informe uma cidade com ao menos 2 caracteres.";
    } else {
      resultado = $campo[0].selectedIndex > 0 || "Selecione um estado.";
    }
    return marcarCampo($campo, resultado === true, resultado);
  }

  var $camposEntrega = $("#cep-checkout, #cidade-entrega, #estado-entrega");
  $camposEntrega
    .on("blur change input", function () {
      validarCampoCheckout($(this));
      $("#confirmacao-checkout").prop("hidden", true).hide();
    })
    .on("invalid", function () { validarCampoCheckout($(this)); });

  $("#form-checkout").on("submit", function (evento) {
    evento.preventDefault();
    var tudoValido = true;
    $camposEntrega.each(function () {
      if (!validarCampoCheckout($(this))) { tudoValido = false; }
    });
    if (!tudoValido) {
      $camposEntrega.filter(function () {
        return $(this).closest(".campo").hasClass("erro");
      }).first().trigger("focus");
      return;
    }
    var $cpf = $("#cpf-checkout");
    if (!validarCPF($cpf.val())) {
      $cpf[0].setCustomValidity("Informe um CPF válido.");
      $cpf[0].reportValidity();
      return;
    }
    $cpf[0].setCustomValidity("");
    var metodo = $("input[name='metodo-pagamento']:checked").val();
    var $cupom = $("#codigo-cupom");
    if (metodo === "cupom" && !$cupom.val().trim()) {
      $cupom[0].setCustomValidity("Informe o código do cupom.");
      $cupom[0].reportValidity();
      return;
    }
    $cupom[0].setCustomValidity("");
    $("#confirmacao-checkout").prop("hidden", false).slideDown(300);
  });

  function validarCampo($campo) {
    var regra = regras[$campo.attr("name")];
    if (!regra) { return true; }
    var resultado = regra($campo.val());
    return marcarCampo($campo, resultado === true, resultado);
  }

  var $form = $("#form-contato");

  $form.find("input, select, textarea")
    .on("focus", function () { $(this).closest(".campo").removeClass("erro"); })
    .on("blur change", function () { validarCampo($(this)); });

  // contador de caracteres da mensagem
  $("#mensagem").on("input", function () {
    $("#contador-mensagem").text($(this).val().length + "/500");
  });

  $form.on("submit", function (evento) {
    evento.preventDefault();
    var tudoValido = true;
    $form.find("input, select, textarea").each(function () {
      if (!validarCampo($(this))) { tudoValido = false; }
    });

    var $aceite = $("#aceite");
    if (!$aceite.is(":checked")) {
      marcarCampo($aceite, false, "É preciso aceitar a política de privacidade.");
      tudoValido = false;
    } else {
      marcarCampo($aceite, true, "");
    }

    if (tudoValido) {
      $(".alerta-sucesso").slideDown(300);
      $form[0].reset();
      $form.find(".campo").removeClass("ok");
    } else {
      $form.find(".campo.erro").first().find("input, select, textarea").trigger("focus");
    }
  });

  /* ---------- Newsletter ---------- */
  $(".newsletter form").on("submit", function (evento) {
    evento.preventDefault();
    var email = $(this).find("input").val();
    var valido = regras.email(email) === true;
    $(this).find("button").text(valido ? "Inscrito ✓" : "E-mail inválido");
  });

  /* ---------- Voltar ao topo (scroll + click) ---------- */
  var $voltar = $(".voltar-topo");
  $(window).on("scroll", function () {
    $voltar.toggleClass("visivel", $(this).scrollTop() > 400);
  });
  $voltar.on("click", function () {
    $("html, body").animate({ scrollTop: 0 }, 500);
  });


  /* ---------- Página de produto: galeria, cor, tamanho, sacola e frete ---------- */
  // Fotos da camisa por cor: cada miniatura guarda um "modelo" de nome de arquivo,
  // em que % é trocado pela cor escolhida (Branca, Azul ou Verde).
  // Tamanhos de cada foto: XS (miniatura), OR (normal) e XG (telas grandes).
  var corAtual = $("input[name='cor']:checked").data("arquivo") || "Branca";
  function caminhoFoto(modelo, tamanho) {
    return "img/" + modelo.replace("%", corAtual) + tamanho + ".jpg";
  }
  function mostrarFoto($miniatura) {
    var modelo = $miniatura.data("modelo");
    if (!modelo) { return; }
    $("#imagem-principal").attr({
      src: caminhoFoto(modelo, "OR"),
      srcset: caminhoFoto(modelo, "OR") + " 453w, " + caminhoFoto(modelo, "XG") + " 755w"
    });
  }

  $(".miniatura").on("click", function () {
    $(".miniatura").removeClass("ativa");
    $(this).addClass("ativa");
    mostrarFoto($(this));
  });

  $("input[name='cor']").on("change", function () {
    $("#cor-selecionada").text(this.value);
    corAtual = $(this).data("arquivo");
    // troca as miniaturas e a foto principal para a cor escolhida
    $(".miniatura").each(function () {
      var modelo = $(this).data("modelo");
      $(this).find("img").attr({
        src: caminhoFoto(modelo, "XS"),
        srcset: caminhoFoto(modelo, "XS") + " 70w, " + caminhoFoto(modelo, "OR") + " 453w"
      });
    });
    mostrarFoto($(".miniatura.ativa"));
    $("#imagem-principal").attr("alt", "Camisa de linho " + this.value.toLowerCase());
    // a sacola guarda a foto da cor escolhida
    $("#botao-sacola").data("imagem", caminhoFoto("camisaLinha%", "OR")).text("Adicionar à sacola");
  });

  $("input[name='tamanho']").on("change", function () {
    $(".aviso-tamanho").prop("hidden", true);
  });

  $("#botao-sacola").on("click", function () {
    if (!$("input[name='tamanho']:checked").length) {
      $(".aviso-tamanho").prop("hidden", false);
      return;
    }
    // Usa o mesmo carrinho (lista de itens) das outras páginas e do checkout
    var produto = {
      nome: $("#titulo-produto").text().trim() + " (" +
        $("input[name='tamanho']:checked").val() + ", " + $("input[name='cor']:checked").val() + ")",
      preco: Number($(this).data("preco")),
      imagem: $(this).data("imagem")
    };
    var existente = itensCarrinho.find(function (item) {
      return item.nome === produto.nome && item.preco === produto.preco && item.imagem === produto.imagem;
    });
    if (existente) {
      existente.quantidade++;
    } else {
      produto.quantidade = 1;
      itensCarrinho.push(produto);
    }
    if (!gravarCarrinho(itensCarrinho)) {
      window.alert("Não foi possível salvar o carrinho neste navegador.");
      if (existente) { existente.quantidade--; } else { itensCarrinho.pop(); }
      return;
    }
    atualizarContador(itensCarrinho);
    renderizarCarrinho(itensCarrinho);
    var $contador = $(".carrinho__contador");
    $contador.removeClass("pulsar");
    void $contador[0].offsetWidth;
    $contador.addClass("pulsar");
    $(this).text("Adicionado à sacola ✓");
  });

  if ($.fn.mask) { $("#cep").mask("00000-000"); }
  $("#calcular-frete").on("click", function () {
    var cep = $("#cep").val().replace(/\D/g, "");
    var $resultado = $(".frete__resultado");
    if (cep.length !== 8) {
      $resultado.css("color", "var(--cor-erro)").text("Informe um CEP válido.");
      return;
    }
    $resultado.css("color", "").html("<strong>Normal:</strong> R$ 19,90 · até 7 dias úteis<br><strong>Expressa:</strong> R$ 34,90 · até 3 dias úteis");
  });

  /* ---------- Vídeo do YouTube: carrega o player só no clique ---------- */
  // Aberto direto do arquivo (file://) o YouTube recusa o player (erro 153);
  // nesse caso o link segue normalmente e abre o vídeo no próprio YouTube.
  $(".video-capa").on("click", function (evento) {
    if (window.location.protocol === "file:") { return; }
    evento.preventDefault();
    var id = $(this).data("video-id");
    var $player = $("<iframe>").attr({
      src: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1",
      title: $(this).attr("aria-label"),
      width: 560,
      height: 315,
      allow: "autoplay; encrypted-media; picture-in-picture; web-share",
      referrerpolicy: "strict-origin-when-cross-origin",
      allowfullscreen: ""
    });
    $(this).replaceWith($player);
  });

  /* ---------- Ano atual no rodapé ---------- */
  $(".ano-atual").text(new Date().getFullYear());
});
