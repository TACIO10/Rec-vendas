"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type Cliente = { id: string; nome: string; telefone: string; enviado: boolean; enviado_em: string | null };
type Modelo = { id: string; titulo: string; texto: string };
type Membro = { email: string; role: "owner" | "member" };

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [modoCadastro, setModoCadastro] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [membros, setMembros] = useState<Membro[]>([]);
  const [novoMembro, setNovoMembro] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [lote, setLote] = useState("");
  const [mostrarLote, setMostrarLote] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [tituloModelo, setTituloModelo] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "pendentes" | "enviados">("todos");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setAuthReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) { setAutorizado(null); setClientes([]); setModelos([]); setMembros([]); return; }
    carregarDados();
  }, [user]);

  async function carregarDados() {
    setCarregando(true); setErro("");
    const [mr, cr, tr] = await Promise.all([
      supabase.from("app_members").select("email, role").order("created_at"),
      supabase.from("clients").select("id, nome, telefone, enviado, enviado_em").order("created_at", { ascending: false }),
      supabase.from("message_templates").select("id, titulo, texto").order("created_at", { ascending: false }),
    ]);
    const lista = (mr.data ?? []) as Membro[];
    const permitido = lista.some((item) => item.email.toLowerCase() === user?.email?.toLowerCase());
    setAutorizado(permitido);
    if (permitido) { setMembros(lista); setClientes((cr.data ?? []) as Cliente[]); setModelos((tr.data ?? []) as Modelo[]); }
    if (mr.error || cr.error || tr.error) setErro("Não foi possível atualizar os dados.");
    setCarregando(false);
  }

  async function entrar(event: FormEvent) {
    event.preventDefault(); setErro(""); setAviso(""); setCarregando(true);
    const resultado = modoCadastro ? await supabase.auth.signUp({ email: email.trim(), password: senha }) : await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setCarregando(false);
    if (resultado.error) { setErro(resultado.error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : resultado.error.message); return; }
    if (modoCadastro && !resultado.data.session) setAviso("Cadastro criado. Confirme o e-mail recebido e depois entre.");
  }

  const enviados = clientes.filter((c) => c.enviado).length;
  const pendentes = clientes.length - enviados;
  const progresso = clientes.length ? Math.round((enviados / clientes.length) * 100) : 0;
  const listaFiltrada = useMemo(() => clientes.filter((c) => {
    const termo = busca.toLowerCase();
    return (c.nome.toLowerCase().includes(termo) || c.telefone.includes(termo)) && (filtro === "todos" || (filtro === "enviados" ? c.enviado : !c.enviado));
  }), [clientes, busca, filtro]);
  const souOwner = membros.some((m) => m.email.toLowerCase() === user?.email?.toLowerCase() && m.role === "owner");
  function limparNumero(valor: string) { return valor.replace(/\D/g, ""); }

  async function adicionarCliente(event: FormEvent) {
    event.preventDefault(); const numero = limparNumero(telefone);
    if (numero.length < 10) { setErro("Digite um número completo, com DDD."); return; }
    const { data, error } = await supabase.from("clients").insert({ nome: nome.trim(), telefone: numero }).select("id, nome, telefone, enviado, enviado_em").single();
    if (error) { setErro(error.code === "23505" ? "Esse número já está na lista." : "Não foi possível adicionar o cliente."); return; }
    setClientes((a) => [data as Cliente, ...a]); setNome(""); setTelefone(""); setErro("");
  }

  async function adicionarEmLote() {
    const existentes = new Set(clientes.map((c) => limparNumero(c.telefone)));
    const novos = lote.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).flatMap((linha) => {
      const partes = linha.split(/[,;\t]/).map((p) => p.trim()); const numero = limparNumero(partes.at(-1) ?? "");
      if (numero.length < 10 || existentes.has(numero)) return [];
      existentes.add(numero); return [{ nome: partes.length > 1 ? partes.slice(0, -1).join(" ") : "", telefone: numero }];
    });
    if (!novos.length) { setErro("Não encontrei números novos e válidos."); return; }
    const { data, error } = await supabase.from("clients").insert(novos).select("id, nome, telefone, enviado, enviado_em");
    if (error) { setErro("Não foi possível adicionar os contatos."); return; }
    setClientes((a) => [...(data as Cliente[]), ...a]); setLote(""); setMostrarLote(false); setErro("");
  }

  async function alternarEnviado(cliente: Cliente) {
    const enviado = !cliente.enviado; const enviado_em = enviado ? new Date().toISOString() : null;
    const { error } = await supabase.from("clients").update({ enviado, enviado_em }).eq("id", cliente.id);
    if (error) { setErro("Não foi possível atualizar o envio."); return; }
    setClientes((a) => a.map((c) => c.id === cliente.id ? { ...c, enviado, enviado_em } : c));
  }

  async function excluirCliente(id: string) { const { error } = await supabase.from("clients").delete().eq("id", id); if (!error) setClientes((a) => a.filter((c) => c.id !== id)); }
  function abrirWhatsApp(cliente: Cliente) {
    if (!mensagem.trim()) { setErro("Escreva ou selecione uma mensagem antes de abrir o WhatsApp."); return; }
    const numero = limparNumero(cliente.telefone); const destino = numero.startsWith("55") ? numero : `55${numero}`;
    window.open(`https://wa.me/${destino}?text=${encodeURIComponent(mensagem.replaceAll("{nome}", cliente.nome || "tudo bem"))}`, "_blank", "noopener,noreferrer");
  }

  async function salvarModelo() {
    if (!tituloModelo.trim() || !mensagem.trim()) { setErro("Dê um nome e escreva a mensagem do modelo."); return; }
    const { data, error } = await supabase.from("message_templates").insert({ titulo: tituloModelo.trim(), texto: mensagem.trim() }).select("id, titulo, texto").single();
    if (error) { setErro("Não foi possível salvar o modelo."); return; }
    setModelos((a) => [data as Modelo, ...a]); setTituloModelo(""); setErro("");
  }
  async function excluirModelo(id: string) { const { error } = await supabase.from("message_templates").delete().eq("id", id); if (!error) setModelos((a) => a.filter((m) => m.id !== id)); }
  async function adicionarMembro() {
    const novoEmail = novoMembro.trim().toLowerCase(); if (!novoEmail.includes("@")) { setErro("Digite um e-mail válido."); return; }
    const { data, error } = await supabase.from("app_members").insert({ email: novoEmail, role: "member" }).select("email, role").single();
    if (error) { setErro(error.code === "23505" ? "Esse funcionário já está autorizado." : "Não foi possível autorizar o funcionário."); return; }
    setMembros((a) => [...a, data as Membro]); setNovoMembro(""); setErro("");
  }
  async function removerMembro(emailMembro: string) { const { error } = await supabase.from("app_members").delete().eq("email", emailMembro); if (!error) setMembros((a) => a.filter((m) => m.email !== emailMembro)); }

  if (!authReady) return <main className="center-screen"><div className="loading-card">Carregando CarinhoZap…</div></main>;
  if (!user) return <main className="center-screen"><section className="auth-card"><div className="brand"><span>💚</span> CarinhoZap</div><p className="eyebrow">ÁREA DA EQUIPE</p><h1>{modoCadastro ? "Criar acesso" : "Entrar no painel"}</h1><p>Use seu e-mail autorizado para acessar a lista compartilhada.</p><form onSubmit={entrar}><label>E-mail</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><label>Senha</label><input type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} /><button className="send" disabled={carregando}>{carregando ? "Aguarde…" : modoCadastro ? "Criar conta" : "Entrar"}</button></form>{erro && <p className="error">{erro}</p>}{aviso && <p className="notice">{aviso}</p>}<button className="auth-switch" onClick={() => { setModoCadastro(!modoCadastro); setErro(""); }}>{modoCadastro ? "Já tenho conta" : "Primeiro acesso? Criar conta"}</button></section></main>;
  if (autorizado === false) return <main className="center-screen"><section className="auth-card"><div className="brand"><span>🔒</span> Acesso pendente</div><p>O e-mail <b>{user.email}</b> ainda não foi autorizado. Peça ao administrador para adicioná-lo em “Equipe autorizada”.</p><button className="send" onClick={() => supabase.auth.signOut()}>Sair</button></section></main>;

  return <main>
    <section className="hero compact-hero"><div className="top-session"><div className="brand"><span>💚</span> CarinhoZap</div><div><span>{user.email}</span><button onClick={() => supabase.auth.signOut()}>Sair</button></div></div><p className="eyebrow">RECUPERAÇÃO DE CARRINHOS ABANDONADOS</p><h1>{souOwner ? "Organize a equipe." : "Recupere vendas."}<br /><em>{souOwner ? "Prepare a fila de contatos." : "Um cliente de cada vez."}</em></h1><p className="intro">{souOwner ? "Como administrador, você gerencia os funcionários e adiciona os contatos que precisam de atendimento." : "Consulte a fila preparada pelo administrador, envie as mensagens e registre cada contato."}</p></section>
    <div className="workspace">
      {souOwner && <section className="card"><div className="card-heading"><div className="heart">👥</div><div><h2>Equipe autorizada</h2><p>Somente estes e-mails podem visualizar os clientes.</p></div></div><div className="member-add"><input type="email" placeholder="funcionario@empresa.com" value={novoMembro} onChange={(e) => setNovoMembro(e.target.value)} /><button onClick={adicionarMembro}>Autorizar funcionário</button></div><div className="member-list">{membros.map((m) => <div key={m.email}><span><b>{m.email}</b><small>{m.role === "owner" ? "Administrador" : "Funcionário"}</small></span>{m.role !== "owner" && <button onClick={() => removerMembro(m.email)}>Remover</button>}</div>)}</div></section>}
      {!souOwner && <section className="card"><div className="card-heading"><div className="heart">✦</div><div><h2>Mensagem da campanha</h2><p>Crie e compartilhe seus próprios modelos.</p></div></div><label>Escreva sua mensagem</label><textarea rows={5} maxLength={700} value={mensagem} onChange={(e) => setMensagem(e.target.value)} /><div className="editor-help"><span>Use <b>{"{nome}"}</b> para inserir o nome.</span><span>{mensagem.length}/700</span></div><div className="save-template"><div><label>Nome do modelo</label><input value={tituloModelo} onChange={(e) => setTituloModelo(e.target.value)} /></div><button onClick={salvarModelo}>Salvar como modelo</button></div><div className="my-templates"><div className="template-title"><strong>Modelos compartilhados</strong><span>{modelos.length}</span></div>{!modelos.length && <div className="template-empty">Nenhum modelo criado.</div>}{modelos.map((m) => <div className={mensagem === m.texto ? "template-row active-template" : "template-row"} key={m.id}><button className="template-select" onClick={() => setMensagem(m.texto)}><strong>{m.titulo}</strong><span>{m.texto}</span></button><button className="template-delete" onClick={() => excluirModelo(m.id)}>×</button></div>)}</div></section>}
      <section className="card"><div className="card-heading split-heading"><div className="heading-copy"><div className="heart">☷</div><div><h2>{souOwner ? "Fila de contatos" : "Contatos para atender"}</h2><p>{souOwner ? "Adicione os números que os funcionários deverão contatar." : "Abra o WhatsApp e marque cada atendimento concluído."}</p></div></div><div className="heading-actions"><button className="outline-button" onClick={carregarDados}>{carregando ? "Atualizando…" : "↻ Atualizar"}</button>{souOwner && <button className="outline-button" onClick={() => setMostrarLote(!mostrarLote)}>+ Adicionar vários</button>}</div></div>
        <div className="stats"><div><b>{clientes.length}</b><span>Total</span></div><div><b>{pendentes}</b><span>Pendentes</span></div><div className="success-stat"><b>{enviados}</b><span>Enviados</span></div><div className="progress-block"><span><b>{progresso}%</b> concluído</span><div className="progress"><i style={{ width: `${progresso}%` }} /></div></div></div>
        {souOwner && <form className="add-form" onSubmit={adicionarCliente}><div><label>Nome</label><input value={nome} onChange={(e) => setNome(e.target.value)} /></div><div><label>WhatsApp com DDD</label><input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} /></div><button className="add-button">Adicionar</button></form>}
        {souOwner && mostrarLote && <div className="bulk-box"><label>Cole um cliente por linha</label><textarea rows={5} placeholder={"Maria, 11999999999\nJoão, 21988888888"} value={lote} onChange={(e) => setLote(e.target.value)} /><div><small>Use “Nome, número” ou somente o número.</small><button onClick={adicionarEmLote}>Adicionar à lista</button></div></div>}{erro && <p className="error">{erro}</p>}
        <div className="list-toolbar"><input placeholder="🔎 Buscar nome ou número" value={busca} onChange={(e) => setBusca(e.target.value)} /><div className="filters">{(["todos", "pendentes", "enviados"] as const).map((item) => <button className={filtro === item ? "active" : ""} onClick={() => setFiltro(item)} key={item}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div></div>
        <div className="contact-list">{!listaFiltrada.length && <div className="empty"><span>🛒</span><h3>Lista vazia</h3><p>{souOwner ? "Adicione contatos para começar." : "O administrador ainda não adicionou contatos."}</p></div>}{listaFiltrada.map((c) => <article className={`${c.enviado ? "contact sent-contact" : "contact"} ${souOwner ? "admin-contact" : ""}`} key={c.id}>{!souOwner && <label className="check"><input type="checkbox" checked={c.enviado} onChange={() => alternarEnviado(c)} /><span>✓</span></label>}<div className="avatar">{c.nome ? c.nome[0].toUpperCase() : "?"}</div><div className="contact-info"><strong>{c.nome || "Cliente sem nome"}</strong><span>+{limparNumero(c.telefone).startsWith("55") ? limparNumero(c.telefone) : `55 ${limparNumero(c.telefone)}`}</span>{c.enviado_em && <small>Enviado em {new Date(c.enviado_em).toLocaleString("pt-BR")}</small>}</div><span className={c.enviado ? "status sent" : "status pending"}>{c.enviado ? "Enviado" : "Pendente"}</span>{!souOwner && <button className="whatsapp-button" onClick={() => abrirWhatsApp(c)}>◉ Abrir WhatsApp</button>}{souOwner && <button className="delete" onClick={() => excluirCliente(c.id)}>×</button>}</article>)}</div><p className="privacy">🔒 Dados protegidos e compartilhados pelo Supabase somente com a equipe autorizada.</p>
      </section>
    </div><footer>CarinhoZap • Recuperação organizada, atendimento humano. 💚</footer>
  </main>;
}
