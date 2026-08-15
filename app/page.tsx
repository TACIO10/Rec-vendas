"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Cliente = { id: string; nome: string; telefone: string; enviado: boolean; enviadoEm?: string };
type Modelo = { id: string; titulo: string; texto: string };

const exemplos: Cliente[] = [];

export default function Home() {
  const [clientes, setClientes] = useState<Cliente[]>(exemplos);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [lote, setLote] = useState("");
  const [mostrarLote, setMostrarLote] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [tituloModelo, setTituloModelo] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "pendentes" | "enviados">("todos");
  const [erro, setErro] = useState("");
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    try {
      const dados = localStorage.getItem("carinhozap-clientes");
      const texto = localStorage.getItem("carinhozap-mensagem");
      const modelosSalvos = localStorage.getItem("carinhozap-modelos");
      if (dados) setClientes(JSON.parse(dados));
      if (texto) setMensagem(texto);
      if (modelosSalvos) setModelos(JSON.parse(modelosSalvos));
    } catch { /* mantém a lista vazia se os dados locais estiverem inválidos */ }
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    localStorage.setItem("carinhozap-clientes", JSON.stringify(clientes));
    localStorage.setItem("carinhozap-mensagem", mensagem);
    localStorage.setItem("carinhozap-modelos", JSON.stringify(modelos));
  }, [clientes, mensagem, modelos, carregado]);

  const enviados = clientes.filter((cliente) => cliente.enviado).length;
  const pendentes = clientes.length - enviados;
  const progresso = clientes.length ? Math.round((enviados / clientes.length) * 100) : 0;
  const listaFiltrada = useMemo(() => clientes.filter((cliente) => {
    const termo = busca.toLowerCase();
    const combina = cliente.nome.toLowerCase().includes(termo) || cliente.telefone.includes(termo);
    const status = filtro === "todos" || (filtro === "enviados" ? cliente.enviado : !cliente.enviado);
    return combina && status;
  }), [clientes, busca, filtro]);

  function limparNumero(valor: string) { return valor.replace(/\D/g, ""); }

  function adicionarCliente(event: FormEvent) {
    event.preventDefault();
    const numero = limparNumero(telefone);
    if (numero.length < 10) { setErro("Digite um número completo, com DDD."); return; }
    if (clientes.some((cliente) => limparNumero(cliente.telefone) === numero)) { setErro("Esse número já está na lista."); return; }
    setClientes((atuais) => [{ id: crypto.randomUUID(), nome: nome.trim(), telefone: numero, enviado: false }, ...atuais]);
    setNome(""); setTelefone(""); setErro("");
  }

  function adicionarEmLote() {
    const linhas = lote.split(/\r?\n/).map((linha) => linha.trim()).filter(Boolean);
    const existentes = new Set(clientes.map((cliente) => limparNumero(cliente.telefone)));
    const novos: Cliente[] = [];
    linhas.forEach((linha) => {
      const partes = linha.split(/[,;\t]/).map((parte) => parte.trim());
      const possivelNumero = partes.length > 1 ? partes[partes.length - 1] : partes[0];
      const numero = limparNumero(possivelNumero);
      const nomeCliente = partes.length > 1 ? partes.slice(0, -1).join(" ") : "";
      if (numero.length >= 10 && !existentes.has(numero)) {
        novos.push({ id: crypto.randomUUID(), nome: nomeCliente, telefone: numero, enviado: false });
        existentes.add(numero);
      }
    });
    if (!novos.length) { setErro("Não encontrei números novos e válidos. Use uma linha por cliente."); return; }
    setClientes((atuais) => [...novos, ...atuais]);
    setLote(""); setMostrarLote(false); setErro("");
  }

  function alternarEnviado(id: string) {
    setClientes((atuais) => atuais.map((cliente) => cliente.id === id
      ? { ...cliente, enviado: !cliente.enviado, enviadoEm: !cliente.enviado ? new Date().toLocaleString("pt-BR") : undefined }
      : cliente));
  }

  function abrirWhatsApp(cliente: Cliente) {
    if (!mensagem.trim()) { setErro("Escreva ou selecione uma mensagem antes de abrir o WhatsApp."); return; }
    const numero = limparNumero(cliente.telefone);
    const numeroComPais = numero.startsWith("55") ? numero : `55${numero}`;
    const texto = mensagem.replaceAll("{nome}", cliente.nome || "tudo bem");
    window.open(`https://wa.me/${numeroComPais}?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  function salvarModelo() {
    if (!tituloModelo.trim()) { setErro("Dê um nome para o modelo."); return; }
    if (!mensagem.trim()) { setErro("Escreva a mensagem que deseja salvar."); return; }
    setModelos((atuais) => [{ id: crypto.randomUUID(), titulo: tituloModelo.trim(), texto: mensagem.trim() }, ...atuais]);
    setTituloModelo(""); setErro("");
  }

  return (
    <main>
      <section className="hero compact-hero">
        <div className="brand"><span>💚</span> CarinhoZap</div>
        <p className="eyebrow">RECUPERAÇÃO DE CARRINHOS ABANDONADOS</p>
        <h1>Recupere vendas.<br /><em>Um cliente de cada vez.</em></h1>
        <p className="intro">Organize os contatos, envie mensagens pelo WhatsApp e acompanhe o trabalho da sua equipe sem perder ninguém da lista.</p>
      </section>

      <div className="workspace">
        <section className="card campaign-card" aria-labelledby="campaign-title">
          <div className="card-heading">
            <div className="heart">✦</div>
            <div><h2 id="campaign-title">Mensagem da campanha</h2><p>Escolha um modelo ou personalize antes dos envios.</p></div>
          </div>
          <label htmlFor="mensagem">Escreva sua mensagem</label>
          <textarea id="mensagem" rows={5} maxLength={700} value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
          <div className="editor-help"><span>Use <b>{"{nome}"}</b> para colocar o nome de cada cliente.</span><span>{mensagem.length}/700</span></div>
          <div className="save-template">
            <div><label htmlFor="titulo-modelo">Nome do modelo</label><input id="titulo-modelo" placeholder="Ex.: Primeira tentativa" value={tituloModelo} onChange={(e) => setTituloModelo(e.target.value)} /></div>
            <button type="button" onClick={salvarModelo}>Salvar como modelo</button>
          </div>
          <div className="my-templates">
            <div className="template-title"><strong>Meus modelos</strong><span>{modelos.length} {modelos.length === 1 ? "modelo" : "modelos"}</span></div>
            {!modelos.length && <div className="template-empty">Você ainda não criou nenhum modelo. Escreva sua mensagem acima e clique em “Salvar como modelo”.</div>}
            {modelos.map((modelo) => <div className={mensagem === modelo.texto ? "template-row active-template" : "template-row"} key={modelo.id}>
              <button className="template-select" type="button" onClick={() => { setMensagem(modelo.texto); setErro(""); }}><strong>{modelo.titulo}</strong><span>{modelo.texto}</span></button>
              <button className="template-delete" type="button" aria-label={`Excluir modelo ${modelo.titulo}`} onClick={() => setModelos((atuais) => atuais.filter((item) => item.id !== modelo.id))}>×</button>
            </div>)}
          </div>
        </section>

        <section className="card contacts-card" aria-labelledby="contacts-title">
          <div className="card-heading split-heading">
            <div className="heading-copy"><div className="heart">☷</div><div><h2 id="contacts-title">Lista de clientes</h2><p>Controle quem já recebeu a mensagem.</p></div></div>
            <button className="outline-button" type="button" onClick={() => setMostrarLote(!mostrarLote)}>+ Adicionar vários</button>
          </div>

          <div className="stats">
            <div><b>{clientes.length}</b><span>Total</span></div><div><b>{pendentes}</b><span>Pendentes</span></div><div className="success-stat"><b>{enviados}</b><span>Enviados</span></div>
            <div className="progress-block"><span><b>{progresso}%</b> concluído</span><div className="progress"><i style={{ width: `${progresso}%` }} /></div></div>
          </div>

          <form className="add-form" onSubmit={adicionarCliente}>
            <div><label htmlFor="nome">Nome do cliente</label><input id="nome" placeholder="Ex.: Maria" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <div><label htmlFor="telefone">WhatsApp com DDD</label><input id="telefone" type="tel" inputMode="tel" placeholder="(11) 99999-9999" value={telefone} onChange={(e) => { setTelefone(e.target.value); setErro(""); }} /></div>
            <button className="add-button" type="submit">Adicionar</button>
          </form>

          {mostrarLote && <div className="bulk-box"><label htmlFor="lote">Cole um cliente por linha</label><textarea id="lote" rows={5} placeholder={"Maria, 11999999999\nJoão, 21988888888\n31977777777"} value={lote} onChange={(e) => setLote(e.target.value)} /><div><small>Você pode usar “Nome, número” ou somente o número.</small><button type="button" onClick={adicionarEmLote}>Adicionar à lista</button></div></div>}
          {erro && <p className="error" role="alert">{erro}</p>}

          <div className="list-toolbar">
            <input aria-label="Buscar clientes" placeholder="🔎 Buscar nome ou número" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <div className="filters" aria-label="Filtrar contatos">
              {(["todos", "pendentes", "enviados"] as const).map((item) => <button type="button" className={filtro === item ? "active" : ""} onClick={() => setFiltro(item)} key={item}>{item[0].toUpperCase() + item.slice(1)}</button>)}
            </div>
          </div>

          <div className="contact-list">
            {!listaFiltrada.length && <div className="empty"><span>🛒</span><h3>{clientes.length ? "Nenhum cliente neste filtro" : "Sua lista está vazia"}</h3><p>{clientes.length ? "Escolha outro filtro ou faça uma nova busca." : "Adicione o primeiro contato acima para começar a recuperar suas vendas."}</p></div>}
            {listaFiltrada.map((cliente) => (
              <article className={cliente.enviado ? "contact sent-contact" : "contact"} key={cliente.id}>
                <label className="check" title="Marcar como enviado"><input type="checkbox" checked={cliente.enviado} onChange={() => alternarEnviado(cliente.id)} /><span>✓</span></label>
                <div className="avatar">{cliente.nome ? cliente.nome[0].toUpperCase() : "?"}</div>
                <div className="contact-info"><strong>{cliente.nome || "Cliente sem nome"}</strong><span>+{limparNumero(cliente.telefone).startsWith("55") ? limparNumero(cliente.telefone) : `55 ${limparNumero(cliente.telefone)}`}</span>{cliente.enviadoEm && <small>Enviado em {cliente.enviadoEm}</small>}</div>
                <span className={cliente.enviado ? "status sent" : "status pending"}>{cliente.enviado ? "Enviado" : "Pendente"}</span>
                <button className="whatsapp-button" type="button" onClick={() => abrirWhatsApp(cliente)}>◉ Abrir WhatsApp</button>
                <button className="delete" type="button" aria-label={`Excluir ${cliente.nome || "cliente"}`} onClick={() => setClientes((atuais) => atuais.filter((item) => item.id !== cliente.id))}>×</button>
              </article>
            ))}
          </div>
          <p className="privacy">🔒 A lista fica salva somente neste aparelho e navegador.</p>
        </section>
      </div>
      <footer>CarinhoZap • Recuperação organizada, atendimento humano. 💚</footer>
    </main>
  );
}
