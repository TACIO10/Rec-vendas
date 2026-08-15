"use client";

import { FormEvent, useMemo, useState } from "react";

const mensagens = [
  "Passei só para te lembrar o quanto você é especial para mim. Espero que seu dia seja lindo! 💛",
  "Um carinho em forma de mensagem: que hoje não faltem motivos para você sorrir. 😊",
  "Estou pensando em você e mandando um abraço bem apertado, cheio de carinho! 🤗",
  "Você deixa meus dias mais bonitos. Obrigado por existir e fazer parte da minha vida! ✨",
  "Que seu coração fique leve e seu dia seja cheio de coisas boas. Você merece! 🌷",
];

export default function Home() {
  const [telefone, setTelefone] = useState("");
  const [mensagem, setMensagem] = useState(mensagens[0]);
  const [erro, setErro] = useState("");

  const numeroLimpo = useMemo(() => telefone.replace(/\D/g, ""), [telefone]);

  function abrirWhatsApp(event: FormEvent) {
    event.preventDefault();

    if (numeroLimpo.length < 10) {
      setErro("Digite o número completo, com DDD. Exemplo: 11 99999-9999.");
      return;
    }

    if (!mensagem.trim()) {
      setErro("Escreva ou escolha uma mensagem de carinho.");
      return;
    }

    setErro("");
    const numeroComPais = numeroLimpo.startsWith("55")
      ? numeroLimpo
      : `55${numeroLimpo}`;
    const link = `https://wa.me/${numeroComPais}?text=${encodeURIComponent(mensagem.trim())}`;
    window.open(link, "_blank", "noopener,noreferrer");
  }

  return (
    <main>
      <section className="hero">
        <div className="brand"><span>💚</span> CarinhoZap</div>
        <p className="eyebrow">UM GESTO SIMPLES, UM DIA MAIS BONITO</p>
        <h1>Mande carinho.<br /><em>Faça alguém sorrir.</em></h1>
        <p className="intro">Escolha uma mensagem especial, coloque o número e abra o WhatsApp com tudo prontinho.</p>
        <div className="steps" aria-label="Como funciona">
          <span><b>1</b> Coloque o número</span>
          <i>→</i>
          <span><b>2</b> Escolha a mensagem</span>
          <i>→</i>
          <span><b>3</b> Envie no WhatsApp</span>
        </div>
      </section>

      <section className="card" aria-labelledby="form-title">
        <div className="card-heading">
          <div className="heart">♥</div>
          <div>
            <h2 id="form-title">Prepare seu carinho</h2>
            <p>Leva menos de um minuto.</p>
          </div>
        </div>

        <form onSubmit={abrirWhatsApp}>
          <label htmlFor="telefone">Número do WhatsApp</label>
          <div className="phone-row">
            <span className="country">🇧🇷 +55</span>
            <input
              id="telefone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              value={telefone}
              onChange={(e) => { setTelefone(e.target.value); setErro(""); }}
              aria-describedby="phone-help"
            />
          </div>
          <small id="phone-help">Inclua o DDD. O código do Brasil (+55) já será adicionado.</small>

          <fieldset>
            <legend>Escolha uma mensagem</legend>
            <div className="message-list">
              {mensagens.map((texto, index) => (
                <button
                  type="button"
                  className={mensagem === texto ? "message selected" : "message"}
                  onClick={() => { setMensagem(texto); setErro(""); }}
                  key={texto}
                >
                  <span>{["💛", "😊", "🤗", "✨", "🌷"][index]}</span>
                  <p>{texto}</p>
                  <b aria-hidden="true">{mensagem === texto ? "✓" : ""}</b>
                </button>
              ))}
            </div>
          </fieldset>

          <label htmlFor="mensagem">Personalize se quiser</label>
          <textarea
            id="mensagem"
            rows={4}
            maxLength={500}
            value={mensagem}
            onChange={(e) => { setMensagem(e.target.value); setErro(""); }}
          />
          <div className="counter">{mensagem.length}/500</div>

          {erro && <p className="error" role="alert">{erro}</p>}

          <button className="send" type="submit">
            <span>◉</span> Abrir no WhatsApp
          </button>
          <p className="privacy">🔒 Seu número e sua mensagem não ficam salvos aqui.</p>
        </form>
      </section>
      <footer>Feito para espalhar afeto, uma mensagem de cada vez. 💚</footer>
    </main>
  );
}
