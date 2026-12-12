// ===== SEUS LINKS: um por linha, no formato  Título | endereço | categoria =====
const LINKS_TEXTO = `
GitHub | https://github.com | Código
Google Drive | https://drive.google.com | Arquivos
`;
const SENHA = "matheuslindo";
// ==============================================================================

const $ = id => document.getElementById(id);
const CHAVE = "links-da-equipe";
let texto = LINKS_TEXTO.trim(), depois = null, editando = null, cat = "", relogio = null;

// Mudanças locais valem só enquanto a lista do arquivo for a mesma
try {
  const salvo = JSON.parse(localStorage.getItem(CHAVE));
  if (salvo && salvo.base === LINKS_TEXTO) texto = salvo.texto;
} catch {}

const el = (tag, t, cls) => { const e = document.createElement(tag); if (t) e.textContent = t; if (cls) e.className = cls; return e; };
const links = () => texto.split("\n").filter(l => l.trim()).map((linha, i) => {
  const [titulo = "", url = "", categoria = ""] = linha.split("|").map(p => p.trim());
  return { i, titulo, url, categoria };
});

function guardar(novo) {
  texto = novo;
  try { localStorage.setItem(CHAVE, JSON.stringify({ base: LINKS_TEXTO, texto })); } catch {}
  render();
}

// A senha é pedida a cada ação, e o botão mostra o nome da ação
function comSenha(titulo, botao, acao) {
  depois = acao;
  $("tituloSenha").textContent = titulo;
  $("confirmarSenha").textContent = botao;
  $("senha").value = ""; mostrarSenha(false); $("erroSenha").hidden = true;
  $("dlgSenha").showModal();
}

function mostrarSenha(sim) {
  $("senha").type = sim ? "text" : "password";
  $("olho").setAttribute("aria-pressed", String(sim));
  $("olho").setAttribute("aria-label", sim ? "Ocultar senha" : "Mostrar senha");
}

function aviso(msg) {
  $("aviso").textContent = msg; $("aviso").hidden = false;
  clearTimeout(relogio);
  relogio = setTimeout(() => $("aviso").hidden = true, 2200);
}

// Funciona também onde o navegador bloqueia a área de transferência moderna
async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const campo = el("textarea"); campo.value = t; document.body.append(campo); campo.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {}
  campo.remove(); return ok;
}

const linhas = () => texto.split("\n").filter(l => l.trim());

function abrirLink(l) {
  editando = l || null;
  $("tituloLink").textContent = l ? "Alterar link" : "Adicionar link";
  $("salvarLink").textContent = l ? "Salvar alteração" : "Adicionar";
  $("url").value = l ? l.url : ""; $("titulo").value = l ? l.titulo : ""; $("categoria").value = l ? l.categoria : "";
  $("erroLink").hidden = true;
  $("dlgLink").showModal();
}

function render() {
  const todos = links();
  const cats = [...new Set(todos.map(l => l.categoria).filter(Boolean))];
  if (cat && !cats.includes(cat)) cat = "";
  $("chips").replaceChildren(...(cats.length ? ["", ...cats] : []).map(c => {
    const b = el("button", c || "Todos"); b.setAttribute("aria-pressed", String(c === cat));
    b.onclick = () => { cat = c; render(); }; return b;
  }));
  const q = $("busca").value.trim().toLowerCase();
  const vistos = todos.filter(l => (!cat || l.categoria === cat) && (l.titulo + " " + l.url + " " + l.categoria).toLowerCase().includes(q));
  $("lista").replaceChildren(...vistos.map(l => {
    const li = el("li"), a = el("a"), acoes = el("div", "", "acts");
    const url = /^https?:\/\//i.test(l.url) ? l.url : "https://" + l.url;
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.append(el("strong", l.titulo), el("span", [url.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0], l.categoria].filter(Boolean).join(" · ")));
    const copiar = el("button", "Copiar", "text");
    copiar.onclick = async () => aviso(await copiarTexto(url) ? "Link copiado" : "Não deu para copiar: " + url);
    const alterar = el("button", "Alterar link", "text");
    alterar.onclick = () => comSenha("Alterar “" + l.titulo + "”", "Alterar", () => abrirLink(l));
    const excluir = el("button", "Excluir", "text");
    excluir.onclick = () => comSenha("Excluir “" + l.titulo + "”?", "Excluir", () => {
      guardar(linhas().filter((_, i) => i !== l.i).join("\n"));
      aviso("Link excluído");
    });
    acoes.append(copiar, alterar, excluir); li.append(a, acoes); return li;
  }));
  $("status").textContent = vistos.length ? "" : "Nenhum link encontrado.";
  $("salvar").hidden = texto === LINKS_TEXTO.trim();
}

$("novo").onclick = () => comSenha("Adicionar link", "Adicionar", () => abrirLink());
$("olho").onclick = () => mostrarSenha($("senha").type === "password");

function confirmarSenha() {
  if ($("senha").value !== SENHA) {
    $("erroSenha").textContent = "vc não é chad para adicionar um link";
    $("erroSenha").hidden = false;
    return;
  }
  $("dlgSenha").close();
  depois();
}

function salvarLink() {
  const limpo = id => $(id).value.replace(/[|\r\n]/g, " ").trim();
  const url = limpo("url"), titulo = limpo("titulo");
  if (!url || !titulo || /\s/.test(url)) {
    $("erroLink").textContent = "Preencha o título e um endereço sem espaços."; $("erroLink").hidden = false; return;
  }
  const nova = [titulo, url, limpo("categoria")].join(" | "), lista = linhas();
  if (editando) lista[editando.i] = nova; else lista.push(nova);
  guardar(lista.join("\n"));
  $("dlgLink").close();
  aviso(editando ? "Link alterado" : "Link adicionado");
}

// Sem envio de formulário: clique e tecla Enter chamam a função direto
function ligar(form, botao, acao) {
  $(botao).onclick = acao;
  $(form).onkeydown = ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT") { ev.preventDefault(); acao(); } };
}
ligar("fSenha", "confirmarSenha", confirmarSenha);
ligar("fLink", "salvarLink", salvarLink);

$("copiarLista").onclick = async () => {
  if (await copiarTexto(texto)) return aviso("Lista copiada");
  $("saida").hidden = false; $("saida").value = texto; $("saida").select();
};
$("descartar").onclick = () => { try { localStorage.removeItem(CHAVE); } catch {} texto = LINKS_TEXTO.trim(); render(); };
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
$("busca").oninput = render;
render();
